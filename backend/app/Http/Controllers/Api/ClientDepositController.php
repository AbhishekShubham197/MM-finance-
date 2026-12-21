<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ClientDeposit;
use App\Models\ClientDepositTransaction;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ClientDepositController extends Controller
{
    /**
     * Record an interest payout or partial/full withdrawal for a Fixed Deposit
     */
    public function recordTransaction(Request $request, ClientDeposit $deposit): JsonResponse
    {
        $validated = $request->validate([
            'transaction_type' => 'required|in:interest_payout,partial_withdrawal,full_withdrawal',
            'payment_date' => 'required|date',
            'amount' => 'required|numeric|min:0.01',
            'payment_method' => 'required|in:cash,bank_transfer,upi,cheque,other',
            'reference_number' => 'nullable|string|max:100',
            'notes' => 'nullable|string',
        ]);

        if ($deposit->status === 'closed') {
            return response()->json(['message' => 'This deposit account is already closed.'], 422);
        }

        $amount = (float) $validated['amount'];
        $type = $validated['transaction_type'];

        DB::beginTransaction();
        try {
            $principalComponent = 0.00;
            $interestComponent = 0.00;

            if ($type === 'interest_payout') {
                $interestComponent = $amount;
                $deposit->interest_paid = round((float) $deposit->interest_paid + $amount, 2);
            } elseif ($type === 'partial_withdrawal') {
                if ($amount > (float) $deposit->remaining_principal) {
                    DB::rollBack();
                    return response()->json(['message' => 'Withdrawal amount exceeds remaining principal balance.'], 422);
                }
                $principalComponent = $amount;
                $deposit->principal_withdrawn = round((float) $deposit->principal_withdrawn + $amount, 2);
                $deposit->remaining_principal = max(0, round((float) $deposit->remaining_principal - $amount, 2));
                if ($deposit->remaining_principal <= 0) {
                    $deposit->status = 'closed';
                    $deposit->closed_at = Carbon::now();
                }
            } else {
                // Full withdrawal settles remaining principal + pending interest
                $pendingInterest = max(0, round((float) $deposit->total_interest_amount - (float) $deposit->interest_paid, 2));
                $principalComponent = (float) $deposit->remaining_principal;
                $interestComponent = max(0, round($amount - $principalComponent, 2));

                $deposit->principal_withdrawn = round((float) $deposit->principal_withdrawn + $principalComponent, 2);
                $deposit->remaining_principal = 0.00;
                $deposit->interest_paid = round((float) $deposit->interest_paid + $interestComponent, 2);
                $deposit->status = 'closed';
                $deposit->closed_at = Carbon::now();
            }

            $deposit->save();

            $depTx = ClientDepositTransaction::create([
                'client_deposit_id' => $deposit->id,
                'client_id' => $deposit->client_id,
                'transaction_type' => $type,
                'payment_date' => $validated['payment_date'],
                'amount' => round($amount, 2),
                'principal_component' => round($principalComponent, 2),
                'interest_component' => round($interestComponent, 2),
                'payment_method' => $validated['payment_method'],
                'reference_number' => $validated['reference_number'] ?? null,
                'notes' => $validated['notes'] ?? null,
                'recorded_by' => $request->user()?->id,
            ]);

            $txNum = 'TXN-' . Carbon::now()->format('Ymd') . '-' . str_pad((Transaction::max('id') ?? 0) + 1, 5, '0', STR_PAD_LEFT);
            Transaction::create([
                'transaction_number' => $txNum,
                'transaction_date' => $validated['payment_date'],
                'transaction_type' => $type === 'interest_payout' ? 'interest_paid' : 'principal_repaid',
                'type_flow' => 'outflow',
                'amount' => round($amount, 2),
                'account_id' => 1,
                'related_entity_type' => 'client',
                'related_entity_id' => $deposit->client_id,
                'related_loan_id' => $deposit->id,
                'payment_method' => $validated['payment_method'],
                'reference_number' => $validated['reference_number'] ?? null,
                'notes' => "FD {$type} for {$deposit->deposit_code} ({$deposit->client?->full_name})",
                'status' => 'posted',
            ]);

            DB::commit();
            return response()->json([
                'message' => 'Fixed Deposit transaction recorded successfully',
                'deposit' => $deposit->fresh('transactions'),
                'transaction' => $depTx,
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to record deposit transaction: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Update deposit metadata (rate, payout type, notes) without overwriting existing transactions
     */
    public function update(Request $request, ClientDeposit $deposit): JsonResponse
    {
        $validated = $request->validate([
            'interest_rate' => 'required|numeric|min:0',
            'interest_payout_type' => 'required|in:monthly,quarterly,yearly,at_maturity',
            'notes' => 'nullable|string',
        ]);

        $deposit->update($validated);

        return response()->json([
            'message' => 'Deposit details updated successfully',
            'deposit' => $deposit,
        ]);
    }
}
