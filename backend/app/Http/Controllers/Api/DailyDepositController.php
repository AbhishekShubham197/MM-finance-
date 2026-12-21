<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\DailyDeposit;
use App\Models\DailyDepositTransaction;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DailyDepositController extends Controller
{
    /**
     * List all Daily Deposit accounts
     */
    public function index(Request $request): JsonResponse
    {
        $query = DailyDeposit::with(['client', 'transactions']);

        if ($clientId = $request->query('client_id')) {
            $query->where('client_id', $clientId);
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('daily_deposit_code', 'like', "%{$search}%")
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
     * Create a new Daily Deposit account for an existing client
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'client_id' => 'required|exists:clients,id',
            'target_amount' => 'required|numeric|min:1',
            'interest_rate' => 'required|numeric|min:0',
            'start_date' => 'required|date',
            'initial_deposit' => 'nullable|numeric|min:0',
            'payment_method' => 'nullable|in:cash,bank_transfer,upi,cheque,other',
            'notes' => 'nullable|string',
        ]);

        DB::beginTransaction();
        try {
            $client = Client::findOrFail($validated['client_id']);
            $latestId = DailyDeposit::max('id') ?? 0;
            $ddCode = 'DD-' . Carbon::now()->format('Ym') . '-' . str_pad($latestId + 1, 4, '0', STR_PAD_LEFT);

            $startDate = Carbon::parse($validated['start_date'])->toDateString();
            $initial = isset($validated['initial_deposit']) ? (float) $validated['initial_deposit'] : 0.0;
            $target = (float) $validated['target_amount'];
            $rate = (float) $validated['interest_rate'];

            $targetReached = $initial >= $target;
            $interestAmount = $targetReached ? round($initial * ($rate / 100), 2) : 0.00;
            $finalAmount = $targetReached ? round($initial + $interestAmount, 2) : round($initial, 2);

            $dd = DailyDeposit::create([
                'daily_deposit_code' => $ddCode,
                'client_id' => $client->id,
                'target_amount' => round($target, 2),
                'total_accumulated' => round($initial, 2),
                'interest_rate' => round($rate, 2),
                'start_date' => $startDate,
                'target_reached_at' => $targetReached ? $startDate : null,
                'interest_applied' => $targetReached,
                'interest_amount' => $interestAmount,
                'final_amount' => $finalAmount,
                'status' => $targetReached ? 'target_reached' : 'active',
                'notes' => $validated['notes'] ?? null,
            ]);

            if ($initial > 0) {
                DailyDepositTransaction::create([
                    'daily_deposit_id' => $dd->id,
                    'client_id' => $client->id,
                    'transaction_type' => 'daily_deposit',
                    'payment_date' => $startDate,
                    'amount' => round($initial, 2),
                    'payment_method' => $validated['payment_method'] ?? 'cash',
                    'notes' => "Initial daily deposit for {$ddCode}",
                    'recorded_by' => $request->user()?->id,
                ]);

                if ($targetReached && $interestAmount > 0) {
                    DailyDepositTransaction::create([
                        'daily_deposit_id' => $dd->id,
                        'client_id' => $client->id,
                        'transaction_type' => 'interest_applied',
                        'payment_date' => $startDate,
                        'amount' => $interestAmount,
                        'payment_method' => 'system',
                        'notes' => "Target amount reached! Interest ({$rate}%) applied automatically.",
                        'recorded_by' => $request->user()?->id,
                    ]);
                }

                $txNum = 'TXN-' . Carbon::now()->format('Ymd') . '-' . str_pad((Transaction::max('id') ?? 0) + 1, 5, '0', STR_PAD_LEFT);
                Transaction::create([
                    'transaction_number' => $txNum,
                    'transaction_date' => $startDate,
                    'transaction_type' => 'capital_introduced',
                    'type_flow' => 'inflow',
                    'amount' => round($initial, 2),
                    'account_id' => 1,
                    'related_entity_type' => 'client',
                    'related_entity_id' => $client->id,
                    'related_loan_id' => $dd->id,
                    'payment_method' => $validated['payment_method'] ?? 'cash',
                    'notes' => "Daily Deposit {$ddCode} initial deposit from {$client->full_name}",
                    'status' => 'posted',
                ]);
            }

            DB::commit();
            return response()->json([
                'message' => 'Daily Deposit account created successfully',
                'daily_deposit' => $dd->fresh(['client', 'transactions']),
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to create Daily Deposit account: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Record a daily deposit (or withdrawal) and auto-apply interest once target amount is reached
     */
    public function recordTransaction(Request $request, DailyDeposit $dailyDeposit): JsonResponse
    {
        $validated = $request->validate([
            'transaction_type' => 'nullable|in:daily_deposit,withdrawal',
            'payment_date' => 'required|date',
            'amount' => 'required|numeric|min:0.01',
            'payment_method' => 'required|in:cash,bank_transfer,upi,cheque,other',
            'reference_number' => 'nullable|string|max:100',
            'notes' => 'nullable|string',
        ]);

        if ($dailyDeposit->status === 'closed') {
            return response()->json(['message' => 'This Daily Deposit account is already closed.'], 422);
        }

        $type = $validated['transaction_type'] ?? 'daily_deposit';
        $amount = (float) $validated['amount'];
        $paymentDate = $validated['payment_date'];

        DB::beginTransaction();
        try {
            if ($type === 'daily_deposit') {
                $dailyDeposit->total_accumulated = round((float) $dailyDeposit->total_accumulated + $amount, 2);

                $ddTx = DailyDepositTransaction::create([
                    'daily_deposit_id' => $dailyDeposit->id,
                    'client_id' => $dailyDeposit->client_id,
                    'transaction_type' => 'daily_deposit',
                    'payment_date' => $paymentDate,
                    'amount' => round($amount, 2),
                    'payment_method' => $validated['payment_method'],
                    'reference_number' => $validated['reference_number'] ?? null,
                    'notes' => $validated['notes'] ?? null,
                    'recorded_by' => $request->user()?->id,
                ]);

                // Check if target amount is reached -> calculate and apply interest
                if ((float) $dailyDeposit->total_accumulated >= (float) $dailyDeposit->target_amount) {
                    $rate = (float) $dailyDeposit->interest_rate;
                    $interestAmount = round((float) $dailyDeposit->total_accumulated * ($rate / 100), 2);
                    $dailyDeposit->interest_amount = $interestAmount;
                    $dailyDeposit->final_amount = round((float) $dailyDeposit->total_accumulated + $interestAmount, 2);
                    $dailyDeposit->status = 'target_reached';

                    if (!$dailyDeposit->interest_applied) {
                        $dailyDeposit->interest_applied = true;
                        $dailyDeposit->target_reached_at = $paymentDate;

                        DailyDepositTransaction::create([
                            'daily_deposit_id' => $dailyDeposit->id,
                            'client_id' => $dailyDeposit->client_id,
                            'transaction_type' => 'interest_applied',
                            'payment_date' => $paymentDate,
                            'amount' => $interestAmount,
                            'payment_method' => 'system',
                            'notes' => "Target amount ₹{$dailyDeposit->target_amount} reached! Interest ({$rate}%) applied.",
                            'recorded_by' => $request->user()?->id,
                        ]);
                    }
                } else {
                    $dailyDeposit->final_amount = round((float) $dailyDeposit->total_accumulated, 2);
                }

                $dailyDeposit->save();
            } else {
                // Withdrawal / payout
                $available = $dailyDeposit->final_amount > 0
                    ? (float) $dailyDeposit->final_amount
                    : (float) $dailyDeposit->total_accumulated;
                if ($amount > $available) {
                    DB::rollBack();
                    return response()->json(['message' => 'Withdrawal amount exceeds available balance.'], 422);
                }

                $dailyDeposit->total_accumulated = max(0, round((float) $dailyDeposit->total_accumulated - $amount, 2));
                $dailyDeposit->final_amount = max(0, round($available - $amount, 2));
                if ($dailyDeposit->final_amount <= 0) {
                    $dailyDeposit->status = 'closed';
                    $dailyDeposit->closed_at = Carbon::now();
                }
                $dailyDeposit->save();

                $ddTx = DailyDepositTransaction::create([
                    'daily_deposit_id' => $dailyDeposit->id,
                    'client_id' => $dailyDeposit->client_id,
                    'transaction_type' => 'withdrawal',
                    'payment_date' => $paymentDate,
                    'amount' => round($amount, 2),
                    'payment_method' => $validated['payment_method'],
                    'reference_number' => $validated['reference_number'] ?? null,
                    'notes' => $validated['notes'] ?? null,
                    'recorded_by' => $request->user()?->id,
                ]);
            }

            $txNum = 'TXN-' . Carbon::now()->format('Ymd') . '-' . str_pad((Transaction::max('id') ?? 0) + 1, 5, '0', STR_PAD_LEFT);
            Transaction::create([
                'transaction_number' => $txNum,
                'transaction_date' => $paymentDate,
                'transaction_type' => $type === 'daily_deposit' ? 'capital_introduced' : 'principal_repaid',
                'type_flow' => $type === 'daily_deposit' ? 'inflow' : 'outflow',
                'amount' => round($amount, 2),
                'account_id' => 1,
                'related_entity_type' => 'client',
                'related_entity_id' => $dailyDeposit->client_id,
                'related_loan_id' => $dailyDeposit->id,
                'payment_method' => $validated['payment_method'],
                'reference_number' => $validated['reference_number'] ?? null,
                'notes' => "Daily Deposit {$type} for {$dailyDeposit->daily_deposit_code} ({$dailyDeposit->client?->full_name})",
                'status' => 'posted',
            ]);

            DB::commit();
            return response()->json([
                'message' => $type === 'daily_deposit'
                    ? 'Daily deposit recorded successfully'
                    : 'Daily deposit withdrawal recorded successfully',
                'daily_deposit' => $dailyDeposit->fresh(['client', 'transactions']),
                'transaction' => $ddTx,
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to record daily deposit transaction: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Explicitly calculate/recalculate interest once target is reached
     */
    public function calculateInterest(Request $request, DailyDeposit $dailyDeposit): JsonResponse
    {
        if ((float) $dailyDeposit->total_accumulated < (float) $dailyDeposit->target_amount) {
            return response()->json([
                'message' => 'Target deposit amount has not been reached yet.',
            ], 422);
        }

        $rate = (float) ($request->input('interest_rate', $dailyDeposit->interest_rate));
        $interestAmount = round((float) $dailyDeposit->total_accumulated * ($rate / 100), 2);
        $finalAmount = round((float) $dailyDeposit->total_accumulated + $interestAmount, 2);

        $dailyDeposit->interest_rate = round($rate, 2);
        $dailyDeposit->interest_amount = $interestAmount;
        $dailyDeposit->final_amount = $finalAmount;
        $dailyDeposit->interest_applied = true;
        $dailyDeposit->target_reached_at = $dailyDeposit->target_reached_at ?? Carbon::today()->toDateString();
        $dailyDeposit->status = 'target_reached';
        $dailyDeposit->save();

        return response()->json([
            'message' => 'Interest calculated and applied successfully',
            'daily_deposit' => $dailyDeposit->fresh(['client', 'transactions']),
        ]);
    }

    /**
     * Update Daily Deposit target or interest rate
     */
    public function update(Request $request, DailyDeposit $dailyDeposit): JsonResponse
    {
        $validated = $request->validate([
            'target_amount' => 'required|numeric|min:1',
            'interest_rate' => 'required|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        $dailyDeposit->update($validated);

        if ((float) $dailyDeposit->total_accumulated >= (float) $dailyDeposit->target_amount) {
            $interestAmount = round((float) $dailyDeposit->total_accumulated * ((float) $dailyDeposit->interest_rate / 100), 2);
            $dailyDeposit->interest_amount = $interestAmount;
            $dailyDeposit->final_amount = round((float) $dailyDeposit->total_accumulated + $interestAmount, 2);
            $dailyDeposit->interest_applied = true;
            $dailyDeposit->status = 'target_reached';
            $dailyDeposit->save();
        }

        return response()->json([
            'message' => 'Daily Deposit updated successfully',
            'daily_deposit' => $dailyDeposit->fresh(['client', 'transactions']),
        ]);
    }
}
