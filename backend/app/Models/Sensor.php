<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Sensor extends Model
{
    protected $fillable = ['building_id', 'edge_device_id', 'name', 'type', 'unit', 'status', 'current_value', 'is_active'];

    protected $casts = ['is_active' => 'boolean', 'current_value' => 'float'];

    public function building(): BelongsTo
    {
        return $this->belongsTo(Building::class);
    }

    public function edgeDevice(): BelongsTo
    {
        return $this->belongsTo(EdgeDevice::class);
    }

    public function readings(): HasMany
    {
        return $this->hasMany(SensorReading::class);
    }
}
