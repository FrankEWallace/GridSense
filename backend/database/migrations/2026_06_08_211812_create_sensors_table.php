<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sensors', function (Blueprint $table) {
            $table->id();
            $table->foreignId('building_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->enum('type', ['electricity_meter', 'water_level', 'water_flow', 'motion_sensor', 'door_sensor', 'temperature', 'pressure']);
            $table->string('unit')->default('');
            $table->enum('status', ['normal', 'warning', 'critical', 'offline'])->default('normal');
            $table->decimal('current_value', 10, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sensors');
    }
};
