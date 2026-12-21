<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BackupRecord;
use App\Models\Client;
use App\Models\ClientDeposit;
use App\Models\Customer;
use App\Models\Expense;
use App\Models\LoanGiven;
use App\Models\LoanRepayment;
use App\Models\LoanTaken;
use App\Models\LoanTakenRepayment;
use App\Models\SystemSetting;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportBackupController extends Controller
{
    /**
     * Export data as CSV, XLSX, or JSON
     */
    public function export(Request $request)
    {
        $type = $request->query('type', 'customers'); // customers, loans, customer_payments, clients, client_payments, transactions, dashboard_summary, full_backup
        $format = $request->query('format', 'csv'); // csv, xlsx, json
        $timestamp = Carbon::now()->format('Y-m-d_His');

        switch ($type) {
            case 'customers':
                $data = Customer::with(['loansGiven'])->get()->map(function ($c) {
                    return [
                        'Code' => $c->customer_code,
                        'Name' => $c->full_name,
                        'Phone' => $c->phone,
                        'Address' => $c->address,
                        'Total Loans' => $c->loansGiven->count(),
                        'Total Loan Amount' => $c->total_loan_amount,
                        'Total Payable' => $c->total_payable,
                        'Amount Paid' => $c->total_paid,
                        'Remaining Balance' => $c->remaining_amount,
                        'Status' => $c->calculated_status,
                        'Registered Date' => $c->created_at?->format('Y-m-d'),
                    ];
                })->toArray();
                $filename = "customers_{$timestamp}";
                break;

            case 'loans':
                $data = LoanGiven::with('customer')->get()->map(function ($l) {
                    return [
                        'Loan ID' => $l->loan_agreement_number ?: $l->loan_code,
                        'Customer Name' => $l->customer?->full_name,
                        'Customer Phone' => $l->customer?->phone,
                        'Principal Amount' => $l->principal_amount,
                        'Interest Rate (%)' => $l->interest_rate,
                        'Interest Type' => $l->interest_type ?: $l->interest_frequency,
                        'Duration' => ($l->duration_value ?: 1) . ' ' . ($l->duration_unit ?: 'months'),
                        'Payment Type' => $l->payment_type ?: $l->repayment_frequency,
                        'Total Interest' => $l->total_interest > 0 ? $l->total_interest : $l->total_expected_interest,
                        'Total Payable' => $l->total_payable > 0 ? $l->total_payable : $l->total_expected_repayment,
                        'Amount Paid' => $l->amount_repaid,
                        'Remaining Balance' => $l->remaining_amount,
                        'Installment Amount' => $l->installment_amount,
                        'Next Installment Date' => $l->next_due_date?->format('Y-m-d'),
                        'Status' => $l->status,
                        'Start Date' => $l->start_date?->format('Y-m-d'),
                    ];
                })->toArray();
                $filename = "customer_loans_{$timestamp}";
                break;

            case 'customer_payments':
                $data = LoanRepayment::with(['customer', 'loanGiven'])->get()->map(function ($r) {
                    return [
                        'Receipt No' => $r->receipt_number,
                        'Payment Date' => $r->payment_date?->format('Y-m-d'),
                        'Customer Name' => $r->customer?->full_name,
                        'Customer Phone' => $r->customer?->phone,
                        'Loan ID' => $r->loanGiven?->loan_agreement_number ?: $r->loanGiven?->loan_code,
                        'Installment No' => $r->installment_number,
                        'Amount Paid' => $r->total_amount,
                        'Payment Mode' => $r->payment_method,
                        'Remaining Balance' => $r->remaining_balance,
                        'Remarks' => $r->remarks ?: $r->notes,
                    ];
                })->toArray();
                $filename = "customer_payments_{$timestamp}";
                break;

            case 'clients':
                $data = Client::with('loansTaken')->get()->map(function ($c) {
                    return [
                        'Code' => $c->client_code,
                        'Name' => $c->full_name,
                        'Phone' => $c->phone,
                        'Address' => $c->address,
                        'Total Borrowings' => $c->loansTaken->count(),
                        'Amount Received' => $c->total_received,
                        'Total Return Amount' => $c->total_return_amount,
                        'Amount Returned' => $c->amount_already_returned,
                        'Remaining Balance' => $c->remaining_amount,
                        'Next Due Date' => $c->next_due_date,
                        'Status' => $c->calculated_status,
                    ];
                })->toArray();
                $filename = "clients_{$timestamp}";
                break;

            case 'client_payments':
                $data = LoanTakenRepayment::with(['client', 'loanTaken'])->get()->map(function ($r) {
                    return [
                        'Payment Date' => $r->payment_date?->format('Y-m-d'),
                        'Client Name' => $r->client?->full_name ?: $r->loanTaken?->lender_name,
                        'Client Phone' => $r->client?->phone,
                        'Borrowing ID' => $r->loanTaken?->borrowing_code,
                        'Installment No' => $r->installment_number,
                        'Amount Returned' => $r->total_paid,
                        'Payment Mode' => $r->payment_method,
                        'Remaining Balance' => $r->remaining_balance,
                        'Remarks' => $r->remarks ?: $r->notes,
                    ];
                })->toArray();
                $filename = "client_return_payments_{$timestamp}";
                break;

            case 'transactions':
                $data = Transaction::orderBy('id', 'desc')->get()->map(function ($t) {
                    return [
                        'Transaction No' => $t->transaction_number,
                        'Date' => $t->transaction_date?->format('Y-m-d'),
                        'Type' => $t->transaction_type,
                        'Flow' => $t->type_flow,
                        'Amount' => $t->amount,
                        'Payment Mode' => $t->payment_method,
                        'Reference' => $t->reference_number,
                        'Notes' => $t->notes,
                    ];
                })->toArray();
                $filename = "transactions_{$timestamp}";
                break;

            case 'dashboard_summary':
                $marketAmount = LoanGiven::whereIn('status', ['active', 'overdue'])->sum('remaining_amount');
                $toCollect = $marketAmount;
                $toPay = LoanTaken::whereIn('status', ['active', 'overdue'])->sum('remaining_amount');
                $opening = (float) (SystemSetting::where('key', 'opening_balance')->value('value') ?? 0);
                $custCol = LoanRepayment::where('status', 'completed')->sum('total_amount');
                $clientRet = LoanTakenRepayment::sum('total_paid');
                $expenses = Expense::where('status', 'paid')->sum('amount');
                $available = $opening + $custCol - $clientRet - $expenses;
                $interestEarned = LoanRepayment::where('status', 'completed')->sum('interest_amount');
                $interestPayable = LoanTakenRepayment::sum('interest_paid');
                $netProfit = $interestEarned - $interestPayable - $expenses;

                $data = [
                    ['Metric' => 'Total Market Amount', 'Value' => $marketAmount],
                    ['Metric' => 'Total Money to Collect', 'Value' => $toCollect],
                    ['Metric' => 'Total Money to Pay', 'Value' => $toPay],
                    ['Metric' => 'Opening Balance', 'Value' => $opening],
                    ['Metric' => 'Total Customer Collections', 'Value' => $custCol],
                    ['Metric' => 'Total Client Returns', 'Value' => $clientRet],
                    ['Metric' => 'Other Recorded Expenses', 'Value' => $expenses],
                    ['Metric' => 'Total Money Available', 'Value' => $available],
                    ['Metric' => 'Interest Earned from Customers', 'Value' => $interestEarned],
                    ['Metric' => 'Interest Payable to Clients', 'Value' => $interestPayable],
                    ['Metric' => 'Net Profit / Loss', 'Value' => $netProfit],
                ];
                $filename = "dashboard_summary_{$timestamp}";
                break;

            default:
                return response()->json(['message' => 'Invalid export type'], 400);
        }

        BackupRecord::create([
            'filename' => "{$filename}.{$format}",
            'type' => 'export',
            'records_count' => count($data),
            'status' => 'completed',
            'notes' => "Exported {$type} as {$format}",
        ]);

        if ($format === 'json') {
            return response()->streamDownload(function () use ($data) {
                echo json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
            }, "{$filename}.json", [
                'Content-Type' => 'application/json',
            ]);
        }

        // CSV or Excel-compatible CSV (.xlsx/.csv)
        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}." . ($format === 'xlsx' ? 'xlsx' : 'csv') . "\"",
        ];

        return response()->stream(function () use ($data) {
            $handle = fopen('php://output', 'w');
            // Write UTF-8 BOM so Excel opens Hindi/special characters cleanly
            fprintf($handle, chr(0xEF) . chr(0xBB) . chr(0xBF));

            if (!empty($data)) {
                fputcsv($handle, array_keys($data[0]));
                foreach ($data as $row) {
                    fputcsv($handle, array_values($row));
                }
            }
            fclose($handle);
        }, 200, $headers);
    }

    /**
     * Download a demo template file (CSV or XLSX) populated with actual database records
     */
    public function downloadImportTemplate(Request $request)
    {
        $type = $request->query('type', 'customers');
        $format = $request->query('format', 'csv'); // csv | xlsx
        $ext = $format === 'xlsx' ? 'xlsx' : 'csv';

        $rows = [];
        if ($type === 'clients') {
            $headers = [
                'name', 'phone', 'client_type', 'address', 'amount_received',
                'interest_rate', 'interest_calculation_type', 'duration_value', 'duration_unit', 'start_date',
            ];
            $clients = Client::with(['deposits', 'loansTaken'])->orderByDesc('id')->get();
            foreach ($clients as $c) {
                if ($c->client_type === 'fixed_deposit') {
                    $dep = $c->deposits->first();
                    $rows[] = [
                        $c->full_name,
                        $c->phone,
                        $c->client_type,
                        $c->address ?? '',
                        $dep?->deposit_amount ?? 0,
                        $dep?->interest_rate ?? 0,
                        $dep?->interest_calculation_type ?? 'yearly',
                        $dep?->duration_value ?? 12,
                        $dep?->duration_unit ?? 'months',
                        $dep?->deposit_start_date?->format('Y-m-d') ?? $c->registration_date?->format('Y-m-d') ?? '',
                    ];
                } else {
                    $loan = $c->loansTaken->first();
                    $rows[] = [
                        $c->full_name,
                        $c->phone,
                        $c->client_type ?? 'normal_interest',
                        $c->address ?? '',
                        $loan?->amount_received ?: ($loan?->principal_amount ?? 0),
                        $loan?->interest_rate ?? 0,
                        $loan?->interest_type ?? 'monthly',
                        $loan?->return_duration_value ?? 1,
                        $loan?->return_duration_unit ?? 'months',
                        $loan?->borrowing_date?->format('Y-m-d') ?? $c->registration_date?->format('Y-m-d') ?? '',
                    ];
                }
            }
        } else {
            $headers = [
                'name', 'phone', 'address', 'loan_amount', 'interest_rate',
                'interest_type', 'duration_value', 'duration_unit', 'payment_type', 'start_date',
            ];
            $customers = Customer::with('loansGiven')->orderByDesc('id')->get();
            foreach ($customers as $cust) {
                if ($cust->loansGiven->count() > 0) {
                    foreach ($cust->loansGiven as $loan) {
                        $rows[] = [
                            $cust->full_name,
                            $cust->phone,
                            $cust->address ?? '',
                            $loan->principal_amount,
                            $loan->interest_rate,
                            $loan->interest_type ?: ($loan->interest_frequency ?: 'monthly'),
                            $loan->duration_value ?: 1,
                            $loan->duration_unit ?: 'months',
                            $loan->payment_type ?: ($loan->repayment_frequency ?: 'monthly'),
                            $loan->start_date?->format('Y-m-d') ?? '',
                        ];
                    }
                } else {
                    $rows[] = [
                        $cust->full_name,
                        $cust->phone,
                        $cust->address ?? '',
                        0, 0, 'monthly', 1, 'months', 'monthly',
                        $cust->registration_date?->format('Y-m-d') ?? '',
                    ];
                }
            }
        }

        $filename = "demo_{$type}_template.{$ext}";

        return response()->stream(function () use ($headers, $rows) {
            $handle = fopen('php://output', 'w');
            fprintf($handle, chr(0xEF) . chr(0xBB) . chr(0xBF));
            fputcsv($handle, $headers);
            foreach ($rows as $row) {
                fputcsv($handle, $row);
            }
            fclose($handle);
        }, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ]);
    }

    /**
     * Preview import data with column mapping, duplicate detection and validation
     */
    public function importPreview(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file',
            'type' => 'required|in:customers,customer_loans,customer_payments,clients,client_payments',
            'column_mapping' => 'nullable|string',
        ]);

        $file = $request->file('file');
        $extension = strtolower($file->getClientOriginalExtension());
        $type = $request->input('type');

        $rows = [];
        $detectedHeaders = [];

        if ($extension === 'json') {
            $content = file_get_contents($file->getRealPath());
            $json = json_decode($content, true);
            $rows = is_array($json) ? $json : [];
            if (!empty($rows) && is_array($rows[0])) {
                $detectedHeaders = array_keys($rows[0]);
            }
        } else {
            // Parse CSV / text
            $handle = fopen($file->getRealPath(), 'r');
            // Skip UTF-8 BOM if present
            $bom = fread($handle, 3);
            if ($bom !== "\xEF\xBB\xBF") {
                rewind($handle);
            }
            $header = fgetcsv($handle);
            if ($header) {
                // Normalize header keys
                $cleanHeaders = array_map(function ($h) {
                    return strtolower(trim(preg_replace('/[^a-zA-Z0-9_]/', '_', $h), '_'));
                }, $header);
                $detectedHeaders = $cleanHeaders;

                while (($data = fgetcsv($handle)) !== false) {
                    if (count($data) === count($cleanHeaders)) {
                        $rows[] = array_combine($cleanHeaders, $data);
                    }
                }
            }
            fclose($handle);
        }

        if (empty($rows)) {
            return response()->json(['message' => 'No readable data rows found in uploaded file.'], 422);
        }

        $targetFields = $type === 'clients'
            ? [
                ['key' => 'name', 'label' => 'Client Name', 'required' => true],
                ['key' => 'phone', 'label' => 'Phone Number', 'required' => true],
                ['key' => 'client_type', 'label' => 'Client Type (fixed_deposit / normal_interest)', 'required' => false],
                ['key' => 'address', 'label' => 'Address', 'required' => false],
                ['key' => 'amount_received', 'label' => 'Deposit / Amount Received', 'required' => false],
                ['key' => 'interest_rate', 'label' => 'Interest Rate (%)', 'required' => false],
                ['key' => 'duration_value', 'label' => 'Duration Value', 'required' => false],
                ['key' => 'duration_unit', 'label' => 'Duration Unit (days/months/years)', 'required' => false],
                ['key' => 'start_date', 'label' => 'Start Date (YYYY-MM-DD)', 'required' => false],
            ]
            : [
                ['key' => 'name', 'label' => 'Customer Name', 'required' => true],
                ['key' => 'phone', 'label' => 'Phone Number', 'required' => true],
                ['key' => 'address', 'label' => 'Address', 'required' => false],
                ['key' => 'loan_amount', 'label' => 'Loan Amount', 'required' => false],
                ['key' => 'interest_rate', 'label' => 'Interest Rate (%)', 'required' => false],
                ['key' => 'interest_type', 'label' => 'Interest Type (monthly/daily/yearly)', 'required' => false],
                ['key' => 'duration_value', 'label' => 'Duration Value', 'required' => false],
                ['key' => 'duration_unit', 'label' => 'Duration Unit (days/months/years)', 'required' => false],
                ['key' => 'payment_type', 'label' => 'Payment Frequency (daily/weekly/monthly)', 'required' => false],
                ['key' => 'start_date', 'label' => 'Start Date (YYYY-MM-DD)', 'required' => false],
            ];

        $aliases = [
            'name' => ['name', 'full_name', 'customer_name', 'client_name'],
            'phone' => ['phone', 'phone_number', 'mobile', 'contact'],
            'address' => ['address', 'location', 'city'],
            'loan_amount' => ['loan_amount', 'principal_amount', 'amount'],
            'amount_received' => ['amount_received', 'deposit_amount', 'principal_amount', 'amount'],
            'client_type' => ['client_type', 'type'],
            'interest_rate' => ['interest_rate', 'rate'],
            'interest_type' => ['interest_type', 'interest_calculation_type'],
            'duration_value' => ['duration_value', 'duration'],
            'duration_unit' => ['duration_unit', 'unit'],
            'payment_type' => ['payment_type', 'repayment_frequency', 'frequency'],
            'start_date' => ['start_date', 'date'],
        ];

        $suggestedMapping = [];
        foreach ($targetFields as $tf) {
            $k = $tf['key'];
            $candidates = $aliases[$k] ?? [$k];
            foreach ($candidates as $cand) {
                if (in_array($cand, $detectedHeaders, true)) {
                    $suggestedMapping[$k] = $cand;
                    break;
                }
            }
        }

        $userMapping = $request->filled('column_mapping')
            ? (json_decode($request->input('column_mapping'), true) ?: [])
            : [];
        $activeMapping = !empty($userMapping) ? $userMapping : $suggestedMapping;

        if (!empty($activeMapping)) {
            $rows = array_map(function ($rawRow) use ($activeMapping) {
                $mapped = $rawRow;
                foreach ($activeMapping as $targetKey => $sourceHeader) {
                    if ($sourceHeader && array_key_exists($sourceHeader, $rawRow)) {
                        $mapped[$targetKey] = $rawRow[$sourceHeader];
                    }
                }
                return $mapped;
            }, $rows);
        }

        // Validate rows and detect duplicates
        $validatedRows = [];
        $seenPhones = [];
        $existingPhones = [];

        if (in_array($type, ['customers', 'customer_loans'])) {
            $existingPhones = Customer::pluck('phone')->filter()->toArray();
        } elseif (in_array($type, ['clients', 'client_payments'])) {
            $existingPhones = Client::pluck('phone')->filter()->toArray();
        }

        $totalValid = 0;
        $totalWarnings = 0;
        $totalErrors = 0;

        foreach ($rows as $index => $row) {
            $errors = [];
            $warnings = [];

            // Extract common fields flexibly
            $name = $row['name'] ?? $row['customer_name'] ?? $row['client_name'] ?? $row['full_name'] ?? '';
            $phone = $row['phone'] ?? $row['phone_number'] ?? $row['mobile'] ?? '';
            $amount = $row['loan_amount'] ?? $row['principal_amount'] ?? $row['amount'] ?? $row['amount_received'] ?? 0;

            if (empty($name)) {
                $errors[] = 'Name is required.';
            }

            if (empty($phone)) {
                $errors[] = 'Phone number is required.';
            } else {
                $cleanPhone = preg_replace('/[^0-9]/', '', $phone);
                if (strlen($cleanPhone) < 10) {
                    $warnings[] = 'Phone number may be incomplete (less than 10 digits).';
                }

                if (in_array($phone, $seenPhones)) {
                    $warnings[] = 'Duplicate phone number found in uploaded file.';
                } else {
                    $seenPhones[] = $phone;
                }

                if (in_array($phone, $existingPhones)) {
                    if ($type === 'customers') {
                        $warnings[] = 'Customer with this phone already exists in system. Will update/link.';
                    } elseif ($type === 'clients') {
                        $warnings[] = 'Client with this phone already exists in system. Will update/link.';
                    }
                }
            }

            $status = count($errors) > 0 ? 'error' : (count($warnings) > 0 ? 'warning' : 'valid');
            if ($status === 'valid') $totalValid++;
            elseif ($status === 'warning') $totalWarnings++;
            else $totalErrors++;

            $validatedRows[] = [
                'row_index' => $index + 1,
                'data' => $row,
                'status' => $status,
                'errors' => $errors,
                'warnings' => $warnings,
            ];
        }

        return response()->json([
            'total_rows' => count($rows),
            'valid_count' => $totalValid,
            'warning_count' => $totalWarnings,
            'error_count' => $totalErrors,
            'detected_headers' => $detectedHeaders,
            'target_fields' => $targetFields,
            'suggested_mapping' => $activeMapping,
            'preview' => array_slice($validatedRows, 0, 50),
            'all_rows' => $validatedRows,
        ]);
    }

    /**
     * Confirm and execute import
     */
    public function importConfirm(Request $request): JsonResponse
    {
        $request->validate([
            'type' => 'required|in:customers,customer_loans,customer_payments,clients,client_payments',
            'rows' => 'required|array',
        ]);

        $type = $request->input('type');
        $rows = $request->input('rows');
        $importedCount = 0;

        DB::beginTransaction();
        try {
            foreach ($rows as $item) {
                $row = $item['data'] ?? $item;
                $name = $row['name'] ?? $row['customer_name'] ?? $row['client_name'] ?? $row['full_name'] ?? null;
                $phone = $row['phone'] ?? $row['phone_number'] ?? $row['mobile'] ?? null;
                $address = $row['address'] ?? null;

                if (!$name || !$phone) continue;

                if ($type === 'customers' || $type === 'customer_loans') {
                    $customer = Customer::firstOrCreate(
                        ['phone' => $phone],
                        [
                            'customer_code' => 'CUST-' . str_pad((Customer::max('id') ?? 0) + 1, 4, '0', STR_PAD_LEFT),
                            'full_name' => $name,
                            'address' => $address,
                            'status' => 'active',
                            'registration_date' => now()->toDateString(),
                        ]
                    );

                    // If loan details provided, create loan
                    $loanAmount = (float) ($row['loan_amount'] ?? $row['principal_amount'] ?? 0);
                    if ($loanAmount > 0) {
                        $rate = (float) ($row['interest_rate'] ?? 2);
                        $interestType = $row['interest_type'] ?? 'monthly';
                        $duration = (int) ($row['duration'] ?? $row['duration_value'] ?? 1);
                        $durationUnit = $row['duration_unit'] ?? 'months';
                        $paymentType = $row['payment_type'] ?? 'monthly';

                        // Calculate total interest
                        $months = $durationUnit === 'months' ? $duration : ($duration / 30);
                        $interest = $interestType === 'monthly'
                            ? ($loanAmount * ($rate / 100) * $months)
                            : ($loanAmount * ($rate / 100));

                        $totalPayable = $loanAmount + $interest;
                        $installment = $duration > 0 ? ($totalPayable / $duration) : $totalPayable;

                        $latestLoanId = LoanGiven::max('id') ?? 0;
                        LoanGiven::create([
                            'loan_code' => 'LN-' . str_pad($latestLoanId + 1, 4, '0', STR_PAD_LEFT),
                            'loan_agreement_number' => 'AGR-' . date('Ym') . '-' . str_pad($latestLoanId + 1, 4, '0', STR_PAD_LEFT),
                            'customer_id' => $customer->id,
                            'principal_amount' => $loanAmount,
                            'interest_rate' => $rate,
                            'interest_type' => $interestType,
                            'duration_value' => $duration,
                            'duration_unit' => $durationUnit,
                            'payment_type' => $paymentType,
                            'start_date' => $row['start_date'] ?? now()->toDateString(),
                            'total_interest' => round($interest, 2),
                            'total_payable' => round($totalPayable, 2),
                            'installment_amount' => round($installment, 2),
                            'remaining_amount' => round($totalPayable, 2),
                            'total_expected_interest' => round($interest, 2),
                            'total_expected_repayment' => round($totalPayable, 2),
                            'amount_disbursed' => $loanAmount,
                            'amount_repaid' => 0,
                            'principal_outstanding' => $loanAmount,
                            'interest_outstanding' => round($interest, 2),
                            'next_due_date' => now()->addMonth()->toDateString(),
                            'account_id' => 1,
                            'status' => 'active',
                        ]);
                    }
                    $importedCount++;
                } elseif ($type === 'clients') {
                    $client = Client::firstOrCreate(
                        ['phone' => $phone],
                        [
                            'client_code' => 'CLNT-' . str_pad((Client::max('id') ?? 0) + 1, 4, '0', STR_PAD_LEFT),
                            'full_name' => $name,
                            'address' => $address,
                            'status' => 'active',
                            'registration_date' => now()->toDateString(),
                        ]
                    );

                    $amountReceived = (float) ($row['amount_received'] ?? $row['principal_amount'] ?? 0);
                    if ($amountReceived > 0) {
                        $rate = (float) ($row['interest_rate'] ?? 2);
                        $interest = ($amountReceived * ($rate / 100));
                        $totalReturn = $amountReceived + $interest;

                        $latestTakenId = LoanTaken::max('id') ?? 0;
                        LoanTaken::create([
                            'borrowing_code' => 'BRW-' . str_pad($latestTakenId + 1, 4, '0', STR_PAD_LEFT),
                            'client_id' => $client->id,
                            'lender_name' => $client->full_name,
                            'principal_amount' => $amountReceived,
                            'amount_received' => $amountReceived,
                            'interest_rate' => $rate,
                            'interest_type' => $row['interest_type'] ?? 'monthly',
                            'borrowing_date' => $row['start_date'] ?? now()->toDateString(),
                            'total_interest' => round($interest, 2),
                            'total_return_amount' => round($totalReturn, 2),
                            'amount_returned' => 0,
                            'remaining_amount' => round($totalReturn, 2),
                            'installment_amount' => round($totalReturn, 2),
                            'total_interest_payable' => round($interest, 2),
                            'total_amount_payable' => round($totalReturn, 2),
                            'outstanding_principal' => $amountReceived,
                            'outstanding_interest' => round($interest, 2),
                            'next_due_date' => now()->addMonth()->toDateString(),
                            'account_id' => 1,
                            'status' => 'active',
                        ]);
                    }
                    $importedCount++;
                }
            }

            BackupRecord::create([
                'filename' => "import_{$type}_" . date('Ymd_His'),
                'type' => 'import',
                'records_count' => $importedCount,
                'status' => 'completed',
                'notes' => "Imported {$importedCount} records for {$type}",
            ]);

            DB::commit();
            return response()->json([
                'message' => "Successfully imported {$importedCount} records.",
                'imported_count' => $importedCount,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'message' => 'Import failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Download complete system backup JSON
     */
    public function downloadFullBackup(Request $request)
    {
        $format = $request->query('format', 'json'); // json | xlsx

        $backup = [
            'system_name' => 'MM Finance Private Limited',
            'version' => '2.0',
            'created_at' => Carbon::now()->toIso8601String(),
            'tables' => [
                'system_settings' => SystemSetting::all(),
                'customers' => Customer::all(),
                'loans_given' => LoanGiven::all(),
                'loan_repayments' => LoanRepayment::all(),
                'clients' => Client::all(),
                'client_deposits' => ClientDeposit::all(),
                'loans_taken' => LoanTaken::all(),
                'loan_taken_repayments' => LoanTakenRepayment::all(),
                'expenses' => Expense::all(),
                'transactions' => Transaction::all(),
            ],
        ];

        $totalRecords = 0;
        foreach ($backup['tables'] as $tbl => $rows) {
            $totalRecords += count($rows);
        }

        $ext = $format === 'xlsx' ? 'xlsx' : 'json';
        $filename = 'full_backup_' . Carbon::now()->format('Y-m-d_His') . '.' . $ext;
        BackupRecord::create([
            'filename' => $filename,
            'type' => 'backup',
            'records_count' => $totalRecords,
            'status' => 'completed',
            'notes' => "Full system backup ({$ext}) with {$totalRecords} total records across 10 tables.",
        ]);

        if ($format === 'xlsx') {
            $headers = [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            ];

            return response()->stream(function () use ($backup) {
                $handle = fopen('php://output', 'w');
                fprintf($handle, chr(0xEF) . chr(0xBB) . chr(0xBF));

                fputcsv($handle, ['System', $backup['system_name'], 'Exported At', $backup['created_at']]);
                fputcsv($handle, []);

                foreach ($backup['tables'] as $tableName => $rows) {
                    $arrayRows = $rows->toArray();
                    fputcsv($handle, ['=== ' . strtoupper($tableName) . ' (' . count($arrayRows) . ' records) ===']);
                    if (!empty($arrayRows)) {
                        fputcsv($handle, array_keys($arrayRows[0]));
                        foreach ($arrayRows as $row) {
                            fputcsv($handle, array_map(fn ($v) => is_array($v) ? json_encode($v) : $v, array_values($row)));
                        }
                    } else {
                        fputcsv($handle, ['No records']);
                    }
                    fputcsv($handle, []);
                }

                fclose($handle);
            }, 200, $headers);
        }

        return response()->streamDownload(function () use ($backup) {
            echo json_encode($backup, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        }, $filename, [
            'Content-Type' => 'application/json',
        ]);
    }

    /**
     * Restore full backup from uploaded JSON file
     */
    public function restoreFullBackup(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file',
            'replace_existing' => 'nullable|boolean',
        ]);

        $file = $request->file('file');
        $content = file_get_contents($file->getRealPath());
        $backup = json_decode($content, true);

        if (!$backup || !isset($backup['tables'])) {
            return response()->json([
                'message' => 'Invalid backup file structure. File must contain JSON backup with "tables".',
            ], 422);
        }

        $replaceExisting = $request->boolean('replace_existing', false);

        DB::beginTransaction();
        try {
            // Disable foreign key checks for clean restore
            DB::statement('SET FOREIGN_KEY_CHECKS = 0');

            if ($replaceExisting) {
                Transaction::truncate();
                LoanRepayment::truncate();
                LoanTakenRepayment::truncate();
                LoanGiven::truncate();
                LoanTaken::truncate();
                Customer::truncate();
                Client::truncate();
                Expense::truncate();
            }

            $tables = $backup['tables'];
            $restoredCount = 0;

            if (!empty($tables['system_settings'])) {
                foreach ($tables['system_settings'] as $row) {
                    SystemSetting::updateOrCreate(['key' => $row['key']], $row);
                }
            }

            if (!empty($tables['customers'])) {
                foreach ($tables['customers'] as $row) {
                    Customer::updateOrCreate(['phone' => $row['phone']], $row);
                    $restoredCount++;
                }
            }

            if (!empty($tables['clients'])) {
                foreach ($tables['clients'] as $row) {
                    Client::updateOrCreate(['phone' => $row['phone']], $row);
                    $restoredCount++;
                }
            }

            if (!empty($tables['loans_given'])) {
                foreach ($tables['loans_given'] as $row) {
                    LoanGiven::updateOrCreate(['id' => $row['id']], $row);
                    $restoredCount++;
                }
            }

            if (!empty($tables['loan_repayments'])) {
                foreach ($tables['loan_repayments'] as $row) {
                    LoanRepayment::updateOrCreate(['id' => $row['id']], $row);
                    $restoredCount++;
                }
            }

            if (!empty($tables['loans_taken'])) {
                foreach ($tables['loans_taken'] as $row) {
                    LoanTaken::updateOrCreate(['id' => $row['id']], $row);
                    $restoredCount++;
                }
            }

            if (!empty($tables['loan_taken_repayments'])) {
                foreach ($tables['loan_taken_repayments'] as $row) {
                    LoanTakenRepayment::updateOrCreate(['id' => $row['id']], $row);
                    $restoredCount++;
                }
            }

            if (!empty($tables['expenses'])) {
                foreach ($tables['expenses'] as $row) {
                    Expense::updateOrCreate(['id' => $row['id']], $row);
                    $restoredCount++;
                }
            }

            if (!empty($tables['transactions'])) {
                foreach ($tables['transactions'] as $row) {
                    Transaction::updateOrCreate(['id' => $row['id']], $row);
                    $restoredCount++;
                }
            }

            DB::statement('SET FOREIGN_KEY_CHECKS = 1');

            BackupRecord::create([
                'filename' => $file->getClientOriginalName(),
                'type' => 'restore',
                'records_count' => $restoredCount,
                'status' => 'completed',
                'notes' => 'Restored backup (' . ($replaceExisting ? 'Replace' : 'Merge') . ") with {$restoredCount} records.",
            ]);

            DB::commit();

            return response()->json([
                'message' => "Successfully restored {$restoredCount} records.",
                'restored_count' => $restoredCount,
            ]);
        } catch (\Throwable $e) {
            DB::statement('SET FOREIGN_KEY_CHECKS = 1');
            DB::rollBack();
            return response()->json([
                'message' => 'Restore failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get backup and restore history
     */
    public function history(): JsonResponse
    {
        $records = BackupRecord::orderBy('id', 'desc')->limit(30)->get();
        return response()->json($records);
    }
}
