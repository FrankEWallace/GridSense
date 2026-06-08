<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('automation_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('automation_rule_id')->constrained()->cascadeOnDelete();
            $table->foreignId('building_id')->constrained()->cascadeOnDelete();
            $table->decimal('sensor_value', 10, 2);
            $table->string('action');
            $table->enum('outcome', ['executed', 'skipped_cooldown', 'failed'])->default('executed');
            $table->enum('source', ['edge', 'cloud_mirror'])->default('cloud_mirror');
            $table->timestamp('triggered_at')->useCurrent();

            $table->index(['building_id', 'triggered_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('automation_logs');
    }
};
