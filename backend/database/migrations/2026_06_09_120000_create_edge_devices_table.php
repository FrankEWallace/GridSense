<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('edge_devices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('building_id')->constrained()->cascadeOnDelete();
            $table->string('identifier')->unique();
            $table->string('name');
            $table->string('api_key_hash');
            $table->enum('status', ['online', 'offline', 'provisioning'])->default('provisioning');
            $table->string('firmware_version')->nullable();
            $table->timestamp('last_seen_at')->nullable();
            $table->timestamp('last_sync_at')->nullable();
            $table->unsignedBigInteger('last_client_seq')->default(0);
            $table->timestamps();
        });

        // Attribute each sensor to the device that reports it (null = cloud/demo sensor).
        Schema::table('sensors', function (Blueprint $table) {
            $table->foreignId('edge_device_id')->nullable()->after('building_id')
                ->constrained()->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('sensors', function (Blueprint $table) {
            $table->dropConstrainedForeignId('edge_device_id');
        });
        Schema::dropIfExists('edge_devices');
    }
};
