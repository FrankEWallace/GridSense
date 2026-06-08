<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Alert extends Model
{
    protected $fillable = ['building_id', 'title', 'message', 'severity', 'category', 'is_acknowledged', 'acknowledged_at'];

    protected $casts = ['is_acknowledged' => 'boolean', 'acknowledged_at' => 'datetime'];

    public function building(): BelongsTo
    {
        return $this->belongsTo(Building::class);
    }
}
