<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = User::with(['client', 'customer', 'associate', 'employee']);

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        if ($role = $request->query('role')) {
            $query->where('role', $role);
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $users = $query->orderBy('id', 'desc')->paginate($request->query('per_page', 15));

        return response()->json($users);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:6',
            'phone' => 'nullable|string|max:20',
            'role' => 'required|in:super_admin,manager,accountant,associate,employee,client,customer',
            'status' => 'in:active,inactive,blocked',
            'custom_permissions' => 'nullable|array',
            'client_id' => 'nullable|exists:clients,id',
            'customer_id' => 'nullable|exists:customers,id',
            'associate_id' => 'nullable|exists:associates,id',
            'employee_id' => 'nullable|exists:employees,id',
        ]);

        $validated['password'] = Hash::make($validated['password']);
        $user = User::create($validated);

        AuditService::log('users', 'create', (string) $user->id, "Created user account {$user->email} with role {$user->role}");

        return response()->json([
            'message' => 'User account created successfully',
            'user' => $user->load(['client', 'customer', 'associate', 'employee']),
        ], 201);
    }

    public function show(User $user): JsonResponse
    {
        return response()->json([
            'user' => $user->load(['client', 'customer', 'associate', 'employee']),
        ]);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'email' => 'sometimes|required|email|unique:users,email,' . $user->id,
            'password' => 'nullable|string|min:6',
            'phone' => 'nullable|string|max:20',
            'role' => 'sometimes|required|in:super_admin,manager,accountant,associate,employee,client,customer',
            'status' => 'sometimes|in:active,inactive,blocked',
            'custom_permissions' => 'nullable|array',
            'client_id' => 'nullable|exists:clients,id',
            'customer_id' => 'nullable|exists:customers,id',
            'associate_id' => 'nullable|exists:associates,id',
            'employee_id' => 'nullable|exists:employees,id',
        ]);

        if (!empty($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        } else {
            unset($validated['password']);
        }

        $user->update($validated);

        AuditService::log('users', 'update', (string) $user->id, "Updated user account {$user->email}");

        return response()->json([
            'message' => 'User updated successfully',
            'user' => $user->load(['client', 'customer', 'associate', 'employee']),
        ]);
    }

    public function destroy(User $user): JsonResponse
    {
        if ($user->role === 'super_admin' && User::where('role', 'super_admin')->count() <= 1) {
            return response()->json(['message' => 'Cannot delete the only Super Admin account.'], 422);
        }

        $user->delete();
        AuditService::log('users', 'delete', (string) $user->id, "Deleted user account {$user->email}");

        return response()->json(['message' => 'User account deleted successfully']);
    }
}
