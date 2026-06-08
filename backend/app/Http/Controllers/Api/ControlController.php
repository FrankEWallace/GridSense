<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Building;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ControlController extends Controller
{
    private const ALLOWED_ACTIONS = ['backup_power', 'pump', 'security'];

    public function execute(Request $request): JsonResponse
    {
        $data = $request->validate([
            'action' => 'required|in:backup_power,pump,security',
            'value' => 'required|boolean',
            'building_id' => 'required|integer|exists:buildings,id',
        ]);

        $building = Building::findOrFail($data['building_id']);
        abort_if($building->user_id !== $request->user()->id, 403, 'Access denied');

        $field = match ($data['action']) {
            'backup_power' => 'backup_power_active',
            'pump' => 'pump_status',
            'security' => 'security_armed',
        };

        $building->update([$field => $data['value']]);

        return response()->json([
            'message' => 'Control action executed successfully',
            'action' => $data['action'],
            'value' => $data['value'],
        ]);
    }
}
