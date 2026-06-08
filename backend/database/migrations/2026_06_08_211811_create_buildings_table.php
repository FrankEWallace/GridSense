<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('buildings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('address');
            $table->enum('type', ['hotel', 'hospital', 'office', 'residential', 'commercial'])->default('office');
            $table->enum('electricity_status', ['normal', 'warning', 'critical', 'offline'])->default('normal');
            $table->enum('water_status', ['normal', 'warning', 'critical', 'offline'])->default('normal');
            $table->enum('security_status', ['normal', 'warning', 'critical', 'offline'])->default('normal');
            $table->boolean('backup_power_active')->default(false);
            $table->boolean('pump_status')->default(false);
            $table->boolean('security_armed')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('buildings');
    }
};
