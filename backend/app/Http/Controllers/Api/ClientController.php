<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\ClientDeposit;
use App\Models\ClientDepositTransaction;
use App\Models\DailyDeposit;
use App\Models\DailyDepositTransaction;
use App\Models\EntityPhoto;
use App\Models\LoanTaken;
use App\Models\RecurringDeposit;
use App\Models\RecurringDepositTransaction;
use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ClientController extends Controller
{
    /**
     * Sync dynamic statuses (matured FDs & overdue normal interest loans)
     */
    private function syncClientStatuses(): void
    {
        $today = Carbon::today()->toDateString();

        // Mark matured FDs
        ClientDeposit::where('status', 'active')
            ->whereDate('maturity_date', '<=', $today)
            ->update(['status' => 'matured']);

        // Mark matured RDs
        RecurringDeposit::where('status', 'active')
            ->whereDate('maturity_date', '<=', $today)
            ->update(['status' => 'matured']);

        // Mark overdue normal interest loans
        LoanTaken::where('status', 'active')
            ->where('remaining_amount', '>', 0)
            ->whereNotNull('next_due_date')
            ->whereDate('next_due_date', '<', $today)
            ->update(['status' => 'overdue']);
    }

    /**
     * Display a searchable, filterable listing of clients + dashboard summary stats
     */
    public function index(Request $request): JsonResponse
    {
        $this->syncClientStatuses();

        $query = Client::with(['loansTaken', 'deposits', 'recurringDeposits', 'dailyDeposits']);

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%")
                  ->orWhere('client_code', 'like', "%{$search}%");
            });
        }

        if ($clientType = $request->query('client_type')) {
            if (in_array($clientType, ['fixed_deposit', 'normal_interest', 'recurring_deposit', 'daily_deposit'], true)) {
                $query->where('client_type', $clientType);
            }
        }

        if ($status = $request->query('status')) {
            if ($status === 'active') {
                $query->where(function ($q) {
                    $q->where(function ($fd) {
                        $fd->where('client_type', 'fixed_deposit')
                           ->whereHas('deposits', fn ($dq) => $dq->where('status', 'active'));
                    })->orWhere(function ($ni) {
                        $ni->where('client_type', 'normal_interest')
                           ->whereHas('loansTaken', fn ($lq) => $lq->where('status', 'active'));
                    });
                });
            } elseif ($status === 'overdue') {
                $query->where('client_type', 'normal_interest')
                      ->whereHas('loansTaken', fn ($lq) => $lq->where('status', 'overdue'));
            } elseif ($status === 'matured') {
                $query->where('client_type', 'fixed_deposit')
                      ->whereHas('deposits', fn ($dq) => $dq->where('status', 'matured'));
            } elseif ($status === 'completed') {
                $query->where(function ($q) {
                    $q->where(function ($fd) {
                        $fd->where('client_type', 'fixed_deposit')
                           ->whereDoesntHave('deposits', fn ($dq) => $dq->where('status', 'active'))
                           ->whereHas('deposits');
                    })->orWhere(function ($ni) {
                        $ni->where('client_type', 'normal_interest')
                           ->whereDoesntHave('loansTaken', fn ($lq) => $lq->whereIn('status', ['active', 'overdue']))
                           ->whereHas('loansTaken');
                    });
                });
            }
        }

        $perPage = (int) $request->query('per_page', 20);
        $clients = $query->orderBy('id', 'desc')->paginate($perPage);

        // Compute Dashboard Summary Cards
        $allFdDeposits = ClientDeposit::all();
        $allRdDeposits = RecurringDeposit::all();
        $allDailyDeposits = DailyDeposit::all();
        $allNormalLoans = LoanTaken::whereHas('client', fn ($q) => $q->where('client_type', 'normal_interest'))->get();

        $totalFdClients = Client::where('client_type', 'fixed_deposit')->count();
        $totalNormalClients = Client::where('client_type', 'normal_interest')->count();
        $totalRdClients = Client::where('client_type', 'recurring_deposit')->count();
        $totalDailyClients = Client::where('client_type', 'daily_deposit')->count();

        $totalFdAmount = (float) $allFdDeposits->where('status', '!=', 'closed')->sum('remaining_principal');
        $totalRdAmount = (float) $allRdDeposits->where('status', '!=', 'closed')->sum('total_deposited_amount');
        $totalDailyAmount = (float) $allDailyDeposits->where('status', '!=', 'closed')->sum('total_accumulated');
        $totalNormalAmount = (float) $allNormalLoans->whereIn('status', ['active', 'overdue'])->sum(function ($l) {
            return $l->outstanding_principal > 0 ? $l->outstanding_principal : ($l->amount_received > 0 ? $l->amount_received : $l->principal_amount);
        });

        $fdInterestPayable = (float) $allFdDeposits->where('status', '!=', 'closed')->sum(function ($d) {
            return max(0, (float) $d->total_interest_amount - (float) $d->interest_paid);
        });
        $normalInterestPayable = (float) $allNormalLoans->whereIn('status', ['active', 'overdue'])->sum(function ($l) {
            $expected = $l->total_interest > 0 ? $l->total_interest : $l->total_interest_payable;
            $paid = $l->interest_paid > 0 ? $l->interest_paid : 0;
            return max(0, (float) $expected - (float) $paid);
        });

        $totalActiveClients = Client::where('status', 'active')->where(function ($q) {
            $q->whereHas('deposits', fn ($dq) => $dq->whereIn('status', ['active', 'matured']))
              ->orWhereHas('loansTaken', fn ($lq) => $lq->whereIn('status', ['active', 'overdue']));
        })->count();

        $totalMaturedDeposits = $allFdDeposits->where('status', 'matured')->count();
        $totalPendingPayments = $allNormalLoans->whereIn('status', ['active', 'overdue'])->count()
            + $allFdDeposits->where('status', 'matured')->where('remaining_principal', '>', 0)->count();

        return response()->json([
            'data' => $clients->items(),
            'current_page' => $clients->currentPage(),
            'last_page' => $clients->lastPage(),
            'total' => $clients->total(),
            'per_page' => $clients->perPage(),
            'dashboard_stats' => [
                'total_fd_clients' => $totalFdClients,
                'total_normal_clients' => $totalNormalClients,
                'total_rd_clients' => $totalRdClients,
                'total_daily_deposit_clients' => $totalDailyClients,
                'total_fd_amount' => round($totalFdAmount, 2),
                'total_rd_amount' => round($totalRdAmount, 2),
                'total_daily_deposit_amount' => round($totalDailyAmount, 2),
                'total_normal_amount' => round($totalNormalAmount, 2),
                'total_interest_payable' => round($fdInterestPayable + $normalInterestPayable, 2),
                'total_active_clients' => $totalActiveClients,
                'total_matured_deposits' => $totalMaturedDeposits,
                'total_pending_payments' => $totalPendingPayments,
            ],
        ]);
    }

    /**
     * Create a new Client (Fixed Deposit or Normal Interest) OR add a new transaction to an existing client
     */
    public function store(Request $request): JsonResponse
    {
        $clientType = $request->input('client_type');
        $addToExisting = filter_var($request->input('add_to_existing', false), FILTER_VALIDATE_BOOLEAN);

        $baseRules = [
            'client_type' => 'required|in:fixed_deposit,normal_interest,recurring_deposit,daily_deposit',
            'full_name' => 'required|string|max:255',
            'son_of' => 'nullable|string|max:255',
            'daughter_of' => 'nullable|string|max:255',
            'wife_of' => 'nullable|string|max:255',
            'phone' => $addToExisting
                ? 'required|string|max:20'
                : 'required|string|max:20|unique:clients,phone',
            'address' => 'nullable|string',
            'id_proof' => 'nullable|file|mimes:jpg,jpeg,png,pdf|max:5120',
            'profile_photo' => 'nullable|file|mimes:jpg,jpeg,png,webp|max:5120',
            'photos' => 'nullable|array',
            'photos.*' => 'file|mimes:jpg,jpeg,png,webp|max:5120',
            'notes' => 'nullable|string',
        ];

        if ($clientType === 'fixed_deposit') {
            $typeRules = [
                'deposit_amount' => 'required|numeric|min:1',
                'interest_rate' => 'required|numeric|min:0',
                'interest_calculation_type' => 'required|in:monthly,yearly',
                'deposit_start_date' => 'required|date',
                'duration_value' => 'required|integer|min:1',
                'duration_unit' => 'required|in:days,months,years',
                'interest_payout_type' => 'required|in:monthly,quarterly,yearly,at_maturity',
            ];
        } elseif ($clientType === 'recurring_deposit') {
            $typeRules = [
                'deposit_amount' => 'required|numeric|min:1',
                'deposit_frequency' => 'required|in:daily,weekly,monthly,quarterly,yearly',
                'interest_rate' => 'required|numeric|min:0',
                'interest_calculation_type' => 'nullable|in:monthly,yearly',
                'start_date' => 'required|date',
                'maturity_date' => 'required|date|after_or_equal:start_date',
                'initial_deposit' => 'nullable|numeric|min:0',
            ];
        } elseif ($clientType === 'daily_deposit') {
            $typeRules = [
                'target_amount' => 'required|numeric|min:1',
                'interest_rate' => 'required|numeric|min:0',
                'start_date' => 'required|date',
                'initial_deposit' => 'nullable|numeric|min:0',
            ];
        } else {
            $typeRules = [
                'amount_given' => 'required|numeric|min:1',
                'interest_rate' => 'required|numeric|min:0',
                'interest_calculation_type' => 'required|in:monthly,yearly,daily',
                'date_of_giving_money' => 'required|date',
                'duration_value' => 'nullable|integer|min:1',
                'duration_unit' => 'nullable|in:days,months,years',
                'expected_return_date' => 'nullable|date',
                'interest_payment_frequency' => 'required|in:daily,weekly,monthly,quarterly,yearly,custom',
                'principal_return_amount' => 'nullable|numeric|min:0',
            ];
        }

        $validated = $request->validate(array_merge($baseRules, $typeRules));

        DB::beginTransaction();
        try {
            $idProofPath = null;
            if ($request->hasFile('id_proof')) {
                $idProofPath = $request->file('id_proof')->store('clients/id_proofs', 'public');
            }

            if ($addToExisting) {
                $client = Client::where('phone', $validated['phone'])->firstOrFail();
                if ($client->client_type !== $validated['client_type']) {
                    DB::rollBack();
                    return response()->json([
                        'message' => 'Phone number belongs to a different client type (' . str_replace('_', ' ', $client->client_type) . ').',
                    ], 422);
                }
                if ($idProofPath) {
                    $client->id_proof = $idProofPath;
                    $client->save();
                }
            } else {
                $latestClientId = Client::max('id') ?? 0;
                $prefix = match ($clientType) {
                    'fixed_deposit' => 'FD-',
                    'recurring_deposit' => 'RD-',
                    'daily_deposit' => 'DD-',
                    default => 'NI-',
                };
                $clientCode = $prefix . str_pad($latestClientId + 1, 4, '0', STR_PAD_LEFT);
                $client = Client::create([
                    'client_code' => $clientCode,
                    'client_type' => $clientType,
                    'full_name' => $validated['full_name'],
                    'son_of' => $validated['son_of'] ?? null,
                    'daughter_of' => $validated['daughter_of'] ?? null,
                    'wife_of' => $validated['wife_of'] ?? null,
                    'phone' => $validated['phone'],
                    'address' => $validated['address'] ?? null,
                    'id_proof' => $idProofPath,
                    'status' => 'active',
                    'registration_date' => Carbon::now()->toDateString(),
                    'remarks' => $validated['notes'] ?? null,
                ]);
            }

            // Save uploaded profile_photo and additional photos[]
            $folder = "clients/{$client->id}";
            if ($request->hasFile('profile_photo')) {
                $pFile = $request->file('profile_photo');
                $pPath = $pFile->store($folder, 'public');
                EntityPhoto::where('entity_type', 'client')->where('entity_id', $client->id)->update(['is_profile' => false]);
                EntityPhoto::create([
                    'entity_type' => 'client',
                    'entity_id' => $client->id,
                    'file_path' => $pPath,
                    'original_name' => $pFile->getClientOriginalName(),
                    'mime_type' => $pFile->getClientMimeType(),
                    'file_size' => $pFile->getSize(),
                    'is_profile' => true,
                    'caption' => 'Profile Photo',
                    'uploaded_by' => $request->user()?->id,
                ]);
                $client->profile_photo = $pPath;
                $client->save();
            }

            if ($request->hasFile('photos')) {
                foreach ($request->file('photos') as $idx => $gFile) {
                    $gPath = $gFile->store($folder, 'public');
                    $isFirst = !$client->profile_photo && $idx === 0;
                    EntityPhoto::create([
                        'entity_type' => 'client',
                        'entity_id' => $client->id,
                        'file_path' => $gPath,
                        'original_name' => $gFile->getClientOriginalName(),
                        'mime_type' => $gFile->getClientMimeType(),
                        'file_size' => $gFile->getSize(),
                        'is_profile' => $isFirst,
                        'uploaded_by' => $request->user()?->id,
                    ]);
                    if ($isFirst) {
                        $client->profile_photo = $gPath;
                        $client->save();
                    }
                }
            }

            if ($clientType === 'fixed_deposit') {
                $deposit = $this->createFixedDepositRecord($client, $validated, $request->user()?->id);
                DB::commit();
                return response()->json([
                    'message' => 'Fixed Deposit Client recorded successfully',
                    'client' => $client->load(['deposits']),
                    'deposit' => $deposit,
                ], 201);
            }

            if ($clientType === 'recurring_deposit') {
                $rd = $this->createRecurringDepositRecord($client, $validated, $request->user()?->id);
                DB::commit();
                return response()->json([
                    'message' => 'Recurring Deposit (RD) Client recorded successfully',
                    'client' => $client->load(['recurringDeposits']),
                    'recurring_deposit' => $rd,
                ], 201);
            }

            if ($clientType === 'daily_deposit') {
                $dd = $this->createDailyDepositRecord($client, $validated, $request->user()?->id);
                DB::commit();
                return response()->json([
                    'message' => 'Daily Deposit Client recorded successfully',
                    'client' => $client->load(['dailyDeposits']),
                    'daily_deposit' => $dd,
                ], 201);
            }

            $loanTaken = $this->createNormalInterestRecord($client, $validated);
            DB::commit();
            return response()->json([
                'message' => 'Normal Interest Client recorded successfully',
                'client' => $client->load(['loansTaken']),
                'loan_taken' => $loanTaken,
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to create client record: ' . $e->getMessage()], 500);
        }
    }

    private function createFixedDepositRecord(Client $client, array $validated, ?int $userId): ClientDeposit
    {
        $amount = (float) $validated['deposit_amount'];
        $rate = (float) $validated['interest_rate'];
        $calcType = $validated['interest_calculation_type'];
        $durVal = (int) $validated['duration_value'];
        $durUnit = $validated['duration_unit'];
        $startDate = Carbon::parse($validated['deposit_start_date']);

        $maturityDate = match ($durUnit) {
            'days' => $startDate->copy()->addDays($durVal),
            'years' => $startDate->copy()->addYears($durVal),
            default => $startDate->copy()->addMonths($durVal),
        };

        $totalInterest = 0;
        if ($calcType === 'monthly') {
            $months = match ($durUnit) {
                'days' => $durVal / 30,
                'years' => $durVal * 12,
                default => $durVal,
            };
            $totalInterest = $amount * ($rate / 100) * $months;
        } else {
            $years = match ($durUnit) {
                'days' => $durVal / 365,
                'months' => $durVal / 12,
                default => $durVal,
            };
            $totalInterest = $amount * ($rate / 100) * $years;
        }

        $totalInterest = round($totalInterest, 2);
        $totalMaturity = round($amount + $totalInterest, 2);

        $latestId = ClientDeposit::max('id') ?? 0;
        $depositCode = 'FD-' . Carbon::now()->format('Ym') . '-' . str_pad($latestId + 1, 4, '0', STR_PAD_LEFT);

        $status = $maturityDate->lte(Carbon::today()) ? 'matured' : 'active';

        $deposit = ClientDeposit::create([
            'deposit_code' => $depositCode,
            'client_id' => $client->id,
            'deposit_amount' => round($amount, 2),
            'interest_rate' => round($rate, 2),
            'interest_calculation_type' => $calcType,
            'deposit_start_date' => $startDate->toDateString(),
            'duration_value' => $durVal,
            'duration_unit' => $durUnit,
            'maturity_date' => $maturityDate->toDateString(),
            'interest_payout_type' => $validated['interest_payout_type'],
            'total_interest_amount' => $totalInterest,
            'total_maturity_amount' => $totalMaturity,
            'interest_paid' => 0.00,
            'principal_withdrawn' => 0.00,
            'remaining_principal' => round($amount, 2),
            'status' => $status,
            'notes' => $validated['notes'] ?? null,
        ]);

        ClientDepositTransaction::create([
            'client_deposit_id' => $deposit->id,
            'client_id' => $client->id,
            'transaction_type' => 'deposit',
            'payment_date' => $startDate->toDateString(),
            'amount' => round($amount, 2),
            'principal_component' => round($amount, 2),
            'interest_component' => 0.00,
            'payment_method' => 'cash',
            'notes' => "Initial Fixed Deposit {$depositCode} received from {$client->full_name}",
            'recorded_by' => $userId,
        ]);

        $txNum = 'TXN-' . Carbon::now()->format('Ymd') . '-' . str_pad((Transaction::max('id') ?? 0) + 1, 5, '0', STR_PAD_LEFT);
        Transaction::create([
            'transaction_number' => $txNum,
            'transaction_date' => $startDate->toDateString(),
            'transaction_type' => 'capital_introduced',
            'type_flow' => 'inflow',
            'amount' => round($amount, 2),
            'account_id' => 1,
            'related_entity_type' => 'client',
            'related_entity_id' => $client->id,
            'related_loan_id' => $deposit->id,
            'payment_method' => 'cash',
            'notes' => "Fixed Deposit {$depositCode} received from {$client->full_name}",
            'status' => 'posted',
        ]);

        return $deposit;
    }

    private function createNormalInterestRecord(Client $client, array $validated): LoanTaken
    {
        $principal = (float) $validated['amount_given'];
        $rate = (float) $validated['interest_rate'];
        $calcType = $validated['interest_calculation_type'];
        $durVal = isset($validated['duration_value']) && $validated['duration_value'] ? (int) $validated['duration_value'] : 1;
        $durUnit = $validated['duration_unit'] ?? 'months';
        $freq = $validated['interest_payment_frequency'];
        $startDate = Carbon::parse($validated['date_of_giving_money']);

        $maturityDate = !empty($validated['expected_return_date'])
            ? Carbon::parse($validated['expected_return_date'])
            : match ($durUnit) {
                'days' => $startDate->copy()->addDays($durVal),
                'years' => $startDate->copy()->addYears($durVal),
                default => $startDate->copy()->addMonths($durVal),
            };

        $totalInterest = 0;
        if ($calcType === 'monthly') {
            $months = match ($durUnit) {
                'days' => $durVal / 30,
                'years' => $durVal * 12,
                default => $durVal,
            };
            $totalInterest = $principal * ($rate / 100) * $months;
        } elseif ($calcType === 'daily') {
            $days = match ($durUnit) {
                'months' => $durVal * 30,
                'years' => $durVal * 365,
                default => $durVal,
            };
            $totalInterest = $principal * ($rate / 100) * $days;
        } else {
            $years = match ($durUnit) {
                'days' => $durVal / 365,
                'months' => $durVal / 12,
                default => $durVal,
            };
            $totalInterest = $principal * ($rate / 100) * $years;
        }

        $totalInterest = round($totalInterest, 2);
        $totalReturn = round($principal + $totalInterest, 2);

        $nextDueDate = $startDate->copy();
        if ($freq === 'daily') $nextDueDate->addDay();
        elseif ($freq === 'weekly') $nextDueDate->addWeek();
        elseif ($freq === 'monthly') $nextDueDate->addMonth();
        elseif ($freq === 'quarterly') $nextDueDate->addMonths(3);
        elseif ($freq === 'yearly') $nextDueDate->addYear();
        else $nextDueDate = $maturityDate->copy();

        $latestTakenId = LoanTaken::max('id') ?? 0;
        $borrowingCode = 'NI-' . Carbon::now()->format('Ym') . '-' . str_pad($latestTakenId + 1, 4, '0', STR_PAD_LEFT);

        $status = $nextDueDate->lt(Carbon::today()) ? 'overdue' : 'active';

        $loanTaken = LoanTaken::create([
            'borrowing_code' => $borrowingCode,
            'client_id' => $client->id,
            'lender_name' => $client->full_name,
            'lender_type' => 'individual',
            'principal_amount' => round($principal, 2),
            'amount_received' => round($principal, 2),
            'interest_rate' => round($rate, 2),
            'interest_type' => $calcType,
            'return_duration_value' => $durVal,
            'return_duration_unit' => $durUnit,
            'return_method' => $freq,
            'interest_payment_frequency' => $freq,
            'borrowing_date' => $startDate->toDateString(),
            'maturity_date' => $maturityDate->toDateString(),
            'expected_return_date' => !empty($validated['expected_return_date']) ? $validated['expected_return_date'] : $maturityDate->toDateString(),
            'next_due_date' => $nextDueDate->toDateString(),
            'total_interest' => $totalInterest,
            'total_return_amount' => $totalReturn,
            'amount_returned' => 0.00,
            'principal_return_amount' => isset($validated['principal_return_amount']) ? round((float) $validated['principal_return_amount'], 2) : 0.00,
            'interest_paid' => 0.00,
            'pending_interest' => $totalInterest,
            'remaining_amount' => $totalReturn,
            'installment_amount' => $totalInterest > 0 ? round($totalInterest / max(1, $durVal), 2) : round($principal, 2),
            'total_interest_payable' => $totalInterest,
            'total_amount_payable' => $totalReturn,
            'amount_repaid' => 0.00,
            'outstanding_principal' => round($principal, 2),
            'outstanding_interest' => $totalInterest,
            'account_id' => 1,
            'status' => $status,
            'remarks' => $validated['notes'] ?? null,
            'notes' => $validated['notes'] ?? null,
        ]);

        $txNum = 'TXN-' . Carbon::now()->format('Ymd') . '-' . str_pad((Transaction::max('id') ?? 0) + 1, 5, '0', STR_PAD_LEFT);
        Transaction::create([
            'transaction_number' => $txNum,
            'transaction_date' => $startDate->toDateString(),
            'transaction_type' => 'capital_introduced',
            'type_flow' => 'inflow',
            'amount' => round($principal, 2),
            'account_id' => 1,
            'related_entity_type' => 'client',
            'related_entity_id' => $client->id,
            'related_loan_id' => $loanTaken->id,
            'payment_method' => 'cash',
            'notes' => "Normal Interest fund {$borrowingCode} received from {$client->full_name}",
            'status' => 'posted',
        ]);

        return $loanTaken;
    }

    private function createRecurringDepositRecord(Client $client, array $validated, ?int $userId): RecurringDeposit
    {
        $startDate = Carbon::parse($validated['start_date']);
        $maturityDate = Carbon::parse($validated['maturity_date']);
        $initialDeposit = isset($validated['initial_deposit'])
            ? (float) $validated['initial_deposit']
            : (float) $validated['deposit_amount'];

        $latestId = RecurringDeposit::max('id') ?? 0;
        $rdCode = 'RD-' . Carbon::now()->format('Ym') . '-' . str_pad($latestId + 1, 4, '0', STR_PAD_LEFT);
        $status = $maturityDate->lte(Carbon::today()) ? 'matured' : 'active';

        $months = max(1, (int) $startDate->diffInMonths($maturityDate));
        $rate = (float) $validated['interest_rate'];
        $calcType = $validated['interest_calculation_type'] ?? 'yearly';
        $interestEarned = $calcType === 'monthly'
            ? round($initialDeposit * ($rate / 100) * $months, 2)
            : round($initialDeposit * ($rate / 100) * ($months / 12), 2);

        $rd = RecurringDeposit::create([
            'rd_code' => $rdCode,
            'client_id' => $client->id,
            'deposit_amount' => round((float) $validated['deposit_amount'], 2),
            'deposit_frequency' => $validated['deposit_frequency'],
            'interest_rate' => round($rate, 2),
            'interest_calculation_type' => $calcType,
            'start_date' => $startDate->toDateString(),
            'duration_value' => $months,
            'duration_unit' => 'months',
            'maturity_date' => $maturityDate->toDateString(),
            'total_deposited_amount' => round($initialDeposit, 2),
            'total_interest_earned' => $interestEarned,
            'status' => $status,
            'notes' => $validated['notes'] ?? null,
        ]);

        if ($initialDeposit > 0) {
            RecurringDepositTransaction::create([
                'recurring_deposit_id' => $rd->id,
                'client_id' => $client->id,
                'transaction_type' => 'deposit',
                'payment_date' => $startDate->toDateString(),
                'amount' => round($initialDeposit, 2),
                'payment_method' => 'cash',
                'notes' => "Initial RD deposit for {$rdCode}",
                'recorded_by' => $userId,
            ]);

            $txNum = 'TXN-' . Carbon::now()->format('Ymd') . '-' . str_pad((Transaction::max('id') ?? 0) + 1, 5, '0', STR_PAD_LEFT);
            Transaction::create([
                'transaction_number' => $txNum,
                'transaction_date' => $startDate->toDateString(),
                'transaction_type' => 'capital_introduced',
                'type_flow' => 'inflow',
                'amount' => round($initialDeposit, 2),
                'account_id' => 1,
                'related_entity_type' => 'client',
                'related_entity_id' => $client->id,
                'related_loan_id' => $rd->id,
                'payment_method' => 'cash',
                'notes' => "RD {$rdCode} initial deposit from {$client->full_name}",
                'status' => 'posted',
            ]);
        }

        return $rd;
    }

    private function createDailyDepositRecord(Client $client, array $validated, ?int $userId): DailyDeposit
    {
        $startDate = Carbon::parse($validated['start_date'])->toDateString();
        $target = (float) $validated['target_amount'];
        $rate = (float) $validated['interest_rate'];
        $initial = isset($validated['initial_deposit']) ? (float) $validated['initial_deposit'] : 0.0;

        $latestId = DailyDeposit::max('id') ?? 0;
        $ddCode = 'DD-' . Carbon::now()->format('Ym') . '-' . str_pad($latestId + 1, 4, '0', STR_PAD_LEFT);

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
                'payment_method' => 'cash',
                'notes' => "Initial daily deposit for {$ddCode}",
                'recorded_by' => $userId,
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
                    'recorded_by' => $userId,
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
                'payment_method' => 'cash',
                'notes' => "Daily Deposit {$ddCode} initial deposit from {$client->full_name}",
                'status' => 'posted',
            ]);
        }

        return $dd;
    }

    /**
     * Show full client profile with deposits, borrowings, payments and transaction history
     */
    public function show(Client $client): JsonResponse
    {
        $this->syncClientStatuses();

        $client->load([
            'deposits' => fn ($q) => $q->with('transactions')->orderBy('id', 'desc'),
            'depositTransactions' => fn ($q) => $q->with('deposit')->orderBy('payment_date', 'desc')->orderBy('id', 'desc'),
            'recurringDeposits' => fn ($q) => $q->with('transactions')->orderBy('id', 'desc'),
            'recurringDepositTransactions' => fn ($q) => $q->with('recurringDeposit')->orderBy('payment_date', 'desc')->orderBy('id', 'desc'),
            'dailyDeposits' => fn ($q) => $q->with('transactions')->orderBy('id', 'desc'),
            'dailyDepositTransactions' => fn ($q) => $q->with('dailyDeposit')->orderBy('payment_date', 'desc')->orderBy('id', 'desc'),
            'loansTaken' => fn ($q) => $q->with('repayments')->orderBy('id', 'desc'),
            'repayments' => fn ($q) => $q->with('loanTaken')->orderBy('payment_date', 'desc')->orderBy('id', 'desc'),
        ]);

        $transactions = Transaction::where('related_entity_type', 'client')
            ->where('related_entity_id', $client->id)
            ->orderBy('transaction_date', 'desc')
            ->orderBy('id', 'desc')
            ->get();

        if ($client->client_type === 'fixed_deposit') {
            $totalDeposited = (float) $client->deposits->sum('deposit_amount');
            $totalInterestEarned = (float) $client->deposits->sum('total_interest_amount');
            $totalInterestPaid = (float) $client->deposits->sum('interest_paid');
            $remainingPrincipal = (float) $client->deposits->where('status', '!=', 'closed')->sum('remaining_principal');
            $pendingInterest = max(0, $totalInterestEarned - $totalInterestPaid);

            $summary = [
                'client_type' => 'fixed_deposit',
                'total_deposited_or_given' => round($totalDeposited, 2),
                'interest_rate' => $client->interest_rate_display,
                'total_interest_earned_or_paid' => round($totalInterestPaid, 2),
                'total_interest_expected' => round($totalInterestEarned, 2),
                'pending_interest' => round($pendingInterest, 2),
                'remaining_principal' => round($remainingPrincipal, 2),
                'total_amount_payable' => round($remainingPrincipal + $pendingInterest, 2),
                'next_due_date' => $client->next_due_date,
                'status' => $client->calculated_status,
            ];
        } elseif ($client->client_type === 'recurring_deposit') {
            $totalDeposited = (float) $client->recurringDeposits->sum('total_deposited_amount');
            $totalInterestEarned = (float) $client->recurringDeposits->sum('total_interest_earned');

            $summary = [
                'client_type' => 'recurring_deposit',
                'total_deposited_or_given' => round($totalDeposited, 2),
                'interest_rate' => $client->interest_rate_display,
                'total_interest_earned_or_paid' => round($totalInterestEarned, 2),
                'total_interest_expected' => round($totalInterestEarned, 2),
                'pending_interest' => 0,
                'remaining_principal' => round($totalDeposited, 2),
                'total_amount_payable' => round($totalDeposited + $totalInterestEarned, 2),
                'next_due_date' => $client->next_due_date,
                'status' => $client->calculated_status,
            ];
        } elseif ($client->client_type === 'daily_deposit') {
            $totalAccumulated = (float) $client->dailyDeposits->sum('total_accumulated');
            $totalInterest = (float) $client->dailyDeposits->sum('interest_amount');
            $finalAmount = (float) $client->dailyDeposits->sum(fn ($d) => $d->final_amount > 0 ? $d->final_amount : $d->total_accumulated);

            $summary = [
                'client_type' => 'daily_deposit',
                'total_deposited_or_given' => round($totalAccumulated, 2),
                'interest_rate' => $client->interest_rate_display,
                'total_interest_earned_or_paid' => round($totalInterest, 2),
                'total_interest_expected' => round($totalInterest, 2),
                'pending_interest' => 0,
                'remaining_principal' => round($totalAccumulated, 2),
                'total_amount_payable' => round($finalAmount, 2),
                'next_due_date' => $client->next_due_date,
                'status' => $client->calculated_status,
            ];
        } else {
            $totalGiven = (float) $client->loansTaken->sum(fn ($l) => $l->amount_received > 0 ? $l->amount_received : $l->principal_amount);
            $totalInterestExpected = (float) $client->loansTaken->sum(fn ($l) => $l->total_interest > 0 ? $l->total_interest : $l->total_interest_payable);
            $totalInterestPaid = (float) $client->loansTaken->sum('interest_paid');
            $remainingPrincipal = (float) $client->loansTaken->whereIn('status', ['active', 'overdue'])->sum(function ($l) {
                return $l->outstanding_principal > 0 ? $l->outstanding_principal : max(0, ($l->amount_received ?: $l->principal_amount) - $l->principal_return_amount);
            });
            $pendingInterest = max(0, $totalInterestExpected - $totalInterestPaid);

            $summary = [
                'client_type' => 'normal_interest',
                'total_deposited_or_given' => round($totalGiven, 2),
                'interest_rate' => $client->interest_rate_display,
                'total_interest_earned_or_paid' => round($totalInterestPaid, 2),
                'total_interest_expected' => round($totalInterestExpected, 2),
                'pending_interest' => round($pendingInterest, 2),
                'remaining_principal' => round($remainingPrincipal, 2),
                'total_amount_payable' => round($remainingPrincipal + $pendingInterest, 2),
                'next_due_date' => $client->next_due_date,
                'status' => $client->calculated_status,
            ];
        }

        return response()->json([
            'client' => $client,
            'photos' => $client->photos()->get(),
            'deposits' => $client->deposits,
            'deposit_transactions' => $client->depositTransactions,
            'recurring_deposits' => $client->recurringDeposits,
            'recurring_deposit_transactions' => $client->recurringDepositTransactions,
            'daily_deposits' => $client->dailyDeposits,
            'daily_deposit_transactions' => $client->dailyDepositTransactions,
            'loans_taken' => $client->loansTaken,
            'repayments' => $client->repayments,
            'transactions' => $transactions,
            'summary' => $summary,
        ]);
    }

    /**
     * Update client profile without overwriting transaction history
     */
    public function update(Request $request, Client $client): JsonResponse
    {
        $validated = $request->validate([
            'full_name' => 'required|string|max:255',
            'son_of' => 'nullable|string|max:255',
            'daughter_of' => 'nullable|string|max:255',
            'wife_of' => 'nullable|string|max:255',
            'phone' => 'required|string|max:20|unique:clients,phone,' . $client->id,
            'address' => 'nullable|string',
            'remarks' => 'nullable|string',
            'id_proof' => 'nullable|file|mimes:jpg,jpeg,png,pdf|max:5120',
        ]);

        if ($request->hasFile('id_proof')) {
            if ($client->id_proof && Storage::disk('public')->exists($client->id_proof)) {
                Storage::disk('public')->delete($client->id_proof);
            }
            $validated['id_proof'] = $request->file('id_proof')->store('clients/id_proofs', 'public');
        }

        $client->update($validated);

        return response()->json([
            'message' => 'Client updated successfully',
            'client' => $client->fresh(['deposits', 'loansTaken']),
        ]);
    }

    /**
     * Close client account (marks active deposits/loans closed while preserving full history)
     */
    public function closeAccount(Request $request, Client $client): JsonResponse
    {
        DB::beginTransaction();
        try {
            $client->status = 'inactive';
            $client->save();

            if ($client->client_type === 'fixed_deposit') {
                foreach ($client->deposits()->where('status', '!=', 'closed')->get() as $dep) {
                    $dep->status = 'closed';
                    $dep->closed_at = Carbon::now();
                    $dep->save();

                    ClientDepositTransaction::create([
                        'client_deposit_id' => $dep->id,
                        'client_id' => $client->id,
                        'transaction_type' => 'account_closed',
                        'payment_date' => Carbon::today()->toDateString(),
                        'amount' => 0,
                        'principal_component' => 0,
                        'interest_component' => 0,
                        'payment_method' => 'system',
                        'notes' => $request->input('notes', "Account closed for {$dep->deposit_code}"),
                        'recorded_by' => $request->user()?->id,
                    ]);
                }
            } else {
                $client->loansTaken()->whereIn('status', ['active', 'overdue'])->update([
                    'status' => 'closed',
                ]);
            }

            DB::commit();
            return response()->json(['message' => 'Client account closed successfully. All history preserved.']);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to close account: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Delete client
     */
    public function destroy(Client $client): JsonResponse
    {
        DB::beginTransaction();
        try {
            // Delete physical photos from storage
            $photos = EntityPhoto::where('entity_type', 'client')->where('entity_id', $client->id)->get();
            foreach ($photos as $photo) {
                if (Storage::disk('public')->exists($photo->file_path)) {
                    Storage::disk('public')->delete($photo->file_path);
                }
                $photo->delete();
            }
            if ($client->id_proof && Storage::disk('public')->exists($client->id_proof)) {
                Storage::disk('public')->delete($client->id_proof);
            }

            $client->depositTransactions()->delete();
            $client->deposits()->delete();
            $client->recurringDepositTransactions()->delete();
            $client->recurringDeposits()->delete();
            $client->dailyDepositTransactions()->delete();
            $client->dailyDeposits()->delete();
            $client->repayments()->delete();
            $client->loansTaken()->delete();
            $client->delete();

            DB::commit();
            return response()->json(['message' => 'Client deleted successfully']);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to delete client: ' . $e->getMessage()], 500);
        }
    }
}
