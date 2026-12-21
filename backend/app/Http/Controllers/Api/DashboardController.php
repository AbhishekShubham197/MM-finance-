<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\ClientDeposit;
use App\Models\Customer;
use App\Models\Expense;
use App\Models\LoanGiven;
use App\Models\LoanInstallment;
use App\Models\LoanRepayment;
use App\Models\LoanTaken;
use App\Models\LoanTakenRepayment;
use App\Models\SystemSetting;
use App\Services\FineCalculationService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // 1. Recalculate fines on active loans dynamically
        FineCalculationService::calculateAllActiveFines();

        $today = Carbon::today()->toDateString();
        $filter = $request->query('filter', 'all'); // 'all', 'daily', 'weekly', 'monthly', 'yearly'

        // Base query for active customer loans
        $customerLoanQuery = LoanGiven::with(['customer', 'installments'])->whereIn('status', ['active', 'overdue']);
        if ($filter !== 'all') {
            $customerLoanQuery->where(function ($q) use ($filter) {
                $q->where('payment_type', $filter)
                  ->orWhere('repayment_frequency', $filter);
            });
        }
        $activeCustomerLoans = $customerLoanQuery->get();

        // A. Total Market Amount & Total Outstanding Loan
        $totalMarketAmount = (float) $activeCustomerLoans->sum(function ($loan) {
            return $loan->remaining_amount > 0
                ? $loan->remaining_amount
                : max(0, $loan->total_expected_repayment - $loan->amount_repaid);
        });

        $totalOutstandingLoan = $totalMarketAmount;

        // Total Fine Collected (from repayments penalty_amount or loan total_fine_paid)
        $repaymentFineQuery = LoanRepayment::where('status', 'completed');
        if ($filter !== 'all') {
            $repaymentFineQuery->whereHas('loanGiven', function ($q) use ($filter) {
                $q->where('payment_type', $filter)->orWhere('repayment_frequency', $filter);
            });
        }
        $totalFineCollected = (float) $repaymentFineQuery->sum('penalty_amount');

        // Base installment query for active/overdue loans
        $installmentQuery = LoanInstallment::whereHas('loanGiven', function ($q) use ($filter) {
            $q->whereIn('status', ['active', 'overdue']);
            if ($filter !== 'all') {
                $q->where(function ($sq) use ($filter) {
                    $sq->where('payment_type', $filter)->orWhere('repayment_frequency', $filter);
                });
            }
        });

        // Customers with Pending / Overdue Payments
        $customersWithPendingQuery = Customer::whereHas('loansGiven', function ($q) use ($filter) {
            $q->whereIn('status', ['active', 'overdue']);
            if ($filter !== 'all') {
                $q->where(function ($sq) use ($filter) {
                    $sq->where('payment_type', $filter)->orWhere('repayment_frequency', $filter);
                });
            }
            $q->whereHas('installments', function ($iq) {
                $iq->whereIn('status', ['pending', 'overdue', 'partial']);
            });
        });
        $customersPendingPayments = $customersWithPendingQuery->count();

        // C. Total Money to Collect
        $totalMoneyToCollect = $totalMarketAmount;

        // D. Total Money to Pay = Total outstanding amount that I need to return to all clients
        $activeClientLoans = LoanTaken::with('client')->whereIn('status', ['active', 'overdue'])->get();
        $activeFdDeposits = ClientDeposit::with('client')->whereIn('status', ['active', 'matured'])->get();

        $totalClientLoanPay = (float) $activeClientLoans->sum(function ($loan) {
            return $loan->remaining_amount > 0
                ? $loan->remaining_amount
                : max(0, $loan->total_amount_payable - $loan->amount_repaid);
        });
        $totalFdPay = (float) $activeFdDeposits->sum(function ($dep) {
            $pendingInt = max(0, (float) $dep->total_interest_amount - (float) $dep->interest_paid);
            return (float) $dep->remaining_principal + $pendingInt;
        });
        $totalMoneyToPay = $totalClientLoanPay + $totalFdPay;

        // E. Total Money Available
        $openingBalance = (float) (SystemSetting::where('key', 'opening_balance')->value('value') ?? 0);
        $totalCustomerCollections = (float) LoanRepayment::where('status', 'completed')->sum('total_amount');
        $totalClientReturns = (float) LoanTakenRepayment::sum('total_paid');
        $otherExpenses = (float) Expense::where('status', 'paid')->sum('amount');
        $totalMoneyAvailable = $openingBalance + $totalCustomerCollections - $totalClientReturns - $otherExpenses;

        // F. Profit / Loss
        $interestEarned = (float) LoanRepayment::where('status', 'completed')->sum('interest_amount');
        if ($interestEarned == 0 && $totalCustomerCollections > 0) {
            $allLoans = LoanGiven::all();
            foreach ($allLoans as $l) {
                $totPayable = (float) ($l->total_payable > 0 ? $l->total_payable : $l->total_expected_repayment);
                $totInterest = (float) ($l->total_interest > 0 ? $l->total_interest : $l->total_expected_interest);
                if ($totPayable > 0 && $l->amount_repaid > 0) {
                    $ratio = $totInterest / $totPayable;
                    $interestEarned += ($l->amount_repaid * $ratio);
                }
            }
        }

        $interestPayable = (float) LoanTakenRepayment::sum('interest_paid');
        if ($interestPayable == 0 && $totalClientReturns > 0) {
            $allClientLoans = LoanTaken::all();
            foreach ($allClientLoans as $cl) {
                $totReturn = (float) ($cl->total_return_amount > 0 ? $cl->total_return_amount : $cl->total_amount_payable);
                $totInterest = (float) ($cl->total_interest > 0 ? $cl->total_interest : $cl->total_interest_payable);
                if ($totReturn > 0 && $cl->amount_returned > 0) {
                    $ratio = $totInterest / $totReturn;
                    $interestPayable += ($cl->amount_returned * $ratio);
                }
            }
        }

        $netProfitLoss = $interestEarned - $interestPayable - $otherExpenses;

        // B. Today's Collection: customers with payment due today (or overdue / daily)
        $todayLoansQuery = LoanGiven::with(['customer', 'installments'])
            ->whereIn('status', ['active', 'overdue']);
        if ($filter !== 'all') {
            $todayLoansQuery->where(function ($q) use ($filter) {
                $q->where('payment_type', $filter)->orWhere('repayment_frequency', $filter);
            });
        }
        $todayLoans = $todayLoansQuery->where(function ($q) use ($today) {
                $q->whereDate('next_due_date', '<=', $today)
                  ->orWhere('payment_type', 'daily')
                  ->orWhere('repayment_frequency', 'daily');
            })
            ->get();

        $todayCollections = [];
        foreach ($todayLoans as $loan) {
            // Check if paid today
            $paidToday = LoanRepayment::where('loan_given_id', $loan->id)
                ->whereDate('payment_date', $today)
                ->sum('total_amount');

            // Find current due installment and all pending installments up to today
            $currentInst = $loan->installments
                ->whereIn('status', ['overdue', 'pending', 'partial'])
                ->sortBy('installment_number')
                ->first();

            $instAmount = $currentInst
                ? max(0, round((float) $currentInst->total_due - (float) $currentInst->total_paid, 2))
                : ($loan->installment_amount > 0 ? (float) $loan->installment_amount : (float) $loan->remaining_amount);

            $todayCarbon = Carbon::today();
            if ($loan->installments->count() > 0) {
                $pendingUpToToday = $loan->installments
                    ->where('status', '!=', 'paid')
                    ->filter(fn ($i) => $i->due_date && Carbon::parse($i->due_date)->lte($todayCarbon));

                $pendingCount = max(1, $pendingUpToToday->count());
                $missedCount = $pendingUpToToday
                    ->filter(fn ($i) => Carbon::parse($i->due_date)->lt($todayCarbon))
                    ->count();

                $earliestDue = $pendingUpToToday->sortBy('due_date')->first()?->due_date;
                $overdueDays = $earliestDue && Carbon::parse($earliestDue)->lt($todayCarbon)
                    ? Carbon::parse($earliestDue)->diffInDays($todayCarbon)
                    : 0;

                $pendingInstallmentsTotal = round((float) $pendingUpToToday->sum(function ($i) {
                    return max(0, (float) $i->total_due - (float) $i->total_paid);
                }), 2);
                if ($pendingInstallmentsTotal <= 0) {
                    $pendingInstallmentsTotal = round($instAmount * $pendingCount, 2);
                }

                $fineAmount = round((float) $pendingUpToToday->sum(function ($i) {
                    return max(0, (float) $i->fine_amount - (float) $i->fine_paid);
                }), 2);
            } else {
                // Fallback for loans without pre-generated installment rows
                $nextDue = $loan->next_due_date ? Carbon::parse($loan->next_due_date) : $todayCarbon;
                $overdueDays = $nextDue->lt($todayCarbon) ? $nextDue->diffInDays($todayCarbon) : 0;
                $freq = $loan->payment_type ?: ($loan->repayment_frequency ?: 'daily');

                if ($freq === 'daily') {
                    $missedCount = $overdueDays;
                } elseif ($freq === 'weekly') {
                    $missedCount = (int) floor($overdueDays / 7);
                } elseif ($freq === 'monthly') {
                    $missedCount = (int) floor($overdueDays / 30);
                } elseif ($freq === 'yearly') {
                    $missedCount = (int) floor($overdueDays / 365);
                } else {
                    $missedCount = $overdueDays > 0 ? 1 : 0;
                }
                $pendingCount = $missedCount + 1;
                $pendingInstallmentsTotal = min((float) $loan->remaining_amount, round($instAmount * $pendingCount, 2));
                $fineAmount = 0.00;
            }

            $totalDueNow = round($pendingInstallmentsTotal + $fineAmount, 2);

            $todayCollections[] = [
                'loan_id' => $loan->id,
                'installment_id' => $currentInst?->id,
                'loan_code' => $loan->loan_agreement_number ?: $loan->loan_code,
                'customer_id' => $loan->customer_id,
                'customer_name' => $loan->customer?->full_name ?? 'Unknown',
                'profile_photo_url' => $loan->customer?->profile_photo_url,
                'phone' => $loan->customer?->phone ?? 'N/A',
                'today_due_amount' => round($instAmount, 2),
                'pending_installments_count' => $pendingCount,
                'missed_installments_count' => $missedCount,
                'overdue_days' => $overdueDays,
                'fine_amount' => round($fineAmount, 2),
                'total_due_with_fine' => $totalDueNow,
                'due_date' => $loan->next_due_date?->format('Y-m-d') ?: $today,
                'paid_today_amount' => round($paidToday, 2),
                'status' => $paidToday >= $totalDueNow ? 'Paid' : ($paidToday > 0 ? 'Partial' : 'Unpaid'),
            ];
        }

        // G. Dashboard Alerts & Installment Specifics
        // 1. Today's Due Installments
        $todayDueInsts = (clone $installmentQuery)
            ->with(['loanGiven.customer'])
            ->whereDate('due_date', $today)
            ->where('status', '!=', 'paid')
            ->get()
            ->map(function ($inst) {
                return [
                    'installment_id' => $inst->id,
                    'installment_number' => $inst->installment_number,
                    'customer_name' => $inst->loanGiven?->customer?->full_name,
                    'profile_photo_url' => $inst->loanGiven?->customer?->profile_photo_url,
                    'phone' => $inst->loanGiven?->customer?->phone,
                    'amount' => (float) $inst->total_due,
                    'fine' => (float) $inst->fine_amount,
                    'total_due' => round((float) $inst->total_due + (float) $inst->fine_amount, 2),
                    'due_date' => $inst->due_date?->format('Y-m-d'),
                    'loan_id' => $inst->loan_given_id,
                ];
            });

        // 2. Overdue Installments & Overdue Payments (Only due_date < today and unpaid remaining balance > 0)
        $overdueInsts = (clone $installmentQuery)
            ->with(['loanGiven.customer'])
            ->whereDate('due_date', '<', $today)
            ->where('status', '!=', 'paid')
            ->orderBy('due_date')
            ->orderBy('installment_number')
            ->get()
            ->map(function ($inst) {
                $pendingAmount = max(0, round((float) $inst->total_due - (float) $inst->total_paid, 2));
                $pendingFine = max(0, round((float) $inst->fine_amount - (float) $inst->fine_paid, 2));
                $totalDue = round($pendingAmount + $pendingFine, 2);

                return [
                    'installment_id' => $inst->id,
                    'installment_number' => $inst->installment_number,
                    'customer_id' => $inst->loanGiven?->customer_id,
                    'customer_name' => $inst->loanGiven?->customer?->full_name,
                    'profile_photo_url' => $inst->loanGiven?->customer?->profile_photo_url,
                    'phone' => $inst->loanGiven?->customer?->phone,
                    'loan_code' => $inst->loanGiven?->loan_agreement_number ?: $inst->loanGiven?->loan_code,
                    'original_amount' => round((float) $inst->total_due, 2),
                    'paid_amount' => round((float) $inst->total_paid, 2),
                    'amount' => $pendingAmount,
                    'fine' => $pendingFine,
                    'overdue_days' => (int) $inst->overdue_days,
                    'total_due' => $totalDue,
                    'due_date' => $inst->due_date?->format('Y-m-d'),
                    'status' => $inst->status,
                    'loan_id' => $inst->loan_given_id,
                ];
            })
            ->filter(fn ($item) => $item['total_due'] > 0)
            ->values();

        $totalOverdueInstallments = $overdueInsts->count();
        $totalPendingInstallmentAmount = round((float) $overdueInsts->sum('amount'), 2);
        $totalOverdueFine = round((float) $overdueInsts->sum('fine'), 2);
        // Total Overdue shows the sum of all pending installment amounts without fine
        $totalOverdueAmount = $totalPendingInstallmentAmount;

        // 3. Clients Whose Payments Are Due Today
        $clientsDueToday = LoanTaken::with('client')
            ->whereIn('status', ['active', 'overdue'])
            ->whereDate('next_due_date', '<=', $today)
            ->get()
            ->map(function ($cl) {
                return [
                    'client_id' => $cl->client_id,
                    'client_name' => $cl->client?->full_name ?: $cl->lender_name,
                    'profile_photo_url' => $cl->client?->profile_photo_url,
                    'phone' => $cl->client?->phone ?? 'N/A',
                    'amount' => $cl->installment_amount ?: $cl->remaining_amount,
                    'due_date' => $cl->next_due_date?->format('Y-m-d'),
                    'borrowing_id' => $cl->id,
                ];
            });

        // Build detailed breakdowns for clickable Dashboard Summary Cards
        $outstandingBreakdown = $activeCustomerLoans->map(function ($loan) {
            $rem = $loan->remaining_amount > 0
                ? (float) $loan->remaining_amount
                : max(0, (float) $loan->total_expected_repayment - (float) $loan->amount_repaid);
            return [
                'customer_name' => $loan->customer?->full_name ?? 'Unknown',
                'phone' => $loan->customer?->phone ?? 'N/A',
                'loan_code' => $loan->loan_agreement_number ?: $loan->loan_code,
                'principal_amount' => round((float) $loan->principal_amount, 2),
                'amount_repaid' => round((float) $loan->amount_repaid, 2),
                'remaining_amount' => round($rem, 2),
                'status' => $loan->status,
            ];
        })->values();

        $fineRepaymentsBreakdown = (clone $repaymentFineQuery)
            ->with(['loanGiven.customer'])
            ->where('penalty_amount', '>', 0)
            ->orderByDesc('payment_date')
            ->get()
            ->map(function ($rep) {
                return [
                    'customer_name' => $rep->loanGiven?->customer?->full_name ?? 'Unknown',
                    'payment_date' => $rep->payment_date?->format('Y-m-d'),
                    'penalty_amount' => round((float) $rep->penalty_amount, 2),
                    'total_amount' => round((float) $rep->total_amount, 2),
                    'payment_mode' => $rep->payment_mode ?? 'cash',
                ];
            })->values();

        $pendingBorrowersBreakdown = $customersWithPendingQuery->with('loansGiven')->get()->map(function ($cust) {
            $rem = (float) $cust->loansGiven->whereIn('status', ['active', 'overdue'])->sum(function ($l) {
                return $l->remaining_amount > 0 ? $l->remaining_amount : max(0, $l->total_expected_repayment - $l->amount_repaid);
            });
            return [
                'customer_name' => $cust->full_name,
                'phone' => $cust->phone,
                'active_loans' => $cust->loansGiven->whereIn('status', ['active', 'overdue'])->count(),
                'remaining_amount' => round($rem, 2),
            ];
        })->values();

        $moneyToReturnBreakdown = $activeClientLoans->map(function ($cl) {
            $rem = $cl->remaining_amount > 0
                ? (float) $cl->remaining_amount
                : max(0, (float) $cl->total_amount_payable - (float) $cl->amount_repaid);
            return [
                'client_id' => $cl->client_id,
                'client_name' => $cl->client?->full_name ?: $cl->lender_name,
                'client_type' => 'Normal Interest',
                'code' => $cl->borrowing_code,
                'remaining_amount' => round($rem, 2),
                'due_date' => $cl->next_due_date?->format('Y-m-d'),
            ];
        })->concat($activeFdDeposits->map(function ($dep) {
            $pendingInt = max(0, (float) $dep->total_interest_amount - (float) $dep->interest_paid);
            return [
                'client_id' => $dep->client_id,
                'client_name' => $dep->client?->full_name ?? 'FD Client',
                'client_type' => 'Fixed Deposit',
                'code' => $dep->deposit_code,
                'remaining_amount' => round((float) $dep->remaining_principal + $pendingInt, 2),
                'due_date' => $dep->maturity_date?->format('Y-m-d'),
            ];
        }))->values();

        return response()->json([
            'filter' => $filter,
            'fine_stats' => [
                'total_outstanding_loan' => round($totalOutstandingLoan, 2),
                'total_fine_collected' => round($totalFineCollected, 2),
                'total_overdue_installments' => $totalOverdueInstallments,
                'total_pending_installment_amount' => $totalPendingInstallmentAmount,
                'total_overdue_fine' => $totalOverdueFine,
                'customers_pending_payments' => $customersPendingPayments,
                'today_due_installments_count' => $todayDueInsts->count(),
                'overdue_payments_count' => $overdueInsts->count(),
                'total_overdue_amount' => $totalOverdueAmount,
            ],
            'cards' => [
                'total_market_amount' => round($totalMarketAmount, 2),
                'total_money_to_collect' => round($totalMoneyToCollect, 2),
                'total_money_to_pay' => round($totalMoneyToPay, 2),
                'total_money_available' => round($totalMoneyAvailable, 2),
                'opening_balance' => round($openingBalance, 2),
                'total_customer_collections' => round($totalCustomerCollections, 2),
                'total_client_returns' => round($totalClientReturns, 2),
                'other_expenses' => round($otherExpenses, 2),
            ],
            'profit_loss' => [
                'interest_earned' => round($interestEarned, 2),
                'interest_payable' => round($interestPayable, 2),
                'expenses' => round($otherExpenses, 2),
                'net_profit_loss' => round($netProfitLoss, 2),
            ],
            'today_collections' => $todayCollections,
            'alerts' => [
                'today_due_count' => $todayDueInsts->count(),
                'today_due_customers' => $todayDueInsts,
                'overdue_count' => $overdueInsts->count(),
                'overdue_customers' => $overdueInsts,
                'total_pending_installment_amount' => $totalPendingInstallmentAmount,
                'total_overdue_fine' => $totalOverdueFine,
                'total_overdue_amount' => $totalOverdueAmount,
                'clients_due_today_count' => $clientsDueToday->count(),
                'clients_due_today' => $clientsDueToday,
            ],
            'breakdowns' => [
                'outstanding_loans' => $outstandingBreakdown,
                'fine_repayments' => $fineRepaymentsBreakdown,
                'pending_borrowers' => $pendingBorrowersBreakdown,
                'money_to_return' => $moneyToReturnBreakdown,
            ],
        ]);
    }
}
