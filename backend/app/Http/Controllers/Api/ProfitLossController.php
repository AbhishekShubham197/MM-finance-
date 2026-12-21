<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Associate;
use App\Models\Customer;
use App\Models\Expense;
use App\Models\Fund;
use App\Models\LoanGiven;
use App\Models\LoanRepayment;
use App\Models\LoanTakenRepayment;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProfitLossController extends Controller
{
    /**
     * Profit and Loss statement with period grouping (daily, monthly, yearly, custom)
     */
    public function getProfitLossStatement(Request $request): JsonResponse
    {
        $period = $request->query('period', 'monthly'); // daily, monthly, yearly, custom
        $startDate = $request->query('start_date');
        $endDate = $request->query('end_date');

        if (!$startDate || !$endDate) {
            $now = Carbon::now();
            switch ($period) {
                case 'daily':
                    $startDate = $now->toDateString();
                    $endDate = $now->toDateString();
                    break;
                case 'yearly':
                    $startDate = $now->copy()->startOfYear()->toDateString();
                    $endDate = $now->copy()->endOfYear()->toDateString();
                    break;
                case 'monthly':
                default:
                    $startDate = $now->copy()->startOfMonth()->toDateString();
                    $endDate = $now->copy()->endOfMonth()->toDateString();
                    break;
            }
        }

        // 1. REVENUE / INCOME
        // Interest Income from Loan Repayments
        $interestIncome = (float) LoanRepayment::where('status', 'completed')
            ->whereBetween('payment_date', [$startDate, $endDate])
            ->sum('interest_amount');

        // Penalty / Late Fee Income
        $penaltyIncome = (float) LoanRepayment::where('status', 'completed')
            ->whereBetween('payment_date', [$startDate, $endDate])
            ->sum('penalty_amount');

        // Processing Fee Income from Loans
        $processingFeeIncome = (float) LoanGiven::whereIn('status', ['active', 'approved', 'closed'])
            ->whereBetween('start_date', [$startDate, $endDate])
            ->sum('processing_fee');

        $totalIncome = $interestIncome + $penaltyIncome + $processingFeeIncome;

        // 2. EXPENSES
        // Interest Expense on business borrowings
        $interestExpense = (float) LoanTakenRepayment::whereBetween('payment_date', [$startDate, $endDate])
            ->sum('interest_paid');

        // Categorized Operating Expenses
        $expenseRows = Expense::whereIn('status', ['paid', 'approved'])
            ->whereBetween('expense_date', [$startDate, $endDate])
            ->select('category', DB::raw('SUM(amount) as total'))
            ->groupBy('category')
            ->get();

        $expenseBreakdown = [];
        $totalOperatingExpenses = 0;
        foreach ($expenseRows as $row) {
            $amt = (float) $row->total;
            $expenseBreakdown[$row->category] = $amt;
            $totalOperatingExpenses += $amt;
        }

        $totalExpenses = $interestExpense + $totalOperatingExpenses;
        $netProfitLoss = $totalIncome - $totalExpenses;

        return response()->json([
            'period' => [
                'type' => $period,
                'start_date' => $startDate,
                'end_date' => $endDate,
            ],
            'income' => [
                'interest_income' => round($interestIncome, 2),
                'late_penalty_income' => round($penaltyIncome, 2),
                'processing_fees' => round($processingFeeIncome, 2),
                'total_income' => round($totalIncome, 2),
            ],
            'expenses' => [
                'interest_expense' => round($interestExpense, 2),
                'operating_expenses_breakdown' => $expenseBreakdown,
                'total_operating_expenses' => round($totalOperatingExpenses, 2),
                'total_expenses' => round($totalExpenses, 2),
            ],
            'net_profit_loss' => round($netProfitLoss, 2),
            'profit_margin_pct' => $totalIncome > 0 ? round(($netProfitLoss / $totalIncome) * 100, 2) : 0,
        ]);
    }

    /**
     * Customer-wise Interest Income Report
     */
    public function customerInterestReport(): JsonResponse
    {
        $report = Customer::select('customers.id', 'customers.customer_code', 'customers.full_name')
            ->join('loans_given', 'loans_given.customer_id', '=', 'customers.id')
            ->join('loan_repayments', 'loan_repayments.loan_given_id', '=', 'loans_given.id')
            ->where('loan_repayments.status', 'completed')
            ->select(
                'customers.id',
                'customers.customer_code',
                'customers.full_name',
                DB::raw('SUM(loan_repayments.interest_amount) as total_interest_paid'),
                DB::raw('SUM(loan_repayments.principal_amount) as total_principal_repaid'),
                DB::raw('COUNT(DISTINCT loans_given.id) as loans_count')
            )
            ->groupBy('customers.id', 'customers.customer_code', 'customers.full_name')
            ->orderBy('total_interest_paid', 'desc')
            ->limit(50)
            ->get();

        return response()->json($report);
    }

    /**
     * Loan-wise Profitability Report
     */
    public function loanProfitabilityReport(): JsonResponse
    {
        $loans = LoanGiven::with(['customer'])
            ->select(
                'id',
                'loan_code',
                'customer_id',
                'principal_amount',
                'processing_fee',
                'amount_disbursed',
                'amount_repaid',
                'principal_outstanding',
                'interest_outstanding',
                'status'
            )
            ->withSum(['repayments as collected_interest' => function ($q) {
                $q->where('status', 'completed');
            }], 'interest_amount')
            ->withSum(['repayments as collected_penalty' => function ($q) {
                $q->where('status', 'completed');
            }], 'penalty_amount')
            ->orderBy('id', 'desc')
            ->limit(50)
            ->get();

        $result = $loans->map(function ($loan) {
            $interest = (float) ($loan->collected_interest ?? 0);
            $fee = (float) $loan->processing_fee;
            $penalty = (float) ($loan->collected_penalty ?? 0);
            $grossProfit = $interest + $fee + $penalty;

            return [
                'id' => $loan->id,
                'loan_code' => $loan->loan_code,
                'customer_name' => $loan->customer?->full_name,
                'principal_amount' => (float) $loan->principal_amount,
                'processing_fee' => $fee,
                'interest_earned' => $interest,
                'penalty_earned' => $penalty,
                'gross_profit' => round($grossProfit, 2),
                'principal_outstanding' => (float) $loan->principal_outstanding,
                'status' => $loan->status,
            ];
        });

        return response()->json($result);
    }

    /**
     * Associate Commission Report
     */
    public function associateCommissionReport(): JsonResponse
    {
        $associates = Associate::select(
            'id',
            'associate_code',
            'full_name',
            'commission_type',
            'commission_rate',
            'commission_payable',
            'commission_paid',
            'commission_outstanding',
            'status'
        )->get();

        return response()->json($associates);
    }
}
