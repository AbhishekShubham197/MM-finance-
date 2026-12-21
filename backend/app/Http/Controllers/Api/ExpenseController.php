<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Expense;
use App\Models\Transaction;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ExpenseController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Expense::with(['account', 'employee', 'associate', 'creator', 'approver']);

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('expense_code', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($category = $request->query('category')) {
            $query->where('category', $category);
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($startDate = $request->query('start_date')) {
            $query->where('expense_date', '>=', $startDate);
        }
        if ($endDate = $request->query('end_date')) {
            $query->where('expense_date', '<=', $endDate);
        }

        $expenses = $query->orderBy('id', 'desc')->paginate($request->query('per_page', 15));

        return response()->json($expenses);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'category' => 'required|in:rent,utilities,salaries,commissions,office_supplies,legal_professional,it_software,travel,marketing,bank_charges,miscellaneous',
            'expense_date' => 'required|date',
            'amount' => 'required|numeric|min:0.01',
            'account_id' => 'required|exists:accounts,id',
            'payment_method' => 'required|in:cash,bank_transfer,upi,cheque,other',
            'description' => 'required|string|max:500',
            'receipt_attachment' => 'nullable|string',
            'auto_pay' => 'nullable|boolean',
        ]);

        $account = Account::findOrFail($validated['account_id']);
        $autoPay = !empty($validated['auto_pay']);

        if ($autoPay && $account->current_balance < $validated['amount']) {
            return response()->json([
                'message' => "Insufficient balance in {$account->account_name}. Balance: {$account->current_balance}",
            ], 422);
        }

        DB::beginTransaction();
        try {
            $latestId = Expense::max('id') ?? 0;
            $code = 'EXP-' . str_pad($latestId + 1, 4, '0', STR_PAD_LEFT);

            $status = $autoPay ? 'paid' : 'pending_approval';

            $expense = Expense::create([
                'expense_code' => $code,
                'category' => $validated['category'],
                'expense_date' => $validated['expense_date'],
                'amount' => $validated['amount'],
                'account_id' => $account->id,
                'payment_method' => $validated['payment_method'],
                'description' => $validated['description'],
                'receipt_attachment' => $validated['receipt_attachment'] ?? null,
                'created_by' => $request->user()?->id,
                'approved_by' => $autoPay ? $request->user()?->id : null,
                'status' => $status,
            ]);

            if ($autoPay) {
                $account->current_balance -= $validated['amount'];
                $account->save();

                $txnId = Transaction::max('id') ?? 0;
                Transaction::create([
                    'transaction_number' => 'TXN-' . date('Ym') . '-' . str_pad($txnId + 1, 4, '0', STR_PAD_LEFT),
                    'transaction_date' => $validated['expense_date'],
                    'transaction_type' => 'expense',
                    'type_flow' => 'outflow',
                    'amount' => $validated['amount'],
                    'account_id' => $account->id,
                    'related_entity_type' => 'expense',
                    'related_entity_id' => $expense->id,
                    'payment_method' => $validated['payment_method'],
                    'notes' => "{$validated['category']} - {$validated['description']}",
                    'created_by' => $request->user()?->id,
                    'approved_by' => $request->user()?->id,
                    'status' => 'posted',
                ]);
            }

            DB::commit();

            AuditService::log('expenses', 'create', (string) $expense->id, "Created expense {$expense->expense_code} ({$expense->amount})");

            return response()->json([
                'message' => 'Expense recorded successfully',
                'expense' => $expense->load('account'),
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to record expense: ' . $e->getMessage()], 500);
        }
    }

    public function show(Expense $expense): JsonResponse
    {
        return response()->json([
            'expense' => $expense->load(['account', 'employee', 'associate', 'creator', 'approver']),
        ]);
    }

    /**
     * Approve and disburse pending expense
     */
    public function approve(Request $request, Expense $expense): JsonResponse
    {
        if ($expense->status !== 'pending_approval' && $expense->status !== 'draft') {
            return response()->json(['message' => 'Expense is not awaiting approval.'], 422);
        }

        $account = $expense->account;
        if ($account && $account->current_balance < $expense->amount) {
            return response()->json(['message' => "Insufficient account balance in {$account->account_name}."], 422);
        }

        DB::beginTransaction();
        try {
            if ($account) {
                $account->current_balance -= $expense->amount;
                $account->save();
            }

            $expense->status = 'paid';
            $expense->approved_by = $request->user()?->id;
            $expense->save();

            $txnId = Transaction::max('id') ?? 0;
            Transaction::create([
                'transaction_number' => 'TXN-' . date('Ym') . '-' . str_pad($txnId + 1, 4, '0', STR_PAD_LEFT),
                'transaction_date' => now()->toDateString(),
                'transaction_type' => 'expense',
                'type_flow' => 'outflow',
                'amount' => $expense->amount,
                'account_id' => $expense->account_id,
                'related_entity_type' => 'expense',
                'related_entity_id' => $expense->id,
                'payment_method' => $expense->payment_method,
                'notes' => "Approved Expense {$expense->expense_code}: {$expense->description}",
                'created_by' => $request->user()?->id,
                'approved_by' => $request->user()?->id,
                'status' => 'posted',
            ]);

            DB::commit();

            AuditService::log('expenses', 'approve', (string) $expense->id, "Approved and paid expense {$expense->expense_code}");

            return response()->json([
                'message' => 'Expense approved and paid successfully',
                'expense' => $expense,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to approve expense: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Reversal of posted expense (never hard deleted)
     */
    public function reverse(Request $request, Expense $expense): JsonResponse
    {
        if ($expense->status === 'reversed') {
            return response()->json(['message' => 'Expense is already reversed.'], 422);
        }

        $validated = $request->validate([
            'reversal_reason' => 'required|string|min:5|max:500',
        ]);

        $account = $expense->account;

        DB::beginTransaction();
        try {
            // Restore funds to account
            if ($account && $expense->status === 'paid') {
                $account->current_balance += $expense->amount;
                $account->save();
            }

            $expense->status = 'reversed';
            $expense->reversal_reason = $validated['reversal_reason'];
            $expense->save();

            // Reversal entry in ledger
            $txnId = Transaction::max('id') ?? 0;
            Transaction::create([
                'transaction_number' => 'REV-' . date('Ym') . '-' . str_pad($txnId + 1, 4, '0', STR_PAD_LEFT),
                'transaction_date' => now()->toDateString(),
                'transaction_type' => 'other',
                'type_flow' => 'inflow',
                'amount' => $expense->amount,
                'account_id' => $expense->account_id,
                'related_entity_type' => 'expense',
                'related_entity_id' => $expense->id,
                'notes' => "REVERSAL of {$expense->expense_code}: {$validated['reversal_reason']}",
                'created_by' => $request->user()?->id,
                'approved_by' => $request->user()?->id,
                'status' => 'posted',
                'is_reversed' => true,
                'reversal_reason' => $validated['reversal_reason'],
            ]);

            DB::commit();

            AuditService::log('expenses', 'reverse', (string) $expense->id, "Reversed expense {$expense->expense_code}: {$validated['reversal_reason']}");

            return response()->json([
                'message' => 'Expense reversed successfully with audit trail',
                'expense' => $expense,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to reverse expense: ' . $e->getMessage()], 500);
        }
    }
}
