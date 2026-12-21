<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use App\Services\AuditService;
use App\Services\FineCalculationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SystemSettingController extends Controller
{
    public function index(): JsonResponse
    {
        $settings = SystemSetting::all();
        return response()->json($settings);
    }

    /**
     * Get fine settings
     */
    public function getFineSettings(): JsonResponse
    {
        $settings = FineCalculationService::getFineSettings();
        return response()->json($settings);
    }

    /**
     * Update fine settings
     */
    public function updateFineSettings(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'fine_enabled' => 'required|boolean',
            'fine_frequency' => 'required|in:daily,weekly,monthly,yearly',
            'fine_amount' => 'required|numeric|min:0',
            'fine_grace_period_days' => 'required|integer|min:0',
            'max_fine_limit' => 'nullable|numeric|min:0',
            'fine_type' => 'required|in:fixed,percentage',
            'fine_percentage' => 'nullable|numeric|min:0',
        ]);

        foreach ($validated as $key => $val) {
            SystemSetting::updateOrCreate(
                ['key' => $key],
                ['value' => is_bool($val) ? ($val ? '1' : '0') : (string) $val]
            );
        }

        // Recalculate all active loan fines with new settings
        FineCalculationService::calculateAllActiveFines();

        AuditService::log('settings', 'update_fine', null, "Updated fine management settings");

        return response()->json([
            'message' => 'Fine settings updated successfully',
            'settings' => FineCalculationService::getFineSettings(),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'settings' => 'required|array',
        ]);

        foreach ($validated['settings'] as $key => $value) {
            SystemSetting::updateOrCreate(
                ['key' => $key],
                ['value' => is_array($value) ? json_encode($value) : $value]
            );
        }

        AuditService::log('settings', 'update', null, "Updated system settings");

        return response()->json([
            'message' => 'Settings saved successfully',
            'settings' => SystemSetting::all(),
        ]);
    }
}
