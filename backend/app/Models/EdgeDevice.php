<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class EdgeDevice extends Model
{
    protected $fillable = [
        'building_id', 'identifier', 'name', 'api_key_hash',
        'status', 'firmware_version', 'last_seen_at', 'last_sync_at', 'last_client_seq',
    ];

    protected $hidden = ['api_key_hash'];

    protected $casts = [
        'last_seen_at' => 'datetime',
        'last_sync_at' => 'datetime',
        'last_client_seq' => 'integer',
    ];

    public function building(): BelongsTo
    {
        return $this->belongsTo(Building::class);
    }

    public function sensors(): HasMany
    {
        return $this->hasMany(Sensor::class);
    }
}
