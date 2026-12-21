<?php

namespace App\Services;

use App\Models\LoanGiven;
use App\Models\LoanInstallment;
use App\Models\SystemSetting;
use Carbon\Carbon;

class FineCalculationService
{
    /**
     * Retrieve current fine settings from database or loan overrides
     */
    public static function getFineSettings(): array
    {
        $settings = SystemSetting::whereIn('key', [
            'fine_enabled',
            'fine_frequency',
            'fine_amount',
            'fine_grace_period_days',
            'max_fine_limit',
            'fine_type',
            'fine_percentage',
        ])->pluck('value', 'key')->toArray();

        return [
            'fine_enabled' => ($settings['fine_enabled'] ?? '1') === '1' || ($settings['fine_enabled'] ?? 'true') === 'true',
            'fine_frequency' => $settings['fine_frequency'] ?? 'daily', // daily, weekly, monthly, yearly
            'fine_amount' => (float) ($settings['fine_amount'] ?? 10.00),
            'fine_grace_period_days' => (int) ($settings['fine_grace_period_days'] ?? 0),
            'max_fine_limit' => (float) ($settings['max_fine_limit'] ?? 0.00), // 0 means unlimited
            'fine_type' => $settings['fine_type'] ?? 'fixed', // fixed or percentage
            'fine_percentage' => (float) ($settings['fine_percentage'] ?? 1.00),
        ];
    }

    /**
     * Retrieve fine settings specific to a loan (falling back to global settings)
     */
    public static function getFineSettingsForLoan(LoanGiven $loan): array
    {
        $global = self::getFineSettings();

        return [
            'fine_enabled' => $loan->fine_enabled !== null ? (bool) $loan->fine_enabled : $global['fine_enabled'],
            'fine_frequency' => !empty($loan->fine_frequency) ? $loan->fine_frequency : $global['fine_frequency'],
            'fine_amount' => $loan->fine_amount !== null ? (float) $loan->fine_amount : $global['fine_amount'],
            'fine_grace_period_days' => $loan->fine_grace_period_days !== null ? (int) $loan->fine_grace_period_days : $global['fine_grace_period_days'],
            'max_fine_limit' => $loan->max_fine_limit !== null ? (float) $loan->max_fine_limit : $global['max_fine_limit'],
            'fine_type' => !empty($loan->fine_type) ? $loan->fine_type : $global['fine_type'],
            'fine_percentage' => $loan->fine_percentage !== null ? (float) $loan->fine_percentage : $global['fine_percentage'],
        ];
    }

    /**
     * Calculate and update fines for a specific loan
     */
    public static function calculateLoanFines(LoanGiven $loan): void
    {
        if (in_array($loan->status, ['closed', 'rejected', 'cancelled'])) {
            return;
        }

        $settings = self::getFineSettingsForLoan($loan);
        $today = Carbon::today();
        $installments = $loan->installments()->orderBy('installment_number')->get();

        // Loan end date: fine only applies AFTER the full loan duration / completion date has passed
        $rawEndDate = $loan->completion_date ?: ($loan->maturity_date ?: $loan->installments()->max('due_date'));
        $loanEndDate = $rawEndDate ? Carbon::parse($rawEndDate) : null;
        $isLoanDurationEnded = $loanEndDate ? $today->gt($loanEndDate) : false;

        foreach ($installments as $installment) {
            // Remaining unpaid installment principal+interest
            $remainingUnpaid = max(0, round((float) $installment->total_due - (float) $installment->total_paid, 2));
            $remainingFineDue = max(0, round((float) $installment->fine_amount - (float) $installment->fine_paid, 2));

            // If installment is already fully paid, freeze and ensure no further fine is added
            if ($installment->status === 'paid' || ($remainingUnpaid <= 0 && $remainingFineDue <= 0)) {
                if ($installment->status !== 'paid') {
                    $installment->status = 'paid';
                    if (!$installment->paid_date) {
                        $installment->paid_date = $today->toDateString();
                    }
                    $installment->save();
                }
                continue;
            }

            $dueDate = Carbon::parse($installment->due_date);

            if ($dueDate->lt($today)) {
                $overdueDays = $dueDate->diffInDays($today);
                $fine = 0.00;

                // Apply fine ONLY after the loan duration has ended AND remaining unpaid balance > 0
                if ($isLoanDurationEnded && $remainingUnpaid > 0 && $settings['fine_enabled']) {
                    $postDurationDays = $loanEndDate->diffInDays($today);
                    if ($postDurationDays > $settings['fine_grace_period_days']) {
                        $billableDays = $postDurationDays - $settings['fine_grace_period_days'];
                        $units = 1;

                        switch ($settings['fine_frequency']) {
                            case 'daily':
                                $units = $billableDays;
                                break;
                            case 'weekly':
                                $units = max(1, (int) floor($billableDays / 7));
                                break;
                            case 'monthly':
                                $units = max(1, (int) floor($billableDays / 30));
                                break;
                            case 'yearly':
                                $units = max(1, (int) floor($billableDays / 365));
                                break;
                            default:
                                $units = $billableDays;
                                break;
                        }

                        if ($settings['fine_type'] === 'percentage') {
                            // Calculate percentage fine ONLY on the remaining unpaid amount
                            $fine = ($remainingUnpaid * ($settings['fine_percentage'] / 100)) * $units;
                        } else {
                            $fine = $settings['fine_amount'] * $units;
                        }

                        if ($settings['max_fine_limit'] > 0) {
                            $fine = min($fine, $settings['max_fine_limit']);
                        }
                    }
                }

                // Never reduce fine_amount below fine already paid; recalculate remaining fine cleanly
                $installment->fine_amount = max((float) $installment->fine_paid, round($fine, 2));
                $installment->overdue_days = $overdueDays;
                $installment->last_fine_calculated_at = $today->toDateString();

                // Re-check status after fine update
                $remainingFineAfter = max(0, round((float) $installment->fine_amount - (float) $installment->fine_paid, 2));

                if ($remainingUnpaid <= 0 && $remainingFineAfter <= 0) {
                    $installment->status = 'paid';
                    if (!$installment->paid_date) {
                        $installment->paid_date = $today->toDateString();
                    }
                } elseif ((float) $installment->total_paid > 0 || (float) $installment->fine_paid > 0) {
                    $installment->status = 'partial';
                } else {
                    $installment->status = 'overdue';
                }

                $installment->save();
            } else {
                // Not yet overdue
                $installment->overdue_days = 0;
                $installment->fine_amount = max((float) $installment->fine_paid, 0.00);
                if ($installment->status !== 'paid') {
                    $installment->status = $installment->total_paid > 0 ? 'partial' : 'pending';
                }
                $installment->save();
            }
        }

        // Re-sum loan totals
        $totalFine = (float) $loan->installments()->sum('fine_amount');
        $totalFinePaid = (float) $loan->installments()->sum('fine_paid');
        $loan->total_fine = round($totalFine, 2);
        $loan->total_fine_paid = round($totalFinePaid, 2);

        $totalPayable = (float) ($loan->total_payable > 0 ? $loan->total_payable : $loan->total_expected_repayment);
        $loan->remaining_amount = max(0, round(($totalPayable + $totalFine) - ($loan->amount_repaid + $totalFinePaid), 2));

        $unpaidCount = $loan->installments()->where('status', '!=', 'paid')->count();
        $overdueCount = $loan->installments()
            ->where('status', '!=', 'paid')
            ->whereDate('due_date', '<', $today->toDateString())
            ->count();

        if ($unpaidCount === 0 && $loan->remaining_amount <= 0) {
            $loan->status = 'closed';
        } elseif ($overdueCount > 0) {
            $loan->status = 'overdue';
        } else {
            $loan->status = 'active';
        }

        // Update next_due_date to first pending/overdue installment
        $nextPending = $loan->installments()->whereIn('status', ['pending', 'overdue', 'partial'])->orderBy('due_date')->first();
        if ($nextPending) {
            $loan->next_due_date = $nextPending->due_date;
        }

        $loan->save();
    }

    /**
     * Run fine calculation for all active loans
     */
    public static function calculateAllActiveFines(): void
    {
        $loans = LoanGiven::whereIn('status', ['active', 'overdue'])->get();
        foreach ($loans as $loan) {
            self::calculateLoanFines($loan);
        }
    }
}
