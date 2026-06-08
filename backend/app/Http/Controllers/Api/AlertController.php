<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Alert;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AlertController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $buildingIds = $request->user()->buildings()->pluck('id');

        $alerts = Alert::whereIn('building_id', $buildingIds)
            ->where('is_acknowledged', false)
            ->with('building:id,name')
            ->latest()
            ->get()
            ->map(fn ($a) => [
                'id' => $a->id,
                'building_id' => $a->building_id,
                'building_name' => $a->building->name,
                'title' => $a->title,
                'message' => $a->message,
                'severity' => $a->severity,
                'category' => $a->category,
                'is_acknowledged' => $a->is_acknowledged,
                'created_at' => $a->created_at->diffForHumans(),
            ]);

        return response()->json($alerts);
    }

    public function acknowledge(Request $request, Alert $alert): JsonResponse
    {
        $buildingIds = $request->user()->buildings()->pluck('id');
        abort_if(! $buildingIds->contains($alert->building_id), 403, 'Access denied');

        $alert->update([
            'is_acknowledged' => true,
            'acknowledged_at' => now(),
        ]);

        return response()->json(['message' => 'Alert acknowledged']);
    }
}
