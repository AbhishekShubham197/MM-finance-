<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\LoanGiven;
use App\Models\LoanInstallment;
use App\Models\Transaction;
use App\Services\AuditService;
use App\Services\LoanCalculationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LoanGivenController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = LoanGiven::with(['customer', 'account', 'creator', 'approver']);

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('loan_code', 'like', "%{$search}%")
                  ->orWhere('loan_agreement_number', 'like', "%{$search}%")
                  ->orWhereHas('customer', function ($cq) use ($search) {
                      $cq->where('full_name', 'like', "%{$search}%")
                         ->orWhere('phone', 'like', "%{$search}%");
                  });
            });
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($customerId = $request->query('customer_id')) {
            $query->where('customer_id', $customerId);
        }

        $loans = $query->orderBy('id', 'desc')->paginate($request->query('per_page', 15));

        return response()->json($loans);
    }

    /**
     * Preview calculation schedule without saving
     */
    public function previewCalculation(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'principal_amount' => 'required|numeric|min:1',
            'interest_rate' => 'required|numeric|min:0',
            'interest_frequency' => 'in:monthly,yearly,custom',
            'interest_calculation_method' => 'in:flat,reducing_balance,simple,compound',
            'number_of_installments' => 'required|integer|min:1|max:360',
            'repayment_frequency' => 'in:daily,weekly,monthly,quarterly,lump_sum',
            'start_date' => 'required|date',
            'processing_fee' => 'nullable|numeric|min:0',
            'other_charges' => 'nullable|numeric|min:0',
        ]);

        $calc = LoanCalculationService::calculateSchedule(
            (float) $validated['principal_amount'],
            (float) $validated['interest_rate'],
            $validated['interest_frequency'] ?? 'monthly',
            $validated['interest_calculation_method'] ?? 'flat',
            (int) $validated['number_of_installments'],
            $validated['repayment_frequency'] ?? 'monthly',
            $validated['start_date']
        );

        $processingFee = (float) ($validated['processing_fee'] ?? 0);
        $otherCharges = (float) ($validated['other_charges'] ?? 0);

        return response()->json([
            'principal_amount' => (float) $validated['principal_amount'],
            'interest_rate' => (float) $validated['interest_rate'],
            'interest_frequency' => $validated['interest_frequency'] ?? 'monthly',
            'interest_calculation_method' => $validated['interest_calculation_method'] ?? 'flat',
            'installment_amount' => $calc['installment_amount'],
            'total_expected_interest' => $calc['total_expected_interest'],
            'total_expected_repayment' => $calc['total_expected_repayment'],
            'processing_fee' => $processingFee,
            'other_charges' => $otherCharges,
            'maturity_date' => $calc['maturity_date'],
            'schedule' => $calc['schedule'],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customer_id' => 'required|exists:customers,id',
            'principal_amount' => 'required|numeric|min:1',
            'interest_rate' => 'required|numeric|min:0',
            'interest_frequency' => 'in:monthly,yearly,custom',
            'interest_calculation_method' => 'in:flat,reducing_balance,simple,compound',
            'start_date' => 'required|date',
            'repayment_frequency' => 'in:daily,weekly,monthly,quarterly,lump_sum',
            'number_of_installments' => 'required|integer|min:1|max:360',
            'processing_fee' => 'nullable|numeric|min:0',
            'other_charges' => 'nullable|numeric|min:0',
            'account_id' => 'nullable|exists:accounts,id',
            'remarks' => 'nullable|string',
            'auto_approve' => 'nullable|boolean',
        ]);

        $latestId = LoanGiven::max('id') ?? 0;
        $loanCode = 'LNG-' . str_pad($latestId + 1, 4, '0', STR_PAD_LEFT);
        $agreementNumber = 'AGR-' . date('Y') . '-' . str_pad($latestId + 1, 4, '0', STR_PAD_LEFT);

        $calc = LoanCalculationService::calculateSchedule(
            (float) $validated['principal_amount'],
            (float) $validated['interest_rate'],
            $validated['interest_frequency'] ?? 'monthly',
            $validated['interest_calculation_method'] ?? 'flat',
            (int) $validated['number_of_installments'],
            $validated['repayment_frequency'] ?? 'monthly',
            $validated['start_date']
        );

        $user = $request->user();

        $loan = LoanGiven::create([
            'loan_code' => $loanCode,
            'customer_id' => $validated['customer_id'],
            'loan_agreement_number' => $agreementNumber,
            'principal_amount' => $validated['principal_amount'],
            'interest_rate' => $validated['interest_rate'],
            'interest_frequency' => $validated['interest_frequency'] ?? 'monthly',
            'interest_calculation_method' => $validated['interest_calculation_method'] ?? 'flat',
            'start_date' => $validated['start_date'],
            'maturity_date' => $calc['maturity_date'],
            'repayment_frequency' => $validated['repayment_frequency'] ?? 'monthly',
            'number_of_installments' => $validated['number_of_installments'],
            'installment_amount' => $calc['installment_amount'],
            'processing_fee' => $validated['processing_fee'] ?? 0,
            'other_charges' => $validated['other_charges'] ?? 0,
            'total_expected_interest' => $calc['total_expected_interest'],
            'total_expected_repayment' => $calc['total_expected_repayment'],
            'principal_outstanding' => $validated['principal_amount'],
            'interest_outstanding' => $calc['total_expected_interest'],
            'next_due_date' => $calc['schedule'][0]['due_date'] ?? $validated['start_date'],
            'account_id' => $validated['account_id'] ?? null,
            'status' => !empty($validated['auto_approve']) ? 'approved' : 'pending_approval',
            'created_by' => $user?->id,
            'approved_by' => !empty($validated['auto_approve']) ? $user?->id : null,
            'approved_at' => !empty($validated['auto_approve']) ? now() : null,
            'remarks' => $validated['remarks'] ?? null,
        ]);

        // Generate Installments Schedule
        foreach ($calc['schedule'] as $item) {
            LoanInstallment::create([
                'loan_given_id' => $loan->id,
                'installment_number' => $item['installment_number'],
                'due_date' => $item['due_date'],
                'principal_due' => $item['principal_due'],
                'interest_due' => $item['interest_due'],
                'total_due' => $item['total_due'],
                'status' => 'pending',
            ]);
        }

        AuditService::log('loans_given', 'create', (string) $loan->id, "Created loan application {$loan->loan_code} for customer #{$loan->customer_id}");

        return response()->json([
            'message' => 'Loan application created successfully',
            'loan' => $loan->load(['customer', 'installments']),
        ], 201);
    }

    public function show(LoanGiven $loanGiven): JsonResponse
    {
        $loanGiven->load([
            'customer',
            'account',
            'creator',
            'approver',
            'installments',
            'repayments.account',
            'transactions',
        ]);

        return response()->json(['loan' => $loanGiven]);
    }

    /**
     * Approve a pending loan
     */
    public function approve(Request $request, LoanGiven $loanGiven): JsonResponse
    {
        if ($loanGiven->status !== 'pending_approval' && $loanGiven->status !== 'draft') {
            return response()->json(['message' => 'Loan is not in a pending or draft status.'], 422);
        }

        $loanGiven->status = 'approved';
        $loanGiven->approved_by = $request->user()?->id;
        $loanGiven->approved_at = now();
        $loanGiven->save();

        AuditService::log('loans_given', 'approve', (string) $loanGiven->id, "Approved loan {$loanGiven->loan_code}");

        return response()->json([
            'message' => 'Loan approved successfully',
            'loan' => $loanGiven,
        ]);
    }

    /**
     * Reject a loan
     */
    public function reject(Request $request, LoanGiven $loanGiven): JsonResponse
    {
        $validated = $request->validate([
            'reason' => 'required|string|max:500',
        ]);

        $loanGiven->status = 'rejected';
        $loanGiven->remarks = ($loanGiven->remarks ? $loanGiven->remarks . ' | ' : '') . 'Rejected: ' . $validated['reason'];
        $loanGiven->save();

        AuditService::log('loans_given', 'reject', (string) $loanGiven->id, "Rejected loan {$loanGiven->loan_code}: {$validated['reason']}");

        return response()->json([
            'message' => 'Loan rejected',
            'loan' => $loanGiven,
        ]);
    }

    /**
     * Disburse an approved loan (debts account, creates loan receivable asset & ledger transaction)
     */
    public function disburse(Request $request, LoanGiven $loanGiven): JsonResponse
    {
        if ($loanGiven->status !== 'approved') {
            return response()->json(['message' => 'Only approved loans can be disbursed.'], 422);
        }

        $validated = $request->validate([
            'account_id' => 'required|exists:accounts,id',
            'disbursement_date' => 'required|date',
            'payment_method' => 'required|in:cash,bank_transfer,upi,cheque,other',
            'reference_number' => 'nullable|string|max:100',
            'notes' => 'nullable|string',
        ]);

        $account = Account::findOrFail($validated['account_id']);
        if ($account->current_balance < $loanGiven->principal_amount) {
            return response()->json([
                'message' => "Insufficient account balance in {$account->account_name}. Balance: {$account->current_balance}, Required: {$loanGiven->principal_amount}",
            ], 422);
        }

        DB::beginTransaction();
        try {
            // Deduct account balance
            $account->current_balance -= $loanGiven->principal_amount;
            $account->save();

            // Mark loan as active and disbursed
            $loanGiven->status = 'active';
            $loanGiven->account_id = $account->id;
            $loanGiven->amount_disbursed = $loanGiven->principal_amount;
            $loanGiven->save();

            // Record Loan Disbursement Transaction in ledger
            $txnId = Transaction::max('id') ?? 0;
            Transaction::create([
                'transaction_number' => 'TXN-' . date('Ym') . '-' . str_pad($txnId + 1, 4, '0', STR_PAD_LEFT),
                'transaction_date' => $validated['disbursement_date'],
                'transaction_type' => 'loan_disbursement',
                'type_flow' => 'outflow',
                'amount' => $loanGiven->principal_amount,
                'fee_amount' => $loanGiven->processing_fee,
                'account_id' => $account->id,
                'related_entity_type' => 'customer',
                'related_entity_id' => $loanGiven->customer_id,
                'related_loan_id' => $loanGiven->id,
                'payment_method' => $validated['payment_method'],
                'reference_number' => $validated['reference_number'],
                'notes' => "Disbursement for loan {$loanGiven->loan_code} to customer #{$loanGiven->customer_id}",
                'created_by' => $request->user()?->id,
                'approved_by' => $request->user()?->id,
                'status' => 'posted',
            ]);

            DB::commit();

            AuditService::log('loans_given', 'disburse', (string) $loanGiven->id, "Disbursed loan {$loanGiven->loan_code} amount {$loanGiven->principal_amount} from account {$account->account_name}");

            return response()->json([
                'message' => 'Loan disbursed successfully and active',
                'loan' => $loanGiven->load(['customer', 'account', 'installments']),
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Disbursement failed: ' . $e->getMessage()], 500);
        }
    }
}
