<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\AccountTransfer;
use App\Models\Transaction;
use App\Services\AuditService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AccountController extends Controller
{
    public function index(): JsonResponse
    {
        $accounts = Account::orderBy('id', 'asc')->get();
        $totalBalance = $accounts->where('is_active', true)->sum('current_balance');

        return response()->json([
            'accounts' => $accounts,
            'total_balance' => round($totalBalance, 2),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'account_name' => 'required|string|max:255',
            'account_type' => 'required|in:cash,bank,wallet,reserve',
            'bank_name' => 'nullable|string|max:100',
            'account_number' => 'nullable|string|max:50',
            'ifsc_code' => 'nullable|string|max:30',
            'branch' => 'nullable|string|max:100',
            'opening_balance' => 'required|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        $latestId = Account::max('id') ?? 0;
        $validated['account_code'] = 'ACC-' . str_pad($latestId + 1, 3, '0', STR_PAD_LEFT);
        $validated['current_balance'] = $validated['opening_balance'];

        $account = Account::create($validated);

        AuditService::log('accounts', 'create', (string) $account->id, "Created account {$account->account_name} ({$account->account_code})");

        return response()->json([
            'message' => 'Account created successfully',
            'account' => $account,
        ], 201);
    }

    public function show(Account $account, Request $request): JsonResponse
    {
        $startDate = $request->query('start_date');
        $endDate = $request->query('end_date');

        $query = Transaction::where('account_id', $account->id)->orderBy('transaction_date', 'asc');

        if ($startDate) {
            $query->where('transaction_date', '>=', $startDate);
        }
        if ($endDate) {
            $query->where('transaction_date', '<=', $endDate);
        }

        $transactions = $query->get();

        return response()->json([
            'account' => $account,
            'transactions' => $transactions,
        ]);
    }

    public function update(Request $request, Account $account): JsonResponse
    {
        $validated = $request->validate([
            'account_name' => 'sometimes|required|string|max:255',
            'bank_name' => 'nullable|string|max:100',
            'account_number' => 'nullable|string|max:50',
            'ifsc_code' => 'nullable|string|max:30',
            'branch' => 'nullable|string|max:100',
            'is_active' => 'sometimes|boolean',
            'notes' => 'nullable|string',
        ]);

        $account->update($validated);
        AuditService::log('accounts', 'update', (string) $account->id, "Updated account {$account->account_name}");

        return response()->json([
            'message' => 'Account updated successfully',
            'account' => $account,
        ]);
    }

    /**
     * Transfer funds between accounts (Not counted as income or expense!)
     */
    public function transfer(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'from_account_id' => 'required|exists:accounts,id|different:to_account_id',
            'to_account_id' => 'required|exists:accounts,id',
            'amount' => 'required|numeric|min:0.01',
            'transfer_date' => 'required|date',
            'reference_number' => 'nullable|string|max:100',
            'notes' => 'nullable|string',
        ]);

        $from = Account::findOrFail($validated['from_account_id']);
        $to = Account::findOrFail($validated['to_account_id']);

        if ($from->current_balance < $validated['amount']) {
            return response()->json([
                'message' => "Insufficient balance in source account {$from->account_name}. Balance: {$from->current_balance}",
            ], 422);
        }

        DB::beginTransaction();
        try {
            $from->current_balance -= $validated['amount'];
            $from->save();

            $to->current_balance += $validated['amount'];
            $to->save();

            $latestId = AccountTransfer::max('id') ?? 0;
            $code = 'TRF-' . str_pad($latestId + 1, 4, '0', STR_PAD_LEFT);

            $transfer = AccountTransfer::create([
                'transfer_code' => $code,
                'from_account_id' => $from->id,
                'to_account_id' => $to->id,
                'amount' => $validated['amount'],
                'transfer_date' => $validated['transfer_date'],
                'reference_number' => $validated['reference_number'] ?? null,
                'notes' => $validated['notes'] ?? "Transfer from {$from->account_name} to {$to->account_name}",
                'created_by' => $request->user()?->id,
            ]);

            // Ledger record for From Account (transfer flow - not expense)
            $txnId = Transaction::max('id') ?? 0;
            Transaction::create([
                'transaction_number' => 'TXN-' . date('Ym') . '-' . str_pad($txnId + 1, 4, '0', STR_PAD_LEFT),
                'transaction_date' => $validated['transfer_date'],
                'transaction_type' => 'fund_transfer',
                'type_flow' => 'transfer',
                'amount' => $validated['amount'],
                'account_id' => $from->id,
                'reference_number' => $code,
                'notes' => "Transfer out to {$to->account_name}",
                'created_by' => $request->user()?->id,
                'status' => 'posted',
            ]);

            // Ledger record for To Account
            Transaction::create([
                'transaction_number' => 'TXN-' . date('Ym') . '-' . str_pad($txnId + 2, 4, '0', STR_PAD_LEFT),
                'transaction_date' => $validated['transfer_date'],
                'transaction_type' => 'fund_transfer',
                'type_flow' => 'transfer',
                'amount' => $validated['amount'],
                'account_id' => $to->id,
                'reference_number' => $code,
                'notes' => "Transfer in from {$from->account_name}",
                'created_by' => $request->user()?->id,
                'status' => 'posted',
            ]);

            DB::commit();

            AuditService::log('accounts', 'transfer', (string) $transfer->id, "Transferred {$validated['amount']} from {$from->account_name} to {$to->account_name}");

            return response()->json([
                'message' => 'Funds transferred successfully',
                'transfer' => $transfer->load(['fromAccount', 'toAccount']),
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Transfer failed: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Daily Cashbook & Bank Ledger Report
     */
    public function getLedger(Request $request, Account $account): JsonResponse
    {
        $date = $request->query('date', Carbon::today()->toDateString());

        // Opening balance calculation before date
        $inflowPrior = (float) Transaction::where('account_id', $account->id)
            ->where('status', 'posted')
            ->where('type_flow', 'inflow')
            ->where('transaction_date', '<', $date)
            ->sum('amount');

        $outflowPrior = (float) Transaction::where('account_id', $account->id)
            ->where('status', 'posted')
            ->where('type_flow', 'outflow')
            ->where('transaction_date', '<', $date)
            ->sum('amount');

        $openingBalance = $account->opening_balance + $inflowPrior - $outflowPrior;

        // Daily transactions on date
        $dailyTransactions = Transaction::where('account_id', $account->id)
            ->where('status', 'posted')
            ->where('transaction_date', $date)
            ->orderBy('id', 'asc')
            ->get();

        $dailyInflow = $dailyTransactions->where('type_flow', 'inflow')->sum('amount');
        $dailyOutflow = $dailyTransactions->where('type_flow', 'outflow')->sum('amount');
        $closingBalance = $openingBalance + $dailyInflow - $dailyOutflow;

        return response()->json([
            'account' => $account,
            'date' => $date,
            'opening_balance' => round($openingBalance, 2),
            'daily_inflow' => round($dailyInflow, 2),
            'daily_outflow' => round($dailyOutflow, 2),
            'closing_balance' => round($closingBalance, 2),
            'transactions' => $dailyTransactions,
        ]);
    }
}
