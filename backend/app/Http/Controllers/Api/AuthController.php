<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|string',
            'password' => 'required|string',
        ]);

        $loginInput = $request->email;

        // Allow logging in with either email, phone, or username/name
        $user = User::where('email', $loginInput)
            ->orWhere('phone', $loginInput)
            ->orWhere('name', $loginInput)
            ->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Invalid username/email or password credentials.'],
            ]);
        }

        if ($user->status !== 'active') {
            return response()->json([
                'message' => 'Your account is currently inactive or blocked. Please contact the administrator.',
            ], 403);
        }

        $user->last_login_at = now();
        $user->save();

        // Revoke previous tokens
        $user->tokens()->delete();

        $token = $user->createToken('auth-token')->plainTextToken;

        AuditService::log('auth', 'login', (string) $user->id, "User {$user->email} logged in");

        return response()->json([
            'message' => 'Login successful',
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
                'status' => $user->status,
                'avatar' => $user->avatar,
                'custom_permissions' => $user->custom_permissions,
                'client_id' => $user->client_id,
                'customer_id' => $user->customer_id,
                'associate_id' => $user->associate_id,
                'employee_id' => $user->employee_id,
            ],
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
                'status' => $user->status,
                'avatar' => $user->avatar,
                'custom_permissions' => $user->custom_permissions,
                'client_id' => $user->client_id,
                'customer_id' => $user->customer_id,
                'associate_id' => $user->associate_id,
                'employee_id' => $user->employee_id,
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user) {
            $user->currentAccessToken()->delete();
            AuditService::log('auth', 'logout', (string) $user->id, "User {$user->email} logged out");
        }

        return response()->json(['message' => 'Successfully logged out']);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|max:255|unique:users,email,' . $user->id,
            'phone' => 'nullable|string|max:20',
            'current_password' => 'nullable|string',
            'password' => 'nullable|string|min:6|confirmed',
        ]);

        // If user wants to change password
        if (!empty($validated['password'])) {
            if (!empty($request->current_password)) {
                if (!Hash::check($request->current_password, $user->password)) {
                    return response()->json([
                        'message' => 'Current password entered does not match our records.',
                        'errors' => ['current_password' => ['Incorrect current password.']]
                    ], 422);
                }
            }
            $user->password = Hash::make($validated['password']);
        }

        $user->name = $validated['name'];
        $user->email = $validated['email'];
        if (isset($validated['phone'])) {
            $user->phone = $validated['phone'];
        }
        $user->save();

        AuditService::log('auth', 'update_profile', (string) $user->id, "User {$user->email} updated username/email or password credentials");

        return response()->json([
            'message' => 'Username, Email and Profile updated successfully!',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
                'status' => $user->status,
                'avatar' => $user->avatar,
                'custom_permissions' => $user->custom_permissions,
                'client_id' => $user->client_id,
                'customer_id' => $user->customer_id,
                'associate_id' => $user->associate_id,
                'employee_id' => $user->employee_id,
            ],
        ]);
    }

    /**
     * Step 1: Request a 6-digit password reset code
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate([
            'identifier' => 'required|string',
        ]);

        $input = trim($request->identifier);
        $user = User::where('email', $input)
            ->orWhere('phone', $input)
            ->orWhere('name', $input)
            ->first();

        if (!$user) {
            return response()->json([
                'message' => 'No account found with that email, phone, or username.',
            ], 404);
        }

        $otp = (string) random_int(100000, 999999);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $user->email],
            [
                'token' => Hash::make($otp),
                'created_at' => now(),
            ]
        );

        AuditService::log('auth', 'forgot_password', (string) $user->id, "Password reset code requested for {$user->email}");

        return response()->json([
            'message' => 'Reset code generated! Enter the 6-digit code below to set a new password.',
            'email' => $user->email,
            'reset_code' => config('app.debug') ? $otp : null,
        ]);
    }

    /**
     * Step 2: Verify reset code and update password
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $request->validate([
            'identifier' => 'required|string',
            'otp' => 'required|string|size:6',
            'password' => 'required|string|min:6|confirmed',
        ]);

        $input = trim($request->identifier);
        $user = User::where('email', $input)
            ->orWhere('phone', $input)
            ->orWhere('name', $input)
            ->first();

        if (!$user) {
            return response()->json(['message' => 'User account not found.'], 404);
        }

        $record = DB::table('password_reset_tokens')->where('email', $user->email)->first();

        if (!$record || !Hash::check($request->otp, $record->token)) {
            return response()->json(['message' => 'Invalid reset code. Please check and try again.'], 422);
        }

        if ($record->created_at && now()->diffInMinutes($record->created_at) > 15) {
            DB::table('password_reset_tokens')->where('email', $user->email)->delete();
            return response()->json(['message' => 'Reset code has expired. Please request a new one.'], 422);
        }

        $user->password = Hash::make($request->password);
        $user->save();

        DB::table('password_reset_tokens')->where('email', $user->email)->delete();

        AuditService::log('auth', 'reset_password', (string) $user->id, "Password reset completed for {$user->email}");

        return response()->json([
            'message' => 'Password reset successfully! You can now sign in with your new password.',
            'email' => $user->email,
        ]);
    }
}
