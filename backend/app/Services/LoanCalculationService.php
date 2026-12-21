<?php

namespace App\Services;

use Carbon\Carbon;

class LoanCalculationService
{
    /**
     * Calculate loan details and return expected totals and installment breakdown.
     *
     * @param float $principal
     * @param float $annualRate Rate percentage (e.g. 18 for 18%/yr or 2 for 2%/mo)
     * @param string $frequency 'monthly', 'yearly', 'custom'
     * @param string $method 'flat', 'reducing_balance', 'simple', 'compound'
     * @param int $installments Count of installments
     * @param string $repaymentFrequency 'daily', 'weekly', 'monthly', 'quarterly', 'lump_sum'
     * @param string $startDate 'Y-m-d'
     * @return array
     */
    public static function calculateSchedule(
        float $principal,
        float $rate,
        string $rateFrequency,
        string $method,
        int $installments,
        string $repaymentFrequency,
        string $startDate
    ): array {
        $installments = max(1, $installments);
        $start = Carbon::parse($startDate);

        // Normalize rate to annual rate
        $annualRate = match ($rateFrequency) {
            'monthly' => $rate * 12,
            'custom' => $rate,
            default => $rate, // 'yearly'
        };

        // Determine number of periods per year based on repayment frequency
        $periodsPerYear = match ($repaymentFrequency) {
            'daily' => 365,
            'weekly' => 52,
            'quarterly' => 4,
            'lump_sum' => 1,
            default => 12, // monthly
        };

        $periodRate = ($annualRate / 100) / $periodsPerYear;
        $schedule = [];
        $totalExpectedInterest = 0;
        $totalExpectedRepayment = 0;

        if ($method === 'reducing_balance' && $periodRate > 0 && $installments > 1 && $repaymentFrequency !== 'lump_sum') {
            // Standard Reducing Balance (Amortization formula)
            // EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
            $factor = pow(1 + $periodRate, $installments);
            $installmentAmount = round($principal * ($periodRate * $factor) / ($factor - 1), 2);

            $remainingPrincipal = $principal;

            for ($i = 1; $i <= $installments; $i++) {
                $dueDate = self::calculateNextDueDate($start, $repaymentFrequency, $i);
                $interestDue = round($remainingPrincipal * $periodRate, 2);

                if ($i === $installments) {
                    $principalDue = $remainingPrincipal;
                    $installmentTotal = $principalDue + $interestDue;
                } else {
                    $principalDue = round($installmentAmount - $interestDue, 2);
                    $installmentTotal = $installmentAmount;
                }

                $remainingPrincipal = max(0, round($remainingPrincipal - $principalDue, 2));
                $totalExpectedInterest += $interestDue;
                $totalExpectedRepayment += $installmentTotal;

                $schedule[] = [
                    'installment_number' => $i,
                    'due_date' => $dueDate->toDateString(),
                    'principal_due' => $principalDue,
                    'interest_due' => $interestDue,
                    'total_due' => $installmentTotal,
                ];
            }
        } elseif ($method === 'compound') {
            // Compound Interest over duration
            $years = $installments / $periodsPerYear;
            $compoundedTotal = $principal * pow(1 + ($annualRate / 100) / $periodsPerYear, $installments);
            $totalExpectedInterest = round($compoundedTotal - $principal, 2);
            $totalExpectedRepayment = round($compoundedTotal, 2);
            $installmentAmount = round($totalExpectedRepayment / $installments, 2);
            $principalPerPeriod = round($principal / $installments, 2);
            $interestPerPeriod = round($totalExpectedInterest / $installments, 2);

            for ($i = 1; $i <= $installments; $i++) {
                $dueDate = self::calculateNextDueDate($start, $repaymentFrequency, $i);
                $pDue = ($i === $installments) ? round($principal - ($principalPerPeriod * ($installments - 1)), 2) : $principalPerPeriod;
                $iDue = ($i === $installments) ? round($totalExpectedInterest - ($interestPerPeriod * ($installments - 1)), 2) : $interestPerPeriod;

                $schedule[] = [
                    'installment_number' => $i,
                    'due_date' => $dueDate->toDateString(),
                    'principal_due' => $pDue,
                    'interest_due' => $iDue,
                    'total_due' => round($pDue + $iDue, 2),
                ];
            }
        } else {
            // Flat or Simple Interest
            // Total Interest = Principal * (Rate / 100) * (Total Months / 12) or periods
            $periodMonths = match ($repaymentFrequency) {
                'daily' => $installments / 30,
                'weekly' => $installments / 4.33,
                'quarterly' => $installments * 3,
                'lump_sum' => 12,
                default => $installments, // monthly
            };

            if ($rateFrequency === 'monthly') {
                $totalExpectedInterest = round($principal * ($rate / 100) * $periodMonths, 2);
            } else {
                $totalExpectedInterest = round($principal * ($rate / 100) * ($periodMonths / 12), 2);
            }

            $totalExpectedRepayment = round($principal + $totalExpectedInterest, 2);
            $installmentAmount = round($totalExpectedRepayment / $installments, 2);

            $principalPerPeriod = round($principal / $installments, 2);
            $interestPerPeriod = round($totalExpectedInterest / $installments, 2);

            for ($i = 1; $i <= $installments; $i++) {
                $dueDate = self::calculateNextDueDate($start, $repaymentFrequency, $i);
                $pDue = ($i === $installments) ? round($principal - ($principalPerPeriod * ($installments - 1)), 2) : $principalPerPeriod;
                $iDue = ($i === $installments) ? round($totalExpectedInterest - ($interestPerPeriod * ($installments - 1)), 2) : $interestPerPeriod;

                $schedule[] = [
                    'installment_number' => $i,
                    'due_date' => $dueDate->toDateString(),
                    'principal_due' => $pDue,
                    'interest_due' => $iDue,
                    'total_due' => round($pDue + $iDue, 2),
                ];
            }
        }

        $maturityDate = count($schedule) > 0 ? $schedule[count($schedule) - 1]['due_date'] : $startDate;

        return [
            'installment_amount' => $schedule[0]['total_due'] ?? 0,
            'total_expected_interest' => round($totalExpectedInterest, 2),
            'total_expected_repayment' => round($totalExpectedRepayment, 2),
            'maturity_date' => $maturityDate,
            'schedule' => $schedule,
        ];
    }

    private static function calculateNextDueDate(Carbon $start, string $frequency, int $step): Carbon
    {
        $d = $start->copy();
        return match ($frequency) {
            'daily' => $d->addDays($step),
            'weekly' => $d->addWeeks($step),
            'quarterly' => $d->addMonths($step * 3),
            'lump_sum' => $d->addMonths($step * 12),
            default => $d->addMonths($step),
        };
    }
}
