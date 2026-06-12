<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EdgeDevice;
use App\Models\Sensor;
use App\Services\AutomationEngine;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Edge ↔ cloud telemetry sync. See docs/EDGE_SYNC.md for the full contract.
 *
 * A single POST /api/edge/sync call:
 *   • uploads buffered readings + locally-raised alerts from the edge device
 *   • is idempotent on (device, client_seq) so re-sent batches never double-count
 *   • runs the cloud-mirror automation engine over the freshly ingested values
 *   • downloads the current rule set (+ config) for the edge to apply
 *
 * The device is resolved & authenticated by the `edge.auth` middleware.
 */
class EdgeController extends Controller
{
    public function sync(Request $request, AutomationEngine $automation): JsonResponse
    {
        /** @var EdgeDevice $device */
        $device = $request->attributes->get('edge_device');
        $building = $device->building;

        $data = $request->validate([
            'device_time' => 'sometimes|date',
            'firmware_version' => 'sometimes|string|max:50',
            'readings' => 'sometimes|array',
            'readings.*.client_seq' => 'required_with:readings|integer|min:1',
            'readings.*.sensor_ref' => 'required_with:readings|string',
            'readings.*.value' => 'required_with:readings|numeric',
            'readings.*.recorded_at' => 'required_with:readings|date',
            'events' => 'sometimes|array',
            'events.*.client_seq' => 'required_with:events|integer|min:1',
            'events.*.category' => 'required_with:events|in:electricity,water,security,system',
            'events.*.severity' => 'required_with:events|in:low,medium,high,critical',
            'events.*.title' => 'required_with:events|string|max:255',
            'events.*.message' => 'required_with:events|string',
            'events.*.recorded_at' => 'required_with:events|date',
        ]);

        $highWater = $device->last_client_seq;
        $accepted = 0;
        $rejected = [];

        DB::transaction(function () use ($device, $building, $data, &$highWater, &$accepted, &$rejected) {
            // Map this building's sensors by a slug of their name for ref resolution.
            $sensorsByRef = $building->sensors()->get()
                ->keyBy(fn (Sensor $s) => Str::slug($s->name));

            foreach ($data['readings'] ?? [] as $r) {
                if ($r['client_seq'] <= $device->last_client_seq) {
                    continue; // already ingested — idempotent skip
                }

                $sensor = $sensorsByRef->get(Str::slug($r['sensor_ref']));
                if (! $sensor) {
                    $rejected[] = ['client_seq' => $r['client_seq'], 'reason' => 'unknown sensor_ref'];
                    $highWater = max($highWater, $r['client_seq']);
                    continue;
                }

                $sensor->readings()->create([
                    'value' => $r['value'],
                    'recorded_at' => $r['recorded_at'],
                ]);

                $sensor->forceFill([
                    'current_value' => $r['value'],
                    'edge_device_id' => $device->id,
                    'updated_at' => now(),
                ])->save();

                $highWater = max($highWater, $r['client_seq']);
                $accepted++;
            }

            foreach ($data['events'] ?? [] as $e) {
                if ($e['client_seq'] <= $device->last_client_seq) {
                    continue;
                }

                $building->alerts()->create([
                    'title' => $e['title'],
                    'message' => $e['message'],
                    'severity' => $e['severity'],
                    'category' => $e['category'],
                ]);

                $highWater = max($highWater, $e['client_seq']);
                $accepted++;
            }

            $device->forceFill([
                'last_client_seq' => $highWater,
                'last_sync_at' => now(),
                'status' => 'online',
                'firmware_version' => $data['firmware_version'] ?? $device->firmware_version,
            ])->save();
        });

        // Cloud-mirror automation pass over the freshly updated sensor values.
        $fired = $automation->evaluate($building->fresh(), 'cloud_mirror');

        $status = $rejected === [] ? 200 : 207;

        return response()->json([
            'accepted_through_seq' => $highWater,
            'accepted_count' => $accepted,
            'rejected' => $rejected,
            'automation_fired' => $fired,
            'commands' => [], // remote-control queue: see docs/EDGE_SYNC.md §5 (Phase 1.5)
            'rules' => $this->buildRulesPayload($building),
            'config' => ['sync_interval_seconds' => 30],
            'server_time' => now()->toIso8601String(),
        ], $status);
    }

    public function rules(Request $request): JsonResponse
    {
        /** @var \App\Models\EdgeDevice $device */
        $device = $request->attributes->get('edge_device');
        $building = $device->building;

        return response()->json([
            'building_id' => $building->id,
            'rules' => $this->buildRulesPayload($building),
            'config' => ['sync_interval_seconds' => 30],
            'server_time' => now()->toIso8601String(),
        ]);
    }

    private function buildRulesPayload($building): array
    {
        return $building->automationRules()->where('is_enabled', true)->get()->map(fn ($rule) => [
            'id' => $rule->id,
            'sensor_type' => $rule->sensor_type,
            'operator' => $rule->operator,
            'threshold' => $rule->threshold,
            'action' => $rule->action,
            'cooldown_seconds' => $rule->cooldown_seconds,
        ])->all();
    }
}
