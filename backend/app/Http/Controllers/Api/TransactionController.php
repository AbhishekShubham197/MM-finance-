<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Transaction;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TransactionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Transaction::with(['account', 'creator', 'approver']);

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('transaction_number', 'like', "%{$search}%")
                  ->orWhere('reference_number', 'like', "%{$search}%")
                  ->orWhere('notes', 'like', "%{$search}%");
            });
        }

        if ($type = $request->query('transaction_type')) {
            $query->where('transaction_type', $type);
        }

        if ($flow = $request->query('type_flow')) {
            $query->where('type_flow', $flow);
        }

        if ($accountId = $request->query('account_id')) {
            $query->where('account_id', $accountId);
        }

        if ($startDate = $request->query('start_date')) {
            $query->where('transaction_date', '>=', $startDate);
        }

        if ($endDate = $request->query('end_date')) {
            $query->where('transaction_date', '<=', $endDate);
        }

        $transactions = $query->orderBy('id', 'desc')->paginate($request->query('per_page', 20));

        return response()->json($transactions);
    }

    public function show(Transaction $transaction): JsonResponse
    {
        return response()->json([
            'transaction' => $transaction->load(['account', 'creator', 'approver', 'loanGiven.customer']),
        ]);
    }

    /**
     * Create manual journal / transaction entry (e.g. capital introduced, withdrawal, adjustments)
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'transaction_date' => 'required|date',
            'transaction_type' => 'required|in:capital_introduced,capital_withdrawn,fund_transfer,bank_deposit,bank_withdrawal,other',
            'amount' => 'required|numeric|min:0.01',
            'account_id' => 'required|exists:accounts,id',
            'payment_method' => 'required|in:cash,bank_transfer,upi,cheque,other',
            'reference_number' => 'nullable|string|max:100',
            'notes' => 'required|string|max:500',
        ]);

        $account = Account::findOrFail($validated['account_id']);

        // Determine flow
        $inflowTypes = ['capital_introduced', 'bank_deposit'];
        $flow = in_array($validated['transaction_type'], $inflowTypes) ? 'inflow' : 'outflow';

        if ($flow === 'outflow' && $account->current_balance < $validated['amount']) {
            return response()->json([
                'message' => "Insufficient balance in {$account->account_name}. Balance: {$account->current_balance}",
            ], 422);
        }

        DB::beginTransaction();
        try {
            if ($flow === 'inflow') {
                $account->current_balance += $validated['amount'];
            } else {
                $account->current_balance -= $validated['amount'];
            }
            $account->save();

            $latestId = Transaction::max('id') ?? 0;
            $txnNumber = 'TXN-' . date('Ym') . '-' . str_pad($latestId + 1, 4, '0', STR_PAD_LEFT);

            $transaction = Transaction::create([
                'transaction_number' => $txnNumber,
                'transaction_date' => $validated['transaction_date'],
                'transaction_type' => $validated['transaction_type'],
                'type_flow' => $flow,
                'amount' => $validated['amount'],
                'account_id' => $account->id,
                'payment_method' => $validated['payment_method'],
                'reference_number' => $validated['reference_number'] ?? null,
                'notes' => $validated['notes'],
                'created_by' => $request->user()?->id,
                'approved_by' => $request->user()?->id,
                'status' => 'posted',
            ]);

            DB::commit();

            AuditService::log('transactions', 'create', (string) $transaction->id, "Created transaction {$txnNumber} ({$transaction->transaction_type}) of {$transaction->amount}");

            return response()->json([
                'message' => 'Transaction posted successfully',
                'transaction' => $transaction->load('account'),
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to create transaction: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Reverse a transaction through auditable counter-entry (NEVER delete)
     */
    public function reverse(Request $request, Transaction $transaction): JsonResponse
    {
        if ($transaction->is_reversed || $transaction->status === 'reversed') {
            return response()->json(['message' => 'Transaction is already reversed.'], 422);
        }

        $validated = $request->validate([
            'reversal_reason' => 'required|string|min:5|max:500',
        ]);

        $account = $transaction->account;

        DB::beginTransaction();
        try {
            // Opposite balance adjustment
            if ($account) {
                if ($transaction->type_flow === 'inflow') {
                    $account->current_balance -= $transaction->amount;
                } else {
                    $account->current_balance += $transaction->amount;
                }
                $account->save();
            }

            $transaction->is_reversed = true;
            $transaction->status = 'reversed';
            $transaction->reversal_reason = $validated['reversal_reason'];
            $transaction->save();

            // Create Counter-Reversal Entry
            $latestId = Transaction::max('id') ?? 0;
            $revTxn = Transaction::create([
                'transaction_number' => 'REV-' . date('Ym') . '-' . str_pad($latestId + 1, 4, '0', STR_PAD_LEFT),
                'transaction_date' => now()->toDateString(),
                'transaction_type' => 'other',
                'type_flow' => $transaction->type_flow === 'inflow' ? 'outflow' : 'inflow',
                'amount' => $transaction->amount,
                'account_id' => $transaction->account_id,
                'notes' => "REVERSAL of {$transaction->transaction_number}: {$validated['reversal_reason']}",
                'created_by' => $request->user()?->id,
                'approved_by' => $request->user()?->id,
                'status' => 'posted',
                'is_reversed' => true,
                'reversed_transaction_id' => $transaction->id,
                'reversal_reason' => $validated['reversal_reason'],
            ]);

            DB::commit();

            AuditService::log('transactions', 'reverse', (string) $transaction->id, "Reversed transaction {$transaction->transaction_number}: {$validated['reversal_reason']}");

            return response()->json([
                'message' => 'Transaction reversed with counter-entry in ledger',
                'reversal_transaction' => $revTxn,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to reverse transaction: ' . $e->getMessage()], 500);
        }
    }
}
