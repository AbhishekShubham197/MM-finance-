<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\EntityPhoto;
use App\Models\LoanGiven;
use App\Models\LoanInstallment;
use App\Models\LoanRepayment;
use App\Models\Transaction;
use App\Services\FineCalculationService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class CustomerController extends Controller
{
    /**
     * List customers with loans summary and search by name or phone
     */
    public function index(Request $request): JsonResponse
    {
        // Calculate late fines across active loans automatically
        FineCalculationService::calculateAllActiveFines();

        $query = Customer::with(['loansGiven']);

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%")
                  ->orWhere('customer_code', 'like', "%{$search}%");
            });
        }

        if ($status = $request->query('status')) {
            if ($status === 'overdue') {
                $query->whereHas('loansGiven', function ($lq) {
                    $lq->where('status', 'overdue');
                });
            } elseif ($status === 'active') {
                $query->whereHas('loansGiven', function ($lq) {
                    $lq->where('status', 'active');
                });
            } elseif ($status === 'completed') {
                $query->whereDoesntHave('loansGiven', function ($lq) {
                    $lq->whereIn('status', ['active', 'overdue']);
                })->whereHas('loansGiven');
            }
        }

        $perPage = (int) $request->query('per_page', 20);
        $customers = $query->orderBy('id', 'desc')->paginate($perPage);

        return response()->json($customers);
    }

    /**
     * Create Customer with loan details & automatically generate all scheduled installments
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            // Personal Details
            'full_name' => 'required|string|max:255',
            'son_of' => 'nullable|string|max:255',
            'daughter_of' => 'nullable|string|max:255',
            'wife_of' => 'nullable|string|max:255',
            'phone' => 'required|string|max:20',
            'address' => 'nullable|string',
            'nominee_name' => 'nullable|string|max:255',
            'nominee_phone' => 'nullable|string|max:20',
            'nominee_address' => 'nullable|string',
            'nominee_relationship' => 'nullable|string|max:100',
            'id_proof' => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:10240',
            'profile_photo' => 'nullable|file|mimes:jpg,jpeg,png,webp|max:5120',
            'photos' => 'nullable|array',
            'photos.*' => 'file|mimes:jpg,jpeg,png,webp|max:5120',

            // Loan Details
            'loan_amount' => 'required|numeric|min:1',
            'interest_rate' => 'required|numeric|min:0',
            'interest_type' => 'required|in:monthly,daily,yearly',
            'duration_value' => 'required|numeric|min:1',
            'duration_unit' => 'required|in:days,weeks,months,years',
            'start_date' => 'required|date',
            'first_due_date' => 'nullable|date',
            'payment_type' => 'required|in:daily,weekly,monthly,yearly,custom',
            'number_of_installments' => 'nullable|integer|min:1',
            'installment_amount' => 'nullable|numeric|min:0.01',
            'completion_date' => 'nullable|date',
            'remarks' => 'nullable|string',

            // Loan-specific Fine Settings
            'fine_enabled' => 'nullable|boolean',
            'fine_frequency' => 'nullable|in:daily,weekly,monthly,yearly',
            'fine_type' => 'nullable|in:fixed,percentage',
            'fine_amount' => 'nullable|numeric|min:0',
            'fine_percentage' => 'nullable|numeric|min:0',
            'fine_grace_period_days' => 'nullable|integer|min:0',
            'max_fine_limit' => 'nullable|numeric|min:0',

            // Historical / Backdated Record Status
            'record_status' => 'nullable|in:active,completed,partial',
            'amount_already_paid' => 'nullable|numeric|min:0',
            'last_payment_date' => 'nullable|date',
            'paid_installments' => 'nullable|string',
        ]);

        DB::beginTransaction();
        try {
            // Handle ID Proof upload if provided
            $idProofPath = null;
            if ($request->hasFile('id_proof')) {
                $idProofPath = $request->file('id_proof')->store('id_proofs', 'public');
            }

            // Find or create customer by phone (Allow multiple loans for same customer)
            $customer = Customer::where('phone', $validated['phone'])->first();
            if (!$customer) {
                $latestCustId = Customer::max('id') ?? 0;
                $custCode = 'CUST-' . str_pad($latestCustId + 1, 4, '0', STR_PAD_LEFT);
                $customer = Customer::create([
                    'customer_code' => $custCode,
                    'full_name' => $validated['full_name'],
                    'son_of' => $validated['son_of'] ?? null,
                    'daughter_of' => $validated['daughter_of'] ?? null,
                    'wife_of' => $validated['wife_of'] ?? null,
                    'phone' => $validated['phone'],
                    'address' => $validated['address'] ?? null,
                    'nominee_name' => $validated['nominee_name'] ?? null,
                    'nominee_phone' => $validated['nominee_phone'] ?? null,
                    'nominee_address' => $validated['nominee_address'] ?? null,
                    'nominee_relationship' => $validated['nominee_relationship'] ?? null,
                    'id_proof' => $idProofPath,
                    'status' => 'active',
                    'registration_date' => Carbon::now()->toDateString(),
                ]);
            } else {
                if ($idProofPath) {
                    $customer->id_proof = $idProofPath;
                }
                if (!empty($validated['address'])) {
                    $customer->address = $validated['address'];
                }
                foreach (['son_of', 'daughter_of', 'wife_of', 'nominee_name', 'nominee_phone', 'nominee_address', 'nominee_relationship'] as $field) {
                    if (array_key_exists($field, $validated) && $validated[$field] !== null && $validated[$field] !== '') {
                        $customer->{$field} = $validated[$field];
                    }
                }
                $customer->save();
            }

            // Save uploaded profile_photo and additional photos[]
            $folder = "customers/{$customer->id}";
            if ($request->hasFile('profile_photo')) {
                $pFile = $request->file('profile_photo');
                $pPath = $pFile->store($folder, 'public');
                EntityPhoto::where('entity_type', 'customer')->where('entity_id', $customer->id)->update(['is_profile' => false]);
                EntityPhoto::create([
                    'entity_type' => 'customer',
                    'entity_id' => $customer->id,
                    'file_path' => $pPath,
                    'original_name' => $pFile->getClientOriginalName(),
                    'mime_type' => $pFile->getClientMimeType(),
                    'file_size' => $pFile->getSize(),
                    'is_profile' => true,
                    'caption' => 'Profile Photo',
                    'uploaded_by' => $request->user()?->id,
                ]);
                $customer->profile_photo = $pPath;
                $customer->save();
            }

            if ($request->hasFile('photos')) {
                foreach ($request->file('photos') as $idx => $gFile) {
                    $gPath = $gFile->store($folder, 'public');
                    $isFirst = !$customer->profile_photo && $idx === 0;
                    EntityPhoto::create([
                        'entity_type' => 'customer',
                        'entity_id' => $customer->id,
                        'file_path' => $gPath,
                        'original_name' => $gFile->getClientOriginalName(),
                        'mime_type' => $gFile->getClientMimeType(),
                        'file_size' => $gFile->getSize(),
                        'is_profile' => $isFirst,
                        'uploaded_by' => $request->user()?->id,
                    ]);
                    if ($isFirst) {
                        $customer->profile_photo = $gPath;
                        $customer->save();
                    }
                }
            }

            // Loan Calculations
            $principal = (float) $validated['loan_amount'];
            $rate = (float) $validated['interest_rate'];
            $durationVal = (float) $validated['duration_value'];
            $durationUnit = $validated['duration_unit']; // days, weeks, months, years
            $interestType = $validated['interest_type']; // monthly, daily, yearly
            $paymentType = $validated['payment_type']; // daily, weekly, monthly, yearly, custom

            // Calculate total interest
            $totalInterest = 0;
            if ($interestType === 'monthly') {
                $months = $durationUnit === 'months' ? $durationVal : ($durationUnit === 'years' ? $durationVal * 12 : ($durationUnit === 'weeks' ? $durationVal / 4.33 : $durationVal / 30));
                $totalInterest = $principal * ($rate / 100) * $months;
            } elseif ($interestType === 'daily') {
                $days = $durationUnit === 'days' ? $durationVal : ($durationUnit === 'weeks' ? $durationVal * 7 : ($durationUnit === 'months' ? $durationVal * 30 : $durationVal * 365));
                $totalInterest = $principal * ($rate / 100) * $days;
            } elseif ($interestType === 'yearly') {
                $years = $durationUnit === 'years' ? $durationVal : ($durationUnit === 'months' ? $durationVal / 12 : $durationVal / 365);
                $totalInterest = $principal * ($rate / 100) * $years;
            }

            $totalPayable = $principal + $totalInterest;

            // Determine installments count
            $installmentsCount = !empty($validated['number_of_installments']) ? (int) $validated['number_of_installments'] : 1;
            if (empty($validated['number_of_installments'])) {
                if ($paymentType === 'daily') {
                    $installmentsCount = (int) ($durationUnit === 'days' ? $durationVal : ($durationUnit === 'weeks' ? $durationVal * 7 : ($durationUnit === 'months' ? $durationVal * 30 : $durationVal * 365)));
                } elseif ($paymentType === 'weekly') {
                    $installmentsCount = (int) ceil($durationUnit === 'weeks' ? $durationVal : ($durationUnit === 'days' ? $durationVal / 7 : ($durationUnit === 'months' ? $durationVal * 4.33 : $durationVal * 52)));
                } elseif ($paymentType === 'monthly') {
                    $installmentsCount = (int) ceil($durationUnit === 'months' ? $durationVal : ($durationUnit === 'years' ? $durationVal * 12 : $durationVal / 30));
                } elseif ($paymentType === 'yearly') {
                    $installmentsCount = (int) ceil($durationUnit === 'years' ? $durationVal : max(1, $durationVal / 12));
                } elseif ($paymentType === 'custom') {
                    $installmentsCount = 1;
                }
            }
            $installmentsCount = max(1, $installmentsCount);

            // Installment amount
            $installmentAmount = !empty($validated['installment_amount'])
                ? (float) $validated['installment_amount']
                : round($totalPayable / $installmentsCount, 2);

            // Calculate start date and first due date
            $startDate = Carbon::parse($validated['start_date']);
            $firstDueDate = !empty($validated['first_due_date'])
                ? Carbon::parse($validated['first_due_date'])
                : $startDate->copy();

            if (empty($validated['first_due_date'])) {
                if ($paymentType === 'daily') $firstDueDate->addDay();
                elseif ($paymentType === 'weekly') $firstDueDate->addWeek();
                elseif ($paymentType === 'monthly') $firstDueDate->addMonth();
                elseif ($paymentType === 'yearly') $firstDueDate->addYear();
                else $firstDueDate->addMonth();
            }

            // Generate unique Loan ID
            $latestLoanId = LoanGiven::max('id') ?? 0;
            $loanCode = 'LN-' . Carbon::now()->format('Ym') . '-' . str_pad($latestLoanId + 1, 4, '0', STR_PAD_LEFT);
            $agreementNum = 'AGR-' . Carbon::now()->format('Ym') . '-' . str_pad($latestLoanId + 1, 4, '0', STR_PAD_LEFT);

            // Calculate maturity date based on last installment due date
            $cursorDueDate = $firstDueDate->copy();
            $lastDueDate = $cursorDueDate->copy();
            for ($i = 2; $i <= $installmentsCount; $i++) {
                if ($paymentType === 'daily') $lastDueDate->addDay();
                elseif ($paymentType === 'weekly') $lastDueDate->addWeek();
                elseif ($paymentType === 'monthly') $lastDueDate->addMonth();
                elseif ($paymentType === 'yearly') $lastDueDate->addYear();
            }
            $completionDate = !empty($validated['completion_date']) ? Carbon::parse($validated['completion_date'])->toDateString() : $lastDueDate->toDateString();

            $loan = LoanGiven::create([
                'loan_code' => $loanCode,
                'customer_id' => $customer->id,
                'loan_agreement_number' => $agreementNum,
                'principal_amount' => round($principal, 2),
                'interest_rate' => round($rate, 2),
                'duration_value' => (int) $durationVal,
                'duration_unit' => $durationUnit,
                'interest_type' => $interestType,
                'payment_type' => $paymentType,
                'interest_frequency' => $interestType,
                'interest_calculation_method' => 'simple',
                'start_date' => $startDate->toDateString(),
                'first_due_date' => $firstDueDate->toDateString(),
                'maturity_date' => $completionDate,
                'completion_date' => $completionDate,
                'next_due_date' => $firstDueDate->toDateString(),
                'repayment_frequency' => $paymentType,
                'number_of_installments' => $installmentsCount,
                'installment_amount' => round($installmentAmount, 2),
                'total_interest' => round($totalInterest, 2),
                'total_payable' => round($totalPayable, 2),
                'total_fine' => 0.00,
                'total_fine_paid' => 0.00,
                'fine_enabled' => isset($validated['fine_enabled']) ? (bool) $validated['fine_enabled'] : true,
                'fine_frequency' => $validated['fine_frequency'] ?? 'daily',
                'fine_type' => $validated['fine_type'] ?? 'fixed',
                'fine_amount' => isset($validated['fine_amount']) ? (float) $validated['fine_amount'] : 10.00,
                'fine_percentage' => isset($validated['fine_percentage']) ? (float) $validated['fine_percentage'] : 1.00,
                'fine_grace_period_days' => isset($validated['fine_grace_period_days']) ? (int) $validated['fine_grace_period_days'] : 0,
                'max_fine_limit' => isset($validated['max_fine_limit']) ? (float) $validated['max_fine_limit'] : 0.00,
                'remaining_amount' => round($totalPayable, 2),
                'total_expected_interest' => round($totalInterest, 2),
                'total_expected_repayment' => round($totalPayable, 2),
                'amount_disbursed' => round($principal, 2),
                'amount_repaid' => 0.00,
                'principal_outstanding' => round($principal, 2),
                'interest_outstanding' => round($totalInterest, 2),
                'account_id' => 1,
                'status' => 'active',
                'remarks' => $validated['remarks'] ?? null,
            ]);

            // Automatically generate all scheduled installment rows
            $principalPerInstallment = round($principal / $installmentsCount, 2);
            $interestPerInstallment = round($totalInterest / $installmentsCount, 2);
            $runningDueDate = $firstDueDate->copy();

            for ($n = 1; $n <= $installmentsCount; $n++) {
                // Adjust remainder on last installment
                if ($n === $installmentsCount) {
                    $pDue = $principal - ($principalPerInstallment * ($installmentsCount - 1));
                    $iDue = $totalInterest - ($interestPerInstallment * ($installmentsCount - 1));
                } else {
                    $pDue = $principalPerInstallment;
                    $iDue = $interestPerInstallment;
                }
                $tDue = round($pDue + $iDue, 2);

                LoanInstallment::create([
                    'loan_given_id' => $loan->id,
                    'installment_number' => $n,
                    'due_date' => $runningDueDate->toDateString(),
                    'principal_due' => round($pDue, 2),
                    'interest_due' => round($iDue, 2),
                    'total_due' => $tDue,
                    'fine_amount' => 0.00,
                    'fine_paid' => 0.00,
                    'overdue_days' => 0,
                    'principal_paid' => 0.00,
                    'interest_paid' => 0.00,
                    'total_paid' => 0.00,
                    'status' => 'pending',
                ]);

                // Increment for next installment
                if ($paymentType === 'daily') $runningDueDate->addDay();
                elseif ($paymentType === 'weekly') $runningDueDate->addWeek();
                elseif ($paymentType === 'monthly') $runningDueDate->addMonth();
                elseif ($paymentType === 'yearly') $runningDueDate->addYear();
            }

            // Create transaction entry for disbursement
            $txNum = 'TXN-' . Carbon::now()->format('Ymd') . '-' . str_pad((Transaction::max('id') ?? 0) + 1, 5, '0', STR_PAD_LEFT);
            Transaction::create([
                'transaction_number' => $txNum,
                'transaction_date' => $startDate->toDateString(),
                'transaction_type' => 'loan_disbursement',
                'type_flow' => 'outflow',
                'amount' => round($principal, 2),
                'account_id' => 1,
                'related_entity_type' => 'customer',
                'related_entity_id' => $customer->id,
                'related_loan_id' => $loan->id,
                'payment_method' => 'cash',
                'notes' => "Loan disbursement {$loanCode} to {$customer->full_name} ({$installmentsCount} installments)",
                'status' => 'posted',
            ]);

            // Handle historical / backdated payments & completed status
            $recordStatus = $validated['record_status'] ?? 'active';
            $paidInstallmentsInput = !empty($validated['paid_installments'])
                ? (json_decode($validated['paid_installments'], true) ?: [])
                : [];

            $payDate = !empty($validated['last_payment_date'])
                ? Carbon::parse($validated['last_payment_date'])->toDateString()
                : Carbon::today()->toDateString();

            $alreadyPaid = 0.00;
            if ($recordStatus === 'completed') {
                $alreadyPaid = round($totalPayable, 2);
                foreach ($loan->installments()->orderBy('installment_number')->get() as $instRow) {
                    $instRow->total_paid = $instRow->total_due;
                    $instRow->status = 'paid';
                    $instRow->paid_date = $payDate;
                    $instRow->save();
                }
            } elseif (!empty($paidInstallmentsInput)) {
                // One-by-one specific installment payments
                $instMap = $loan->installments()->get()->keyBy('installment_number');
                foreach ($paidInstallmentsInput as $pItem) {
                    $num = (int) ($pItem['installment_number'] ?? 0);
                    $amt = (float) ($pItem['paid_amount'] ?? 0);
                    if ($num > 0 && $amt > 0 && isset($instMap[$num])) {
                        $instRow = $instMap[$num];
                        $due = (float) $instRow->total_due;
                        $apply = min($amt, $due);
                        $instRow->total_paid = round($apply, 2);
                        if ($apply >= $due) {
                            $instRow->status = 'paid';
                            $instRow->paid_date = !empty($pItem['paid_date']) ? $pItem['paid_date'] : $payDate;
                        } else {
                            $instRow->status = 'partial';
                        }
                        $instRow->save();
                        $alreadyPaid = round($alreadyPaid + $apply, 2);
                    }
                }
            } elseif (!empty($validated['amount_already_paid']) && (float) $validated['amount_already_paid'] > 0) {
                // Total lump-sum paid amount auto-distributed across earliest installments
                $alreadyPaid = min(round($totalPayable, 2), (float) $validated['amount_already_paid']);
                $remainingToApply = $alreadyPaid;
                foreach ($loan->installments()->orderBy('installment_number')->get() as $instRow) {
                    if ($remainingToApply <= 0) break;
                    $due = (float) $instRow->total_due;
                    $apply = min($remainingToApply, $due);
                    $instRow->total_paid = round($apply, 2);
                    if ($apply >= $due) {
                        $instRow->status = 'paid';
                        $instRow->paid_date = $payDate;
                    } else {
                        $instRow->status = 'partial';
                    }
                    $instRow->save();
                    $remainingToApply = round($remainingToApply - $apply, 2);
                }
            }

            if ($alreadyPaid > 0) {
                $interestRatio = $totalPayable > 0 ? ($totalInterest / $totalPayable) : 0;
                $histInterest = round($alreadyPaid * $interestRatio, 2);
                $histPrincipal = round($alreadyPaid - $histInterest, 2);
                $newRem = max(0, round($totalPayable - $alreadyPaid, 2));

                $firstUnpaid = $loan->installments()->where('status', '!=', 'paid')->orderBy('installment_number')->first();
                $loan->amount_repaid = round($alreadyPaid, 2);
                $loan->remaining_amount = $newRem;
                $loan->principal_outstanding = max(0, round($principal - $histPrincipal, 2));
                $loan->interest_outstanding = max(0, round($totalInterest - $histInterest, 2));
                $loan->next_due_date = $firstUnpaid ? $firstUnpaid->due_date : null;
                $loan->status = ($recordStatus === 'completed' || $newRem <= 0) ? 'closed' : 'active';
                $loan->save();

                $latestRepId = LoanRepayment::max('id') ?? 0;
                LoanRepayment::create([
                    'repayment_code' => 'REP-' . Carbon::now()->format('Ym') . '-' . str_pad($latestRepId + 1, 4, '0', STR_PAD_LEFT),
                    'loan_given_id' => $loan->id,
                    'customer_id' => $customer->id,
                    'payment_date' => $payDate,
                    'installment_number' => 1,
                    'principal_amount' => $histPrincipal,
                    'interest_amount' => $histInterest,
                    'penalty_amount' => 0,
                    'total_amount' => round($alreadyPaid, 2),
                    'remaining_balance' => $newRem,
                    'payment_method' => 'cash',
                    'account_id' => 1,
                    'receipt_number' => 'RCP-' . Carbon::now()->format('Ymd') . '-' . str_pad($latestRepId + 1, 4, '0', STR_PAD_LEFT),
                    'remarks' => 'Previous / historical amount paid at time of record entry',
                    'status' => 'completed',
                ]);

                $txRepNum = 'TXN-' . Carbon::now()->format('Ymd') . '-' . str_pad((Transaction::max('id') ?? 0) + 1, 5, '0', STR_PAD_LEFT);
                Transaction::create([
                    'transaction_number' => $txRepNum,
                    'transaction_date' => $payDate,
                    'transaction_type' => 'loan_repayment',
                    'type_flow' => 'inflow',
                    'amount' => round($alreadyPaid, 2),
                    'account_id' => 1,
                    'related_entity_type' => 'customer',
                    'related_entity_id' => $customer->id,
                    'related_loan_id' => $loan->id,
                    'payment_method' => 'cash',
                    'notes' => "Historical payment received for {$loanCode} from {$customer->full_name}",
                    'status' => 'posted',
                ]);
            }

            // Calculate fines automatically in case any installment due date has already passed
            FineCalculationService::calculateLoanFines($loan->fresh());
            $loan->refresh();

            DB::commit();

            return response()->json([
                'message' => 'Customer and Loan created with all scheduled installments.',
                'customer' => $customer->load('loansGiven'),
                'loan' => $loan->load('installments'),
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'message' => 'Failed to create customer/loan: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Show full customer profile with all loans, calculated overdue fines, and installment tables
     */
    public function show(Customer $customer): JsonResponse
    {
        // Calculate late fines for all active customer loans dynamically
        foreach ($customer->loansGiven as $loan) {
            FineCalculationService::calculateLoanFines($loan);
        }

        $customer->load([
            'loansGiven' => function ($q) {
                $q->with(['installments', 'repayments'])->orderBy('id', 'desc');
            },
            'repayments' => function ($q) {
                $q->with('loanGiven')->orderBy('payment_date', 'desc')->orderBy('id', 'desc');
            },
        ]);

        $activeLoan = $customer->loansGiven->first();

        // Calculate statistics required by feature
        $allInstallments = LoanInstallment::whereIn('loan_given_id', $customer->loansGiven->pluck('id'))->get();
        $totalInstallments = $allInstallments->count();
        $paidInstallments = $allInstallments->where('status', 'paid')->count();
        $overdueInstallments = $allInstallments->where('status', 'overdue')->count();
        $pendingInstallments = $allInstallments->whereIn('status', ['pending', 'partial'])->count();
        $totalFine = (float) $customer->loansGiven->sum('total_fine');
        $totalFinePaid = (float) $customer->loansGiven->sum('total_fine_paid');

        // Transactions related to this customer
        $transactions = Transaction::where('related_entity_type', 'customer')
            ->where('related_entity_id', $customer->id)
            ->orderBy('transaction_date', 'desc')
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'customer' => $customer,
            'photos' => $customer->photos()->get(),
            'loans' => $customer->loansGiven,
            'repayments' => $customer->repayments,
            'transactions' => $transactions,
            'summary' => [
                'total_loans' => $customer->loansGiven->count(),
                'total_loan_amount' => $customer->total_loan_amount,
                'total_payable' => $customer->total_payable,
                'total_paid' => $customer->total_paid,
                'total_fine' => round($totalFine, 2),
                'total_fine_paid' => round($totalFinePaid, 2),
                'remaining_amount' => $customer->remaining_amount,
                'total_installments' => $totalInstallments,
                'paid_installments' => $paidInstallments,
                'pending_installments' => $pendingInstallments,
                'overdue_installments' => $overdueInstallments,
                'next_installment_date' => $customer->next_installment_date,
                'installment_amount' => $activeLoan ? (float) $activeLoan->installment_amount : 0,
            ],
        ]);
    }

    /**
     * Update customer personal details
     */
    public function update(Request $request, Customer $customer): JsonResponse
    {
        $validated = $request->validate([
            'full_name' => 'required|string|max:255',
            'son_of' => 'nullable|string|max:255',
            'daughter_of' => 'nullable|string|max:255',
            'wife_of' => 'nullable|string|max:255',
            'phone' => 'required|string|max:20|unique:customers,phone,' . $customer->id,
            'address' => 'nullable|string',
            'nominee_name' => 'nullable|string|max:255',
            'nominee_phone' => 'nullable|string|max:20',
            'nominee_address' => 'nullable|string',
            'nominee_relationship' => 'nullable|string|max:100',
            'id_proof' => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:10240',
            'profile_photo' => 'nullable|file|mimes:jpg,jpeg,png,webp|max:5120',
            'photos' => 'nullable|array',
            'photos.*' => 'file|mimes:jpg,jpeg,png,webp|max:5120',
        ]);

        if ($request->hasFile('id_proof')) {
            $validated['id_proof'] = $request->file('id_proof')->store('id_proofs', 'public');
        }

        $customer->update($validated);

        return response()->json([
            'message' => 'Customer profile updated successfully',
            'customer' => $customer,
        ]);
    }

    /**
     * Delete customer
     */
    public function destroy(Customer $customer): JsonResponse
    {
        DB::beginTransaction();
        try {
            // Delete physical photos from storage
            $photos = EntityPhoto::where('entity_type', 'customer')->where('entity_id', $customer->id)->get();
            foreach ($photos as $photo) {
                if (Storage::disk('public')->exists($photo->file_path)) {
                    Storage::disk('public')->delete($photo->file_path);
                }
                $photo->delete();
            }
            if ($customer->id_proof && Storage::disk('public')->exists($customer->id_proof)) {
                Storage::disk('public')->delete($customer->id_proof);
            }

            $loanIds = $customer->loansGiven()->pluck('id');
            LoanInstallment::whereIn('loan_given_id', $loanIds)->delete();
            $customer->repayments()->delete();
            $customer->loansGiven()->delete();
            $customer->delete();

            DB::commit();
            return response()->json(['message' => 'Customer deleted successfully']);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to delete customer: ' . $e->getMessage()], 500);
        }
    }
}
