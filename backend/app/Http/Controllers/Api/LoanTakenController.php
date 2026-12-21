<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LoanTaken;
use App\Models\LoanTakenRepayment;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LoanTakenController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = LoanTaken::with(['client', 'repayments']);

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('borrowing_code', 'like', "%{$search}%")
                  ->orWhere('lender_name', 'like', "%{$search}%")
                  ->orWhereHas('client', function ($cq) use ($search) {
                      $cq->where('full_name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                  });
            });
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $perPage = (int) $request->query('per_page', 20);
        $loansTaken = $query->orderBy('id', 'desc')->paginate($perPage);

        return response()->json($loansTaken);
    }

    public function show(LoanTaken $loanTaken): JsonResponse
    {
        $loanTaken->load(['client', 'repayments']);
        return response()->json($loanTaken);
    }

    /**
     * Record a return payment made to a client
     */
    public function recordRepayment(Request $request, $id): JsonResponse
    {
        $loanTaken = LoanTaken::with('client')->findOrFail($id);

        $validated = $request->validate([
            'payment_date' => 'required|date',
            'payment_type' => 'nullable|in:interest_payment,principal_return,combined',
            'amount' => 'required|numeric|min:0.01',
            'payment_method' => 'required|in:cash,bank_transfer,upi,cheque,other',
            'remarks' => 'nullable|string',
            'reference_number' => 'nullable|string|max:100',
        ]);

        $amount = (float) $validated['amount'];
        $paymentType = $validated['payment_type'] ?? 'combined';

        DB::beginTransaction();
        try {
            $installmentNumber = LoanTakenRepayment::where('loan_taken_id', $loanTaken->id)->count() + 1;

            $currentRemaining = $loanTaken->remaining_amount > 0
                ? (float) $loanTaken->remaining_amount
                : (float) ($loanTaken->total_return_amount - $loanTaken->amount_returned);

            $newRemaining = max(0, round($currentRemaining - $amount, 2));

            if ($paymentType === 'interest_payment') {
                $interestPortion = $amount;
                $principalPortion = 0.00;
            } elseif ($paymentType === 'principal_return') {
                $principalPortion = $amount;
                $interestPortion = 0.00;
            } else {
                // Estimate interest vs principal portion
                $totalPayable = (float) ($loanTaken->total_return_amount > 0 ? $loanTaken->total_return_amount : $loanTaken->total_amount_payable);
                $interestRatio = $totalPayable > 0 ? ((float) ($loanTaken->total_interest > 0 ? $loanTaken->total_interest : $loanTaken->total_interest_payable) / $totalPayable) : 0;
                $interestPortion = round($amount * $interestRatio, 2);
                $principalPortion = round($amount - $interestPortion, 2);
            }

            $repayment = LoanTakenRepayment::create([
                'loan_taken_id' => $loanTaken->id,
                'client_id' => $loanTaken->client_id,
                'payment_date' => $validated['payment_date'],
                'payment_type' => $paymentType,
                'installment_number' => $installmentNumber,
                'principal_paid' => $principalPortion,
                'interest_paid' => $interestPortion,
                'total_paid' => $amount,
                'remaining_balance' => $newRemaining,
                'payment_method' => $validated['payment_method'],
                'account_id' => $loanTaken->account_id ?: 1,
                'reference_number' => $validated['reference_number'] ?? null,
                'remarks' => $validated['remarks'] ?? null,
                'notes' => $validated['remarks'] ?? null,
            ]);

            // Update borrowing totals
            $newAmountReturned = round((float) $loanTaken->amount_returned + $amount, 2);
            $loanTaken->amount_returned = $newAmountReturned;
            $loanTaken->amount_repaid = $newAmountReturned;
            $loanTaken->principal_return_amount = round((float) $loanTaken->principal_return_amount + $principalPortion, 2);
            $loanTaken->interest_paid = round((float) $loanTaken->interest_paid + $interestPortion, 2);
            $loanTaken->remaining_amount = $newRemaining;
            $loanTaken->outstanding_principal = max(0, round((float) $loanTaken->outstanding_principal - $principalPortion, 2));
            $loanTaken->outstanding_interest = max(0, round((float) $loanTaken->outstanding_interest - $interestPortion, 2));
            $loanTaken->pending_interest = $loanTaken->outstanding_interest;

            if ($newRemaining <= 0) {
                $loanTaken->status = 'closed';
            } else {
                // Next due date
                $nextDate = Carbon::parse($validated['payment_date']);
                $method = $loanTaken->return_method ?: $loanTaken->repayment_frequency;
                if ($method === 'daily') $nextDate->addDay();
                elseif ($method === 'weekly') $nextDate->addWeek();
                elseif ($method === 'monthly') $nextDate->addMonth();
                $loanTaken->next_due_date = $nextDate->toDateString();
            }
            $loanTaken->save();

            // Record transaction in ledger
            $txNum = 'TXN-' . Carbon::now()->format('Ymd') . '-' . str_pad((Transaction::max('id') ?? 0) + 1, 5, '0', STR_PAD_LEFT);
            Transaction::create([
                'transaction_number' => $txNum,
                'transaction_date' => $validated['payment_date'],
                'transaction_type' => 'principal_repaid',
                'type_flow' => 'outflow',
                'amount' => $amount,
                'account_id' => $loanTaken->account_id ?: 1,
                'related_entity_type' => 'client',
                'related_entity_id' => $loanTaken->client_id,
                'related_loan_id' => $loanTaken->id,
                'payment_method' => $validated['payment_method'],
                'reference_number' => $validated['reference_number'] ?? null,
                'notes' => "Return payment #{$installmentNumber} to client {$loanTaken->client?->full_name}",
                'status' => 'posted',
            ]);

            DB::commit();

            return response()->json([
                'message' => 'Return payment recorded successfully',
                'repayment' => $repayment,
                'remaining_amount' => $newRemaining,
                'status' => $loanTaken->status,
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to record return payment: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Edit return payment
     */
    public function updateRepayment(Request $request, $repaymentId): JsonResponse
    {
        $repayment = LoanTakenRepayment::findOrFail($repaymentId);
        $loanTaken = LoanTaken::findOrFail($repayment->loan_taken_id);

        $validated = $request->validate([
            'payment_date' => 'required|date',
            'amount' => 'required|numeric|min:0.01',
            'payment_method' => 'required|in:cash,bank_transfer,upi,cheque,other',
            'remarks' => 'nullable|string',
            'reference_number' => 'nullable|string|max:100',
        ]);

        DB::beginTransaction();
        try {
            $newAmount = (float) $validated['amount'];

            $repayment->update([
                'payment_date' => $validated['payment_date'],
                'total_paid' => $newAmount,
                'payment_method' => $validated['payment_method'],
                'remarks' => $validated['remarks'] ?? null,
                'reference_number' => $validated['reference_number'] ?? $repayment->reference_number,
            ]);

            // Recalculate borrowing balances
            $totalReturned = (float) LoanTakenRepayment::where('loan_taken_id', $loanTaken->id)->sum('total_paid');
            $totalPayable = (float) ($loanTaken->total_return_amount > 0 ? $loanTaken->total_return_amount : $loanTaken->total_amount_payable);
            $newRemaining = max(0, round($totalPayable - $totalReturned, 2));

            $loanTaken->amount_returned = $totalReturned;
            $loanTaken->amount_repaid = $totalReturned;
            $loanTaken->remaining_amount = $newRemaining;
            $loanTaken->status = $newRemaining <= 0 ? 'closed' : 'active';
            $loanTaken->save();

            $repayment->remaining_balance = $newRemaining;
            $repayment->save();

            DB::commit();

            return response()->json([
                'message' => 'Return payment updated successfully',
                'repayment' => $repayment,
                'remaining_amount' => $newRemaining,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to update payment: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Delete return payment with confirmation
     */
    public function deleteRepayment($repaymentId): JsonResponse
    {
        $repayment = LoanTakenRepayment::findOrFail($repaymentId);
        $loanTaken = LoanTaken::findOrFail($repayment->loan_taken_id);

        DB::beginTransaction();
        try {
            $repayment->delete();

            $totalReturned = (float) LoanTakenRepayment::where('loan_taken_id', $loanTaken->id)->sum('total_paid');
            $totalPayable = (float) ($loanTaken->total_return_amount > 0 ? $loanTaken->total_return_amount : $loanTaken->total_amount_payable);
            $newRemaining = max(0, round($totalPayable - $totalReturned, 2));

            $loanTaken->amount_returned = $totalReturned;
            $loanTaken->amount_repaid = $totalReturned;
            $loanTaken->remaining_amount = $newRemaining;
            $loanTaken->status = $newRemaining <= 0 ? 'closed' : 'active';
            $loanTaken->save();

            DB::commit();

            return response()->json([
                'message' => 'Return payment deleted successfully.',
                'remaining_amount' => $newRemaining,
                'status' => $loanTaken->status,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to delete payment: ' . $e->getMessage()], 500);
        }
    }
}
