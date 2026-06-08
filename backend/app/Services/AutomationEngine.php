<?php

namespace App\Services;

use App\Models\Alert;
use App\Models\AutomationLog;
use App\Models\AutomationRule;
use App\Models\Building;

/**
 * Evaluates a building's automation rules against current sensor values and
 * applies the resulting actions.
 *
 * In production the *authoritative* evaluator runs on the edge device (offline,
 * in real time — see docs/ARCHITECTURE.md §4.3). This cloud-side mirror runs after
 * telemetry ingest so that demo/simulated buildings with no real edge still produce
 * alerts and actuator changes, and so the cloud can detect threshold breaches the
 * edge may have missed.
 */
class AutomationEngine
{
    /**
     * Run every enabled rule for the building against its sensors' current values.
     *
     * @return array<int, array{rule:string, action:string, outcome:string}> fired rules
     */
    public function evaluate(Building $building, string $source = 'cloud_mirror'): array
    {
        $fired = [];

        $rules = $building->automationRules()->where('is_enabled', true)->get();
        if ($rules->isEmpty()) {
            return $fired;
        }

        // Latest value per sensor type (highest current_value wins on ties; good enough
        // for thresholds — a single grid meter, a single tank, etc.).
        $valuesByType = $building->sensors()
            ->where('is_active', true)
            ->get()
            ->groupBy('type')
            ->map(fn ($group) => (float) $group->max('current_value'));

        foreach ($rules as $rule) {
            if (! $valuesByType->has($rule->sensor_type)) {
                continue;
            }

            $value = $valuesByType[$rule->sensor_type];

            if (! $rule->matches($value)) {
                continue;
            }

            if (! $rule->isOffCooldown()) {
                $this->log($rule, $value, $rule->action, 'skipped_cooldown', $source);
                continue;
            }

            $this->applyAction($building, $rule);
            $this->raiseAlert($building, $rule, $value);
            $this->log($rule, $value, $rule->action, 'executed', $source);

            $rule->forceFill(['last_triggered_at' => now()])->save();

            $fired[] = [
                'rule' => $rule->name,
                'action' => $rule->action,
                'outcome' => 'executed',
            ];
        }

        return $fired;
    }

    private function applyAction(Building $building, AutomationRule $rule): void
    {
        $changes = match ($rule->action) {
            'activate_pump' => ['pump_status' => true],
            'deactivate_pump' => ['pump_status' => false],
            'switch_backup_power' => ['backup_power_active' => true],
            'arm_security' => ['security_armed' => true],
            'notify_only' => [],
            default => [],
        };

        if ($changes !== []) {
            $building->update($changes);
        }
    }

    private function raiseAlert(Building $building, AutomationRule $rule, float $value): void
    {
        $building->alerts()->create([
            'title' => $rule->name,
            'message' => sprintf(
                'Automation "%s" fired: %s %s %s (read %s) → %s',
                $rule->name,
                $rule->sensor_type,
                $rule->operator,
                rtrim(rtrim(number_format($rule->threshold, 2), '0'), '.'),
                rtrim(rtrim(number_format($value, 2), '0'), '.'),
                str_replace('_', ' ', $rule->action),
            ),
            'severity' => $rule->alert_severity,
            'category' => $rule->category,
        ]);
    }

    private function log(AutomationRule $rule, float $value, string $action, string $outcome, string $source): void
    {
        AutomationLog::create([
            'automation_rule_id' => $rule->id,
            'building_id' => $rule->building_id,
            'sensor_value' => $value,
            'action' => $action,
            'outcome' => $outcome,
            'source' => $source,
            'triggered_at' => now(),
        ]);
    }
}
