<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Fund;
use App\Services\AuditService;
use App\Services\LoanCalculationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FundController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Fund::with('account');

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('fund_name', 'like', "%{$search}%")
                  ->orWhere('fund_code', 'like', "%{$search}%")
                  ->orWhere('provider_name', 'like', "%{$search}%");
            });
        }

        if ($category = $request->query('category')) {
            $query->where('category', $category);
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $funds = $query->orderBy('id', 'desc')->paginate($request->query('per_page', 15));

        return response()->json($funds);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'fund_name' => 'required|string|max:255',
            'category' => 'required|in:own_capital,borrowed_funds,investor_borrowed,lent_to_customers,available_for_lending,reserved_future,bank_funds,cash_in_hand',
            'provider_name' => 'nullable|string|max:255',
            'principal_amount' => 'required|numeric|min:0',
            'interest_rate' => 'required|numeric|min:0',
            'interest_rate_type' => 'in:monthly,yearly,custom',
            'interest_calculation_method' => 'in:flat,reducing_balance,simple,compound,custom',
            'start_date' => 'nullable|date',
            'maturity_date' => 'nullable|date',
            'repayment_frequency' => 'in:daily,weekly,monthly,quarterly,yearly,lump_sum',
            'account_id' => 'nullable|exists:accounts,id',
            'status' => 'in:active,matured,closed,cancelled',
            'notes' => 'nullable|string',
        ]);

        $latestId = Fund::max('id') ?? 0;
        $validated['fund_code'] = 'FND-' . str_pad($latestId + 1, 4, '0', STR_PAD_LEFT);
        $validated['start_date'] = $validated['start_date'] ?? now()->toDateString();

        // Calculate expected interest if borrowing or interest applies
        $installmentsCount = 12; // default 1 year periods
        if ($validated['interest_rate'] > 0) {
            $calc = LoanCalculationService::calculateSchedule(
                (float) $validated['principal_amount'],
                (float) $validated['interest_rate'],
                $validated['interest_rate_type'] ?? 'yearly',
                $validated['interest_calculation_method'] ?? 'flat',
                $installmentsCount,
                $validated['repayment_frequency'] ?? 'monthly',
                $validated['start_date']
            );
            $validated['total_interest_payable'] = $calc['total_expected_interest'];
            $validated['total_amount_payable'] = $calc['total_expected_repayment'];
            $validated['outstanding_amount'] = $calc['total_expected_repayment'];
            $validated['maturity_date'] = $validated['maturity_date'] ?? $calc['maturity_date'];
        } else {
            $validated['total_interest_payable'] = 0.00;
            $validated['total_amount_payable'] = $validated['principal_amount'];
            $validated['outstanding_amount'] = $validated['principal_amount'];
        }

        $fund = Fund::create($validated);

        AuditService::log('funds', 'create', (string) $fund->id, "Created fund {$fund->fund_name} ({$fund->fund_code})");

        return response()->json([
            'message' => 'Fund created successfully',
            'fund' => $fund->load('account'),
        ], 201);
    }

    public function show(Fund $fund): JsonResponse
    {
        return response()->json([
            'fund' => $fund->load('account'),
            'breakdown' => [
                'principal' => (float) $fund->principal_amount,
                'interest' => (float) $fund->total_interest_payable,
                'total_payable' => (float) $fund->total_amount_payable,
                'amount_repaid' => (float) $fund->amount_repaid,
                'outstanding_principal' => max(0, (float) ($fund->principal_amount - $fund->amount_repaid)),
                'outstanding_amount' => (float) $fund->outstanding_amount,
            ],
        ]);
    }

    public function update(Request $request, Fund $fund): JsonResponse
    {
        $validated = $request->validate([
            'fund_name' => 'sometimes|required|string|max:255',
            'category' => 'sometimes|required|in:own_capital,borrowed_funds,investor_borrowed,lent_to_customers,available_for_lending,reserved_future,bank_funds,cash_in_hand',
            'provider_name' => 'nullable|string|max:255',
            'account_id' => 'nullable|exists:accounts,id',
            'status' => 'in:active,matured,closed,cancelled',
            'notes' => 'nullable|string',
        ]);

        $fund->update($validated);
        AuditService::log('funds', 'update', (string) $fund->id, "Updated fund {$fund->fund_name}");

        return response()->json([
            'message' => 'Fund updated successfully',
            'fund' => $fund->load('account'),
        ]);
    }

    public function destroy(Fund $fund): JsonResponse
    {
        $fund->delete();
        AuditService::log('funds', 'delete', (string) $fund->id, "Deleted fund {$fund->fund_name}");

        return response()->json(['message' => 'Fund deleted successfully']);
    }
}
