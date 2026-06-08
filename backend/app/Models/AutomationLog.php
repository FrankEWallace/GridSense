<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AutomationLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'automation_rule_id', 'building_id', 'sensor_value',
        'action', 'outcome', 'source', 'triggered_at',
    ];

    protected $casts = [
        'sensor_value' => 'float',
        'triggered_at' => 'datetime',
    ];

    public function rule(): BelongsTo
    {
        return $this->belongsTo(AutomationRule::class, 'automation_rule_id');
    }

    public function building(): BelongsTo
    {
        return $this->belongsTo(Building::class);
    }
}
