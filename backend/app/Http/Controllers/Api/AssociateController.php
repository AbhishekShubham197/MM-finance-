<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Associate;
use App\Models\Expense;
use App\Models\Transaction;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AssociateController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Associate::with('user')->withCount('customers');

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                  ->orWhere('associate_code', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $associates = $query->orderBy('id', 'desc')->paginate($request->query('per_page', 15));

        return response()->json($associates);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'full_name' => 'required|string|max:255',
            'phone' => 'nullable|string|max:20',
            'email' => 'nullable|email|max:255',
            'address' => 'nullable|string',
            'joining_date' => 'nullable|date',
            'commission_type' => 'in:fixed,percentage_principal,percentage_interest,custom',
            'commission_rate' => 'required|numeric|min:0',
            'status' => 'in:active,inactive',
            'notes' => 'nullable|string',

            // Optional login
            'create_user_account' => 'nullable|boolean',
            'login_password' => 'nullable|string|min:6|required_if:create_user_account,true',
        ]);

        $latestId = Associate::max('id') ?? 0;
        $validated['associate_code'] = 'ASC-' . str_pad($latestId + 1, 4, '0', STR_PAD_LEFT);
        $validated['joining_date'] = $validated['joining_date'] ?? now()->toDateString();

        $associate = Associate::create($validated);

        if (!empty($validated['create_user_account']) && !empty($validated['email'])) {
            User::create([
                'name' => $associate->full_name,
                'email' => $associate->email,
                'password' => Hash::make($validated['login_password']),
                'phone' => $associate->phone,
                'role' => 'associate',
                'status' => 'active',
                'associate_id' => $associate->id,
            ]);
        }

        AuditService::log('associates', 'create', (string) $associate->id, "Created associate {$associate->full_name} ({$associate->associate_code})");

        return response()->json([
            'message' => 'Associate created successfully',
            'associate' => $associate->load('user'),
        ], 201);
    }

    public function show(Associate $associate): JsonResponse
    {
        $associate->load([
            'user',
            'customers.loansGiven',
            'expenses',
        ]);

        return response()->json([
            'associate' => $associate,
        ]);
    }

    public function update(Request $request, Associate $associate): JsonResponse
    {
        $validated = $request->validate([
            'full_name' => 'sometimes|required|string|max:255',
            'phone' => 'nullable|string|max:20',
            'email' => 'nullable|email|max:255',
            'address' => 'nullable|string',
            'joining_date' => 'nullable|date',
            'commission_type' => 'in:fixed,percentage_principal,percentage_interest,custom',
            'commission_rate' => 'sometimes|required|numeric|min:0',
            'status' => 'in:active,inactive',
            'notes' => 'nullable|string',
        ]);

        $associate->update($validated);
        AuditService::log('associates', 'update', (string) $associate->id, "Updated associate {$associate->full_name}");

        return response()->json([
            'message' => 'Associate updated successfully',
            'associate' => $associate->load('user'),
        ]);
    }

    public function destroy(Associate $associate): JsonResponse
    {
        $associate->delete();
        AuditService::log('associates', 'delete', (string) $associate->id, "Deleted associate {$associate->full_name}");

        return response()->json(['message' => 'Associate deleted successfully']);
    }

    /**
     * Pay commission to associate (deducts account, logs expense & transaction)
     */
    public function payCommission(Request $request, Associate $associate): JsonResponse
    {
        $validated = $request->validate([
            'amount' => 'required|numeric|min:0.01',
            'account_id' => 'required|exists:accounts,id',
            'payment_method' => 'required|in:cash,bank_transfer,upi,cheque,other',
            'payment_date' => 'required|date',
            'reference_number' => 'nullable|string|max:100',
            'description' => 'nullable|string',
        ]);

        $account = Account::findOrFail($validated['account_id']);
        if ($account->current_balance < $validated['amount']) {
            return response()->json([
                'message' => "Insufficient balance in {$account->account_name}. Available: {$account->current_balance}",
            ], 422);
        }

        DB::beginTransaction();
        try {
            // Deduct account balance
            $account->current_balance -= $validated['amount'];
            $account->save();

            // Record Expense
            $expId = Expense::max('id') ?? 0;
            $expense = Expense::create([
                'expense_code' => 'EXP-' . str_pad($expId + 1, 4, '0', STR_PAD_LEFT),
                'category' => 'commissions',
                'expense_date' => $validated['payment_date'],
                'amount' => $validated['amount'],
                'account_id' => $account->id,
                'payment_method' => $validated['payment_method'],
                'description' => $validated['description'] ?? "Commission payment to associate {$associate->full_name} ({$associate->associate_code})",
                'associate_id' => $associate->id,
                'created_by' => $request->user()?->id,
                'approved_by' => $request->user()?->id,
                'status' => 'paid',
            ]);

            // Update associate balances
            $associate->commission_paid += $validated['amount'];
            $associate->commission_outstanding = max(0, $associate->commission_payable - $associate->commission_paid);
            $associate->save();

            // Record in Transactions Ledger
            $txnId = Transaction::max('id') ?? 0;
            Transaction::create([
                'transaction_number' => 'TXN-' . date('Ym') . '-' . str_pad($txnId + 1, 4, '0', STR_PAD_LEFT),
                'transaction_date' => $validated['payment_date'],
                'transaction_type' => 'associate_commission',
                'type_flow' => 'outflow',
                'amount' => $validated['amount'],
                'account_id' => $account->id,
                'related_entity_type' => 'associate',
                'related_entity_id' => $associate->id,
                'payment_method' => $validated['payment_method'],
                'reference_number' => $validated['reference_number'],
                'notes' => "Commission paid to {$associate->full_name}",
                'created_by' => $request->user()?->id,
                'approved_by' => $request->user()?->id,
                'status' => 'posted',
            ]);

            DB::commit();

            AuditService::log('associates', 'commission_payout', (string) $associate->id, "Paid commission of {$validated['amount']} to {$associate->full_name}");

            return response()->json([
                'message' => 'Commission paid successfully',
                'associate' => $associate->fresh(),
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to pay commission: ' . $e->getMessage()], 500);
        }
    }
}
