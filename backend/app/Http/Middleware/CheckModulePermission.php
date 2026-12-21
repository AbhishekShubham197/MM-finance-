<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckModulePermission
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next, string $module, string $action = 'view'): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        if ($user->role === 'super_admin') {
            return $next($request);
        }

        if (!$user->hasPermission($module, $action)) {
            return response()->json([
                'message' => "Access denied. You do not have '{$action}' permission for '{$module}'.",
            ], 403);
        }

        return $next($request);
    }
}
