<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\RecurringDeposit;
use App\Models\RecurringDepositTransaction;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RecurringDepositController extends Controller
{
    /**
     * List all Recurring Deposit accounts
     */
    public function index(Request $request): JsonResponse
    {
        RecurringDeposit::where('status', 'active')
            ->whereDate('maturity_date', '<=', Carbon::today()->toDateString())
            ->update(['status' => 'matured']);

        $query = RecurringDeposit::with(['client', 'transactions']);

        if ($clientId = $request->query('client_id')) {
            $query->where('client_id', $clientId);
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('rd_code', 'like', "%{$search}%")
                  ->orWhereHas('client', function ($cq) use ($search) {
                      $cq->where('full_name', 'like', "%{$search}%")
                         ->orWhere('phone', 'like', "%{$search}%")
                         ->orWhere('client_code', 'like', "%{$search}%");
                  });
            });
        }

        return response()->json([
            'data' => $query->orderBy('id', 'desc')->get(),
        ]);
    }

    /**
     * Create a new Recurring Deposit (RD) account for an existing client
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'client_id' => 'required|exists:clients,id',
            'deposit_amount' => 'required|numeric|min:1',
            'deposit_frequency' => 'required|in:daily,weekly,monthly,quarterly,yearly',
            'interest_rate' => 'required|numeric|min:0',
            'interest_calculation_type' => 'nullable|in:monthly,yearly',
            'start_date' => 'required|date',
            'maturity_date' => 'required|date|after_or_equal:start_date',
            'initial_deposit' => 'nullable|numeric|min:0',
            'payment_method' => 'nullable|in:cash,bank_transfer,upi,cheque,other',
            'notes' => 'nullable|string',
        ]);

        DB::beginTransaction();
        try {
            $client = Client::findOrFail($validated['client_id']);
            $latestId = RecurringDeposit::max('id') ?? 0;
            $rdCode = 'RD-' . Carbon::now()->format('Ym') . '-' . str_pad($latestId + 1, 4, '0', STR_PAD_LEFT);

            $startDate = Carbon::parse($validated['start_date']);
            $maturityDate = Carbon::parse($validated['maturity_date']);
            $initialDeposit = isset($validated['initial_deposit'])
                ? (float) $validated['initial_deposit']
                : (float) $validated['deposit_amount'];

            $status = $maturityDate->lte(Carbon::today()) ? 'matured' : 'active';

            $rd = RecurringDeposit::create([
                'rd_code' => $rdCode,
                'client_id' => $client->id,
                'deposit_amount' => round((float) $validated['deposit_amount'], 2),
                'deposit_frequency' => $validated['deposit_frequency'],
                'interest_rate' => round((float) $validated['interest_rate'], 2),
                'interest_calculation_type' => $validated['interest_calculation_type'] ?? 'yearly',
                'start_date' => $startDate->toDateString(),
                'duration_value' => max(1, (int) $startDate->diffInMonths($maturityDate)),
                'duration_unit' => 'months',
                'maturity_date' => $maturityDate->toDateString(),
                'total_deposited_amount' => round($initialDeposit, 2),
                'total_interest_earned' => 0.00,
                'status' => $status,
                'notes' => $validated['notes'] ?? null,
            ]);

            if ($initialDeposit > 0) {
                RecurringDepositTransaction::create([
                    'recurring_deposit_id' => $rd->id,
                    'client_id' => $client->id,
                    'transaction_type' => 'deposit',
                    'payment_date' => $startDate->toDateString(),
                    'amount' => round($initialDeposit, 2),
                    'payment_method' => $validated['payment_method'] ?? 'cash',
                    'notes' => "Initial RD deposit for {$rdCode}",
                    'recorded_by' => $request->user()?->id,
                ]);

                $txNum = 'TXN-' . Carbon::now()->format('Ymd') . '-' . str_pad((Transaction::max('id') ?? 0) + 1, 5, '0', STR_PAD_LEFT);
                Transaction::create([
                    'transaction_number' => $txNum,
                    'transaction_date' => $startDate->toDateString(),
                    'transaction_type' => 'capital_introduced',
                    'type_flow' => 'inflow',
                    'amount' => round($initialDeposit, 2),
                    'account_id' => 1,
                    'related_entity_type' => 'client',
                    'related_entity_id' => $client->id,
                    'related_loan_id' => $rd->id,
                    'payment_method' => $validated['payment_method'] ?? 'cash',
                    'notes' => "RD {$rdCode} initial deposit from {$client->full_name}",
                    'status' => 'posted',
                ]);
            }

            DB::commit();
            return response()->json([
                'message' => 'Recurring Deposit (RD) account created successfully',
                'recurring_deposit' => $rd->fresh(['client', 'transactions']),
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to create RD account: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Record an RD installment deposit, interest payout, or withdrawal
     */
    public function recordTransaction(Request $request, RecurringDeposit $recurringDeposit): JsonResponse
    {
        $validated = $request->validate([
            'transaction_type' => 'required|in:deposit,interest_payout,withdrawal',
            'payment_date' => 'required|date',
            'amount' => 'required|numeric|min:0.01',
            'payment_method' => 'required|in:cash,bank_transfer,upi,cheque,other',
            'reference_number' => 'nullable|string|max:100',
            'notes' => 'nullable|string',
        ]);

        if ($recurringDeposit->status === 'closed') {
            return response()->json(['message' => 'This RD account is already closed.'], 422);
        }

        $amount = (float) $validated['amount'];
        $type = $validated['transaction_type'];

        DB::beginTransaction();
        try {
            if ($type === 'deposit') {
                $recurringDeposit->total_deposited_amount = round((float) $recurringDeposit->total_deposited_amount + $amount, 2);
                // Recompute simple accrued interest estimate based on total deposited
                $rate = (float) $recurringDeposit->interest_rate;
                $months = max(1, (int) Carbon::parse($recurringDeposit->start_date)->diffInMonths(Carbon::parse($recurringDeposit->maturity_date)));
                if ($recurringDeposit->interest_calculation_type === 'monthly') {
                    $recurringDeposit->total_interest_earned = round((float) $recurringDeposit->total_deposited_amount * ($rate / 100) * $months, 2);
                } else {
                    $recurringDeposit->total_interest_earned = round((float) $recurringDeposit->total_deposited_amount * ($rate / 100) * ($months / 12), 2);
                }
            } elseif ($type === 'withdrawal') {
                if ($amount > (float) $recurringDeposit->total_deposited_amount) {
                    DB::rollBack();
                    return response()->json(['message' => 'Withdrawal amount exceeds total deposited amount.'], 422);
                }
                $recurringDeposit->total_deposited_amount = max(0, round((float) $recurringDeposit->total_deposited_amount - $amount, 2));
                if ($recurringDeposit->total_deposited_amount <= 0) {
                    $recurringDeposit->status = 'closed';
                    $recurringDeposit->closed_at = Carbon::now();
                }
            } else {
                $recurringDeposit->total_interest_earned = round((float) $recurringDeposit->total_interest_earned + $amount, 2);
            }

            $recurringDeposit->save();

            $rdTx = RecurringDepositTransaction::create([
                'recurring_deposit_id' => $recurringDeposit->id,
                'client_id' => $recurringDeposit->client_id,
                'transaction_type' => $type,
                'payment_date' => $validated['payment_date'],
                'amount' => round($amount, 2),
                'payment_method' => $validated['payment_method'],
                'reference_number' => $validated['reference_number'] ?? null,
                'notes' => $validated['notes'] ?? null,
                'recorded_by' => $request->user()?->id,
            ]);

            $txNum = 'TXN-' . Carbon::now()->format('Ymd') . '-' . str_pad((Transaction::max('id') ?? 0) + 1, 5, '0', STR_PAD_LEFT);
            Transaction::create([
                'transaction_number' => $txNum,
                'transaction_date' => $validated['payment_date'],
                'transaction_type' => $type === 'deposit' ? 'capital_introduced' : ($type === 'interest_payout' ? 'interest_paid' : 'principal_repaid'),
                'type_flow' => $type === 'deposit' ? 'inflow' : 'outflow',
                'amount' => round($amount, 2),
                'account_id' => 1,
                'related_entity_type' => 'client',
                'related_entity_id' => $recurringDeposit->client_id,
                'related_loan_id' => $recurringDeposit->id,
                'payment_method' => $validated['payment_method'],
                'reference_number' => $validated['reference_number'] ?? null,
                'notes' => "RD {$type} for {$recurringDeposit->rd_code} ({$recurringDeposit->client?->full_name})",
                'status' => 'posted',
            ]);

            DB::commit();
            return response()->json([
                'message' => 'RD transaction recorded successfully',
                'recurring_deposit' => $recurringDeposit->fresh(['client', 'transactions']),
                'transaction' => $rdTx,
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to record RD transaction: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Update RD account settings
     */
    public function update(Request $request, RecurringDeposit $recurringDeposit): JsonResponse
    {
        $validated = $request->validate([
            'deposit_amount' => 'required|numeric|min:1',
            'deposit_frequency' => 'required|in:daily,weekly,monthly,quarterly,yearly',
            'interest_rate' => 'required|numeric|min:0',
            'maturity_date' => 'required|date',
            'notes' => 'nullable|string',
        ]);

        $recurringDeposit->update($validated);

        return response()->json([
            'message' => 'Recurring Deposit updated successfully',
            'recurring_deposit' => $recurringDeposit->fresh('transactions'),
        ]);
    }
}
