<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Employee;
use App\Models\Expense;
use App\Models\Transaction;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class EmployeeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Employee::with('user')->withCount('customers');

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                  ->orWhere('employee_code', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%")
                  ->orWhere('designation', 'like', "%{$search}%");
            });
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $employees = $query->orderBy('id', 'desc')->paginate($request->query('per_page', 15));

        return response()->json($employees);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'full_name' => 'required|string|max:255',
            'phone' => 'nullable|string|max:20',
            'email' => 'nullable|email|max:255',
            'address' => 'nullable|string',
            'designation' => 'nullable|string|max:100',
            'department' => 'nullable|string|max:100',
            'joining_date' => 'nullable|date',
            'salary' => 'required|numeric|min:0',
            'payment_frequency' => 'in:monthly,bi_weekly,weekly',
            'assigned_branch' => 'nullable|string|max:100',
            'status' => 'in:active,inactive',
            'notes' => 'nullable|string',

            // Optional login
            'create_user_account' => 'nullable|boolean',
            'login_password' => 'nullable|string|min:6|required_if:create_user_account,true',
            'role' => 'nullable|in:employee,manager,accountant',
        ]);

        $latestId = Employee::max('id') ?? 0;
        $validated['employee_code'] = 'EMP-' . str_pad($latestId + 1, 4, '0', STR_PAD_LEFT);
        $validated['joining_date'] = $validated['joining_date'] ?? now()->toDateString();

        $employee = Employee::create($validated);

        if (!empty($validated['create_user_account']) && !empty($validated['email'])) {
            User::create([
                'name' => $employee->full_name,
                'email' => $employee->email,
                'password' => Hash::make($validated['login_password']),
                'phone' => $employee->phone,
                'role' => $validated['role'] ?? 'employee',
                'status' => 'active',
                'employee_id' => $employee->id,
            ]);
        }

        AuditService::log('employees', 'create', (string) $employee->id, "Created employee {$employee->full_name} ({$employee->employee_code})");

        return response()->json([
            'message' => 'Employee registered successfully',
            'employee' => $employee->load('user'),
        ], 201);
    }

    public function show(Employee $employee): JsonResponse
    {
        $employee->load([
            'user',
            'customers',
            'expenses',
        ]);

        return response()->json([
            'employee' => $employee,
        ]);
    }

    public function update(Request $request, Employee $employee): JsonResponse
    {
        $validated = $request->validate([
            'full_name' => 'sometimes|required|string|max:255',
            'phone' => 'nullable|string|max:20',
            'email' => 'nullable|email|max:255',
            'address' => 'nullable|string',
            'designation' => 'nullable|string|max:100',
            'department' => 'nullable|string|max:100',
            'joining_date' => 'nullable|date',
            'salary' => 'sometimes|required|numeric|min:0',
            'payment_frequency' => 'in:monthly,bi_weekly,weekly',
            'assigned_branch' => 'nullable|string|max:100',
            'status' => 'in:active,inactive',
            'notes' => 'nullable|string',
        ]);

        $employee->update($validated);
        AuditService::log('employees', 'update', (string) $employee->id, "Updated employee {$employee->full_name}");

        return response()->json([
            'message' => 'Employee updated successfully',
            'employee' => $employee->load('user'),
        ]);
    }

    public function destroy(Employee $employee): JsonResponse
    {
        $employee->delete();
        AuditService::log('employees', 'delete', (string) $employee->id, "Deleted employee {$employee->full_name}");

        return response()->json(['message' => 'Employee deleted successfully']);
    }

    /**
     * Record salary payment (prevents double counting, creates Expense & Transaction)
     */
    public function paySalary(Request $request, Employee $employee): JsonResponse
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
                'message' => "Insufficient funds in {$account->account_name}. Balance: {$account->current_balance}",
            ], 422);
        }

        DB::beginTransaction();
        try {
            $account->current_balance -= $validated['amount'];
            $account->save();

            // Record single expense for salary
            $expId = Expense::max('id') ?? 0;
            $expense = Expense::create([
                'expense_code' => 'EXP-' . str_pad($expId + 1, 4, '0', STR_PAD_LEFT),
                'category' => 'salaries',
                'expense_date' => $validated['payment_date'],
                'amount' => $validated['amount'],
                'account_id' => $account->id,
                'payment_method' => $validated['payment_method'],
                'description' => $validated['description'] ?? "Salary payout to {$employee->full_name} ({$employee->employee_code})",
                'employee_id' => $employee->id,
                'created_by' => $request->user()?->id,
                'approved_by' => $request->user()?->id,
                'status' => 'paid',
            ]);

            // Ledger transaction
            $txnId = Transaction::max('id') ?? 0;
            Transaction::create([
                'transaction_number' => 'TXN-' . date('Ym') . '-' . str_pad($txnId + 1, 4, '0', STR_PAD_LEFT),
                'transaction_date' => $validated['payment_date'],
                'transaction_type' => 'salary_payment',
                'type_flow' => 'outflow',
                'amount' => $validated['amount'],
                'account_id' => $account->id,
                'related_entity_type' => 'employee',
                'related_entity_id' => $employee->id,
                'payment_method' => $validated['payment_method'],
                'reference_number' => $validated['reference_number'],
                'notes' => "Salary payment to {$employee->full_name}",
                'created_by' => $request->user()?->id,
                'approved_by' => $request->user()?->id,
                'status' => 'posted',
            ]);

            DB::commit();

            AuditService::log('employees', 'salary_payout', (string) $employee->id, "Paid salary of {$validated['amount']} to {$employee->full_name}");

            return response()->json([
                'message' => 'Salary payment recorded successfully',
                'expense' => $expense,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to process salary: ' . $e->getMessage()], 500);
        }
    }
}
