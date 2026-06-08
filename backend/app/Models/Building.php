<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Building extends Model
{
    protected $fillable = [
        'user_id', 'name', 'address', 'type',
        'electricity_status', 'water_status', 'security_status',
        'backup_power_active', 'pump_status', 'security_armed',
    ];

    protected $casts = [
        'backup_power_active' => 'boolean',
        'pump_status' => 'boolean',
        'security_armed' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function sensors(): HasMany
    {
        return $this->hasMany(Sensor::class);
    }

    public function alerts(): HasMany
    {
        return $this->hasMany(Alert::class);
    }

    public function edgeDevice(): HasOne
    {
        return $this->hasOne(EdgeDevice::class);
    }

    public function automationRules(): HasMany
    {
        return $this->hasMany(AutomationRule::class);
    }

    public function getActiveAlertsAttribute(): int
    {
        return $this->alerts()->where('is_acknowledged', false)->count();
    }
}
