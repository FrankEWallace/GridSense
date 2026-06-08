<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Building;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BuildingController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $buildings = $request->user()
            ->buildings()
            ->withCount(['alerts as active_alerts' => fn ($q) => $q->where('is_acknowledged', false)])
            ->get();

        return response()->json($buildings);
    }

    public function show(Request $request, Building $building): JsonResponse
    {
        $this->authorizeBuilding($request, $building);

        $building->loadCount(['alerts as active_alerts' => fn ($q) => $q->where('is_acknowledged', false)]);

        return response()->json($building);
    }

    public function dashboard(Request $request, Building $building): JsonResponse
    {
        $this->authorizeBuilding($request, $building);

        $building->loadCount(['alerts as active_alerts' => fn ($q) => $q->where('is_acknowledged', false)]);
        $sensors = $building->sensors()->where('is_active', true)->get()->map(fn ($s) => [
            'id' => $s->id,
            'name' => $s->name,
            'type' => $s->type,
            'value' => $s->current_value,
            'unit' => $s->unit,
            'status' => $s->status,
            'last_updated' => $s->updated_at->diffForHumans(),
        ]);

        $recentAlerts = $building->alerts()
            ->where('is_acknowledged', false)
            ->latest()
            ->take(5)
            ->get()
            ->map(fn ($a) => [
                'id' => $a->id,
                'building_id' => $building->id,
                'building_name' => $building->name,
                'title' => $a->title,
                'message' => $a->message,
                'severity' => $a->severity,
                'category' => $a->category,
                'is_acknowledged' => $a->is_acknowledged,
                'created_at' => $a->created_at->diffForHumans(),
            ]);

        $electricitySensor = $building->sensors()->where('type', 'electricity_meter')->where('is_active', true)->first();

        return response()->json([
            'building' => $building,
            'sensors' => $sensors,
            'recent_alerts' => $recentAlerts,
            'electricity_usage' => $electricitySensor?->current_value ?? 0,
            'water_level' => (int) ($building->sensors()->where('type', 'water_level')->where('is_active', true)->first()?->current_value ?? 0),
            'backup_power_active' => $building->backup_power_active,
            'pump_status' => $building->pump_status,
            'security_armed' => $building->security_armed,
        ]);
    }

    private function authorizeBuilding(Request $request, Building $building): void
    {
        abort_if($building->user_id !== $request->user()->id, 403, 'Access denied');
    }
}
