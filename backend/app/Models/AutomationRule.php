<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AutomationRule extends Model
{
    protected $fillable = [
        'building_id', 'name', 'category', 'sensor_type', 'operator', 'threshold',
        'action', 'alert_severity', 'is_enabled', 'cooldown_seconds', 'last_triggered_at',
    ];

    protected $casts = [
        'threshold' => 'float',
        'is_enabled' => 'boolean',
        'cooldown_seconds' => 'integer',
        'last_triggered_at' => 'datetime',
    ];

    public function building(): BelongsTo
    {
        return $this->belongsTo(Building::class);
    }

    public function logs(): HasMany
    {
        return $this->hasMany(AutomationLog::class);
    }

    /**
     * Does the given sensor value satisfy this rule's trigger condition?
     */
    public function matches(float $value): bool
    {
        return match ($this->operator) {
            'lt' => $value < $this->threshold,
            'lte' => $value <= $this->threshold,
            'gt' => $value > $this->threshold,
            'gte' => $value >= $this->threshold,
            'eq' => abs($value - $this->threshold) < 0.0001,
            default => false,
        };
    }

    /**
     * Has the cooldown window elapsed since this rule last fired?
     */
    public function isOffCooldown(): bool
    {
        return $this->last_triggered_at === null
            || $this->last_triggered_at->addSeconds($this->cooldown_seconds)->isPast();
    }
}
