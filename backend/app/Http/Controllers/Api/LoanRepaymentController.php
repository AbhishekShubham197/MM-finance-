<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LoanGiven;
use App\Models\LoanInstallment;
use App\Models\LoanRepayment;
use App\Models\Transaction;
use App\Services\FineCalculationService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LoanRepaymentController extends Controller
{
    /**
     * List all repayments
     */
    public function index(Request $request): JsonResponse
    {
        $query = LoanRepayment::with(['loanGiven.customer', 'customer']);

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('receipt_number', 'like', "%{$search}%")
                  ->orWhere('repayment_code', 'like', "%{$search}%")
                  ->orWhereHas('customer', function ($cq) use ($search) {
                      $cq->where('full_name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                  });
            });
        }

        if ($loanId = $request->query('loan_given_id')) {
            $query->where('loan_given_id', $loanId);
        }

        if ($customerId = $request->query('customer_id')) {
            $query->where('customer_id', $customerId);
        }

        $perPage = (int) $request->query('per_page', 20);
        $repayments = $query->orderBy('payment_date', 'desc')->orderBy('id', 'desc')->paginate($perPage);

        return response()->json($repayments);
    }

    /**
     * Add Payment for a customer loan with automatic fine and installment allocation
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'loan_given_id' => 'required|exists:loans_given,id',
            'installment_id' => 'nullable|integer|exists:loan_installments,id',
            'payment_date' => 'required|date',
            'amount_paid' => 'required|numeric|min:0.01',
            'payment_mode' => 'required|in:cash,bank_transfer,upi,cheque,other',
            'remarks' => 'nullable|string',
            'reference_number' => 'nullable|string|max:100',
        ]);

        $loan = LoanGiven::with('customer')->findOrFail($validated['loan_given_id']);
        $amountPaid = (float) $validated['amount_paid'];

        DB::beginTransaction();
        try {
            // First calculate up-to-date fines for this loan
            FineCalculationService::calculateLoanFines($loan);
            $loan->refresh();

            // Count existing repayments for installment number
            $installmentNumber = LoanRepayment::where('loan_given_id', $loan->id)->count() + 1;

            // Retrieve pending or overdue installments in order (prioritizing targeted installment_id if provided)
            $unpaidInstallments = $loan->installments()
                ->whereIn('status', ['overdue', 'pending', 'partial'])
                ->orderBy('installment_number')
                ->get();

            if (!empty($validated['installment_id'])) {
                $targetId = (int) $validated['installment_id'];
                $unpaidInstallments = $unpaidInstallments->sortBy(function ($inst) use ($targetId) {
                    return $inst->id === $targetId ? 0 : $inst->installment_number;
                })->values();
            }

            $remainingToDistribute = $amountPaid;
            $finePortionCollected = 0.00;
            $principalInterestCollected = 0.00;
            $primaryInstallment = $unpaidInstallments->first();

            // Distribute payment: Pay fines first, then regular installment amounts
            foreach ($unpaidInstallments as $inst) {
                if ($remainingToDistribute <= 0) {
                    break;
                }

                // 1. Pay fine first
                $fineDue = max(0, round((float) $inst->fine_amount - (float) $inst->fine_paid, 2));
                if ($fineDue > 0 && $remainingToDistribute > 0) {
                    $finePay = min($remainingToDistribute, $fineDue);
                    $inst->fine_paid = round((float) $inst->fine_paid + $finePay, 2);
                    $finePortionCollected += $finePay;
                    $remainingToDistribute = round($remainingToDistribute - $finePay, 2);
                }

                // 2. Pay installment principal + interest
                $instDue = max(0, round((float) $inst->total_due - (float) $inst->total_paid, 2));
                if ($instDue > 0 && $remainingToDistribute > 0) {
                    $instPay = min($remainingToDistribute, $instDue);
                    $inst->total_paid = round((float) $inst->total_paid + $instPay, 2);
                    $principalInterestCollected += $instPay;
                    $remainingToDistribute = round($remainingToDistribute - $instPay, 2);
                }

                // 3. Check status & freeze fine calculation if paid
                $isFineCleared = (float) $inst->fine_paid >= (float) $inst->fine_amount;
                $isDueCleared = (float) $inst->total_paid >= (float) $inst->total_due;

                if ($isFineCleared && $isDueCleared) {
                    $inst->status = 'paid';
                    if (!$inst->paid_date) {
                        $inst->paid_date = $validated['payment_date'];
                    }
                } elseif ((float) $inst->total_paid > 0 || (float) $inst->fine_paid > 0) {
                    $inst->status = 'partial';
                }

                $inst->save();
            }

            // If there's surplus payment beyond all scheduled installments, apply to loan
            if ($remainingToDistribute > 0) {
                $principalInterestCollected += $remainingToDistribute;
                $remainingToDistribute = 0.00;
            }

            // Estimate interest vs principal portion of core payment
            $totalPayable = (float) ($loan->total_payable > 0 ? $loan->total_payable : $loan->total_expected_repayment);
            $interestRatio = $totalPayable > 0 ? ((float) ($loan->total_interest > 0 ? $loan->total_interest : $loan->total_expected_interest) / $totalPayable) : 0;
            $interestPortion = round($principalInterestCollected * $interestRatio, 2);
            $principalPortion = round($principalInterestCollected - $interestPortion, 2);

            // Update loan totals
            $loan->amount_repaid = round((float) $loan->amount_repaid + $principalInterestCollected, 2);
            $loan->total_fine_paid = round((float) $loan->total_fine_paid + $finePortionCollected, 2);

            // Recalculate remaining balance including fine
            $totalFine = (float) $loan->installments()->sum('fine_amount');
            $loan->total_fine = round($totalFine, 2);
            $newRemaining = max(0, round(($totalPayable + $loan->total_fine) - ($loan->amount_repaid + $loan->total_fine_paid), 2));
            $loan->remaining_amount = $newRemaining;
            $loan->principal_outstanding = max(0, round((float) $loan->principal_outstanding - $principalPortion, 2));
            $loan->interest_outstanding = max(0, round((float) $loan->interest_outstanding - $interestPortion, 2));

            // Status check for loan
            $unpaidInstallmentCount = $loan->installments()->where('status', '!=', 'paid')->count();
            if ($newRemaining <= 0 && $unpaidInstallmentCount === 0) {
                $loan->status = 'closed';
                $loan->next_due_date = null;
            } else {
                $nextPending = $loan->installments()->whereIn('status', ['overdue', 'pending', 'partial'])->orderBy('due_date')->first();
                if ($nextPending) {
                    $loan->next_due_date = $nextPending->due_date;
                }
            }
            // Recalculate fines on remaining unpaid balances after payment (avoids duplicate fines & updates partial installments)
            $loan->save();
            FineCalculationService::calculateLoanFines($loan->fresh());
            $loan->refresh();

            // Generate codes
            $latestId = LoanRepayment::max('id') ?? 0;
            $repCode = 'REP-' . Carbon::now()->format('Ym') . '-' . str_pad($latestId + 1, 4, '0', STR_PAD_LEFT);
            $receiptNum = 'RCP-' . Carbon::now()->format('Ymd') . '-' . str_pad($latestId + 1, 4, '0', STR_PAD_LEFT);

            $repayment = LoanRepayment::create([
                'repayment_code' => $repCode,
                'loan_given_id' => $loan->id,
                'customer_id' => $loan->customer_id,
                'payment_date' => $validated['payment_date'],
                'installment_number' => $primaryInstallment ? $primaryInstallment->installment_number : $installmentNumber,
                'principal_amount' => $principalPortion,
                'interest_amount' => $interestPortion,
                'penalty_amount' => $finePortionCollected,
                'total_amount' => $amountPaid,
                'remaining_balance' => $newRemaining,
                'payment_method' => $validated['payment_mode'],
                'account_id' => $loan->account_id ?: 1,
                'reference_number' => $validated['reference_number'] ?? null,
                'receipt_number' => $receiptNum,
                'remarks' => $validated['remarks'] ?? null,
                'notes' => $validated['remarks'] ?? null,
                'status' => 'completed',
            ]);

            // Record transaction
            $txNum = 'TXN-' . Carbon::now()->format('Ymd') . '-' . str_pad((Transaction::max('id') ?? 0) + 1, 5, '0', STR_PAD_LEFT);
            Transaction::create([
                'transaction_number' => $txNum,
                'transaction_date' => $validated['payment_date'],
                'transaction_type' => 'loan_repayment',
                'type_flow' => 'inflow',
                'amount' => $amountPaid,
                'account_id' => $loan->account_id ?: 1,
                'related_entity_type' => 'customer',
                'related_entity_id' => $loan->customer_id,
                'related_loan_id' => $loan->id,
                'payment_method' => $validated['payment_mode'],
                'reference_number' => $receiptNum,
                'notes' => "Payment #{$repayment->installment_number} for loan {$loan->loan_code} ({$loan->customer?->full_name}) with fine: ₹{$finePortionCollected}",
                'status' => 'posted',
            ]);

            DB::commit();

            // Prepare printable payment receipt data
            $receipt = [
                'receipt_number' => $receiptNum,
                'repayment_code' => $repCode,
                'payment_date' => $validated['payment_date'],
                'customer_name' => $loan->customer?->full_name,
                'phone' => $loan->customer?->phone,
                'loan_id' => $loan->id,
                'loan_code' => $loan->loan_code,
                'installment_number' => $repayment->installment_number,
                'installment_amount' => $primaryInstallment ? (float) $primaryInstallment->total_due : (float) $loan->installment_amount,
                'fine_paid' => round($finePortionCollected, 2),
                'installment_amount_paid' => round($principalInterestCollected, 2),
                'amount_received' => round($amountPaid, 2),
                'remaining_amount' => round($newRemaining, 2),
                'payment_mode' => $validated['payment_mode'],
                'reference_number' => $validated['reference_number'] ?? null,
                'remarks' => $validated['remarks'] ?? null,
                'loan_status' => $loan->status,
            ];

            return response()->json([
                'message' => 'Payment recorded successfully',
                'repayment' => $repayment->load(['customer', 'loanGiven']),
                'receipt' => $receipt,
                'remaining_amount' => $newRemaining,
                'loan_status' => $loan->status,
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to record payment: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Edit existing payment
     */
    public function update(Request $request, $id): JsonResponse
    {
        $repayment = LoanRepayment::findOrFail($id);
        $loan = LoanGiven::findOrFail($repayment->loan_given_id);

        $validated = $request->validate([
            'payment_date' => 'required|date',
            'amount_paid' => 'required|numeric|min:0.01',
            'payment_mode' => 'required|in:cash,bank_transfer,upi,cheque,other',
            'remarks' => 'nullable|string',
            'reference_number' => 'nullable|string|max:100',
        ]);

        DB::beginTransaction();
        try {
            $newAmount = (float) $validated['amount_paid'];

            $repayment->update([
                'payment_date' => $validated['payment_date'],
                'total_amount' => $newAmount,
                'payment_method' => $validated['payment_mode'],
                'remarks' => $validated['remarks'] ?? null,
                'reference_number' => $validated['reference_number'] ?? $repayment->reference_number,
            ]);

            // Recalculate loan total repaid and remaining balance
            $totalRepaid = (float) LoanRepayment::where('loan_given_id', $loan->id)
                ->where('status', 'completed')
                ->sum('total_amount');

            $totalPayable = (float) ($loan->total_payable > 0 ? $loan->total_payable : $loan->total_expected_repayment);
            $newRemaining = max(0, round($totalPayable - $totalRepaid, 2));

            $loan->amount_repaid = $totalRepaid;
            $loan->remaining_amount = $newRemaining;
            $loan->status = $newRemaining <= 0 ? 'closed' : 'active';
            $loan->save();

            // Update remaining balance on this repayment record
            $repayment->remaining_balance = $newRemaining;
            $repayment->save();

            // Update corresponding transaction if exists
            Transaction::where('reference_number', $repayment->receipt_number)->update([
                'amount' => $newAmount,
                'transaction_date' => $validated['payment_date'],
                'payment_method' => $validated['payment_mode'],
            ]);

            DB::commit();

            return response()->json([
                'message' => 'Payment updated successfully',
                'repayment' => $repayment,
                'remaining_amount' => $newRemaining,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to update payment: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Delete payment with confirmation and balance recalculation
     */
    public function destroy($id): JsonResponse
    {
        $repayment = LoanRepayment::findOrFail($id);
        $loan = LoanGiven::findOrFail($repayment->loan_given_id);

        DB::beginTransaction();
        try {
            // Delete matching transaction
            Transaction::where('reference_number', $repayment->receipt_number)->delete();

            $repayment->delete();

            // Recalculate loan repaid amount and remaining balance
            $totalRepaid = (float) LoanRepayment::where('loan_given_id', $loan->id)
                ->where('status', 'completed')
                ->sum('total_amount');

            $totalFinePaid = (float) LoanRepayment::where('loan_given_id', $loan->id)
                ->where('status', 'completed')
                ->sum('penalty_amount');

            $coreRepaid = round($totalRepaid - $totalFinePaid, 2);
            $loan->amount_repaid = $coreRepaid;
            $loan->total_fine_paid = $totalFinePaid;

            // Recalculate fines on installments
            FineCalculationService::calculateLoanFines($loan);
            $loan->save();

            DB::commit();

            return response()->json([
                'message' => 'Payment deleted successfully. Loan balance has been updated.',
                'remaining_amount' => $newRemaining,
                'loan_status' => $loan->status,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to delete payment: ' . $e->getMessage()], 500);
        }
    }
}
