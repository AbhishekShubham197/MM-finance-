<?php

namespace App\Services;

use App\Models\Account;
use App\Models\Expense;
use App\Models\Fund;
use App\Models\LoanGiven;
use App\Models\LoanInstallment;
use App\Models\LoanRepayment;
use App\Models\LoanTaken;
use App\Models\LoanTakenRepayment;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class FinancialAccountingService
{
    /**
     * Compute full dashboard financial indicators with date filters.
     */
    public static function getDashboardMetrics(?string $startDate = null, ?string $endDate = null): array
    {
        $start = $startDate ? Carbon::parse($startDate)->startOfDay() : null;
        $end = $endDate ? Carbon::parse($endDate)->endOfDay() : null;

        // 1. Total Funds Available (Real balances in active cash/bank accounts)
        $totalFundsAvailable = (float) Account::where('is_active', true)->sum('current_balance');

        // 2. Total Funds Invested / Lent (Active Principal Outstanding on customer loans)
        $totalFundsInvested = (float) LoanGiven::whereIn('status', ['active', 'overdue'])->sum('principal_outstanding');

        // 3. Loans Given metrics
        $loansGivenQuery = LoanGiven::query();
        if ($start && $end) {
            $loansGivenQuery->whereBetween('start_date', [$start, $end]);
        }
        $totalLoansGivenCount = (clone $loansGivenQuery)->count();
        $totalLoansGivenPrincipal = (float) (clone $loansGivenQuery)->sum('principal_amount');

        // 4. Loans Taken metrics
        $loansTakenQuery = LoanTaken::query();
        if ($start && $end) {
            $loansTakenQuery->whereBetween('borrowing_date', [$start, $end]);
        }
        $totalLoansTakenCount = (clone $loansTakenQuery)->count();
        $totalLoansTakenPrincipal = (float) (clone $loansTakenQuery)->sum('principal_amount');

        // 5. Total Principal Outstanding on Customer Loans
        $totalPrincipalOutstanding = (float) LoanGiven::whereIn('status', ['active', 'overdue'])->sum('principal_outstanding');

        // 6. Overdue Loan Amount
        $overdueInstallments = LoanInstallment::where('status', 'overdue')
            ->orWhere(function ($q) {
                $q->where('status', 'pending')->where('due_date', '<', Carbon::today());
            });
        $totalOverdueAmount = (float) $overdueInstallments->sum(DB::raw('(principal_due - principal_paid) + (interest_due - interest_paid)'));

        // 7. Active and Closed loans
        $activeLoansCount = LoanGiven::whereIn('status', ['active', 'overdue'])->count();
        $closedLoansCount = LoanGiven::where('status', 'closed')->count();

        // 8. Financial Inflows, Outflows, Income and Expenses
        $repaymentsQuery = LoanRepayment::where('status', 'completed');
        if ($start && $end) {
            $repaymentsQuery->whereBetween('payment_date', [$start, $end]);
        }
        $interestEarned = (float) (clone $repaymentsQuery)->sum('interest_amount');
        $principalReceived = (float) (clone $repaymentsQuery)->sum('principal_amount');
        $penaltiesReceived = (float) (clone $repaymentsQuery)->sum('penalty_amount');
        $totalReceived = $principalReceived + $interestEarned + $penaltiesReceived;

        // Processing fees earned from loans
        $feesEarnedQuery = LoanGiven::whereIn('status', ['active', 'approved', 'closed']);
        if ($start && $end) {
            $feesEarnedQuery->whereBetween('start_date', [$start, $end]);
        }
        $processingFeesEarned = (float) (clone $feesEarnedQuery)->sum('processing_fee');

        // Total Gross Income
        $totalIncome = $interestEarned + $penaltiesReceived + $processingFeesEarned;

        // Interest Expense on business borrowings
        $takenRepaymentsQuery = LoanTakenRepayment::query();
        if ($start && $end) {
            $takenRepaymentsQuery->whereBetween('payment_date', [$start, $end]);
        }
        $interestExpense = (float) (clone $takenRepaymentsQuery)->sum('interest_paid');
        $principalRepaidOnBorrowings = (float) (clone $takenRepaymentsQuery)->sum('principal_paid');

        // Business Operational Expenses (salaries, commissions, rent, etc.)
        $expensesQuery = Expense::whereIn('status', ['paid', 'approved']);
        if ($start && $end) {
            $expensesQuery->whereBetween('expense_date', [$start, $end]);
        }
        $totalBusinessExpenses = (float) (clone $expensesQuery)->sum('amount');

        // Total Outflow (Principal Disbursed + Borrowing repayments + Expenses)
        $disbursedQuery = LoanGiven::whereIn('status', ['active', 'closed', 'overdue']);
        if ($start && $end) {
            $disbursedQuery->whereBetween('start_date', [$start, $end]);
        }
        $totalDisbursed = (float) (clone $disbursedQuery)->sum('amount_disbursed');
        $totalPaid = $totalDisbursed + $principalRepaidOnBorrowings + $interestExpense + $totalBusinessExpenses;

        // Strict Net Profit / Loss = Income - Expenses
        $netProfitLoss = $totalIncome - ($interestExpense + $totalBusinessExpenses);

        return [
            'total_funds_available' => round($totalFundsAvailable, 2),
            'total_funds_invested' => round($totalFundsInvested, 2),
            'total_loans_given_count' => $totalLoansGivenCount,
            'total_loans_given' => round($totalLoansGivenPrincipal, 2),
            'total_loans_taken_count' => $totalLoansTakenCount,
            'total_loans_taken' => round($totalLoansTakenPrincipal, 2),
            'total_principal_outstanding' => round($totalPrincipalOutstanding, 2),
            'total_amount_received' => round($totalReceived, 2),
            'total_amount_paid' => round($totalPaid, 2),
            'total_interest_earned' => round($interestEarned, 2),
            'total_interest_expense' => round($interestExpense, 2),
            'total_processing_fees' => round($processingFeesEarned, 2),
            'total_business_expenses' => round($totalBusinessExpenses, 2),
            'net_profit_loss' => round($netProfitLoss, 2),
            'overdue_loan_amount' => round($totalOverdueAmount, 2),
            'active_loans' => $activeLoansCount,
            'closed_loans' => $closedLoansCount,
        ];
    }

    /**
     * Generate monthly trends for Inflow/Outflow and Profit & Loss (past 6-12 months).
     */
    public static function getMonthlyTrends(int $months = 6): array
    {
        $trends = [];
        $now = Carbon::now();

        for ($i = $months - 1; $i >= 0; $i--) {
            $mStart = $now->copy()->subMonths($i)->startOfMonth();
            $mEnd = $now->copy()->subMonths($i)->endOfMonth();
            $monthKey = $mStart->format('M Y');

            // Inflow: Repayments + Borrowing disbursements + other capital
            $repayments = (float) LoanRepayment::where('status', 'completed')
                ->whereBetween('payment_date', [$mStart, $mEnd])
                ->sum('total_amount');

            $interestIncome = (float) LoanRepayment::where('status', 'completed')
                ->whereBetween('payment_date', [$mStart, $mEnd])
                ->sum('interest_amount');

            // Outflow: Disbursements + Expenses + Borrowing interest
            $disbursed = (float) LoanGiven::whereIn('status', ['active', 'closed', 'overdue'])
                ->whereBetween('start_date', [$mStart, $mEnd])
                ->sum('amount_disbursed');

            $expenses = (float) Expense::whereIn('status', ['paid', 'approved'])
                ->whereBetween('expense_date', [$mStart, $mEnd])
                ->sum('amount');

            $interestExpense = (float) LoanTakenRepayment::whereBetween('payment_date', [$mStart, $mEnd])
                ->sum('interest_paid');

            $inflow = $repayments;
            $outflow = $disbursed + $expenses + $interestExpense;
            $profit = $interestIncome - ($expenses + $interestExpense);

            $trends[] = [
                'month' => $monthKey,
                'inflow' => round($inflow, 2),
                'outflow' => round($outflow, 2),
                'interest_income' => round($interestIncome, 2),
                'interest_expense' => round($interestExpense, 2),
                'expenses' => round($expenses, 2),
                'net_profit' => round($profit, 2),
            ];
        }

        return $trends;
    }

    /**
     * Fund Category allocation for pie chart.
     */
    public static function getFundAllocation(): array
    {
        $categories = Fund::select('category', DB::raw('SUM(principal_amount) as total'))
            ->groupBy('category')
            ->get();

        $labels = [
            'own_capital' => 'Own Capital',
            'borrowed_funds' => 'Borrowed Funds',
            'investor_borrowed' => 'Investor Funds',
            'lent_to_customers' => 'Lent to Customers',
            'available_for_lending' => 'Available for Lending',
            'reserved_future' => 'Reserved Future',
            'bank_funds' => 'Bank Funds',
            'cash_in_hand' => 'Cash in Hand',
        ];

        return $categories->map(function ($item) use ($labels) {
            return [
                'category' => $labels[$item->category] ?? ucfirst($item->category),
                'amount' => (float) $item->total,
            ];
        })->toArray();
    }
}
