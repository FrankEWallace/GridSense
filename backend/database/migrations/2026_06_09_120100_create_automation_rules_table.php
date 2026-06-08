<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('automation_rules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('building_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->enum('category', ['electricity', 'water', 'security', 'system'])->default('system');
            $table->enum('sensor_type', [
                'electricity_meter', 'water_level', 'water_flow',
                'motion_sensor', 'door_sensor', 'temperature', 'pressure',
            ]);
            $table->enum('operator', ['lt', 'lte', 'gt', 'gte', 'eq']);
            $table->decimal('threshold', 10, 2);
            $table->enum('action', [
                'activate_pump', 'deactivate_pump', 'switch_backup_power',
                'arm_security', 'notify_only',
            ]);
            $table->enum('alert_severity', ['low', 'medium', 'high', 'critical'])->default('medium');
            $table->boolean('is_enabled')->default(true);
            $table->unsignedInteger('cooldown_seconds')->default(300);
            $table->timestamp('last_triggered_at')->nullable();
            $table->timestamps();

            $table->index(['building_id', 'is_enabled']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('automation_rules');
    }
};
