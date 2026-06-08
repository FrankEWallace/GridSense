<?php

namespace Database\Seeders;

use App\Models\Alert;
use App\Models\AutomationRule;
use App\Models\Building;
use App\Models\EdgeDevice;
use App\Models\Sensor;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $user = User::factory()->create([
            'name' => 'Admin User',
            'email' => 'admin@gridsense.co.tz',
            'password' => Hash::make('password'),
        ]);

        $hotel = Building::create([
            'user_id' => $user->id,
            'name' => 'Serena Hotel — Main Block',
            'address' => 'Ohio St, Dar es Salaam',
            'type' => 'hotel',
            'electricity_status' => 'normal',
            'water_status' => 'warning',
            'security_status' => 'normal',
            'backup_power_active' => false,
            'pump_status' => true,
            'security_armed' => true,
        ]);

        $hospital = Building::create([
            'user_id' => $user->id,
            'name' => 'Muhimbili National Hospital',
            'address' => 'United Nations Rd, Dar es Salaam',
            'type' => 'hospital',
            'electricity_status' => 'critical',
            'water_status' => 'normal',
            'security_status' => 'normal',
            'backup_power_active' => true,
            'pump_status' => false,
            'security_armed' => true,
        ]);

        // Hotel sensors
        Sensor::create(['building_id' => $hotel->id, 'name' => 'Main Grid Feed', 'type' => 'electricity_meter', 'unit' => 'kW', 'status' => 'normal', 'current_value' => 142.5]);
        Sensor::create(['building_id' => $hotel->id, 'name' => 'Rooftop Tank A', 'type' => 'water_level', 'unit' => '%', 'status' => 'warning', 'current_value' => 68.0]);
        Sensor::create(['building_id' => $hotel->id, 'name' => 'Main Entrance', 'type' => 'motion_sensor', 'unit' => '', 'status' => 'normal', 'current_value' => 1]);
        Sensor::create(['building_id' => $hotel->id, 'name' => 'Generator Output', 'type' => 'electricity_meter', 'unit' => 'kW', 'status' => 'offline', 'current_value' => 0]);

        // Hospital sensors
        Sensor::create(['building_id' => $hospital->id, 'name' => 'Main Grid', 'type' => 'electricity_meter', 'unit' => 'kW', 'status' => 'critical', 'current_value' => 0]);
        Sensor::create(['building_id' => $hospital->id, 'name' => 'Generator', 'type' => 'electricity_meter', 'unit' => 'kW', 'status' => 'normal', 'current_value' => 85.0]);
        Sensor::create(['building_id' => $hospital->id, 'name' => 'Water Tank', 'type' => 'water_level', 'unit' => '%', 'status' => 'normal', 'current_value' => 91.0]);

        // Hotel alerts
        Alert::create(['building_id' => $hotel->id, 'title' => 'Low Water Level', 'message' => 'Tank A at 68% — consider activating pump', 'severity' => 'medium', 'category' => 'water']);
        Alert::create(['building_id' => $hotel->id, 'title' => 'Voltage Fluctuation', 'message' => 'Phase B showing ±8% fluctuation from nominal', 'severity' => 'high', 'category' => 'electricity']);

        // Hospital alerts
        Alert::create(['building_id' => $hospital->id, 'title' => 'Grid Power Lost', 'message' => 'TANESCO grid supply interrupted — running on generator', 'severity' => 'critical', 'category' => 'electricity']);

        // Edge devices — one gateway per building. The device key is shown ONCE here;
        // only its hash is stored. Use it in the X-Device-Key header for POST /api/edge/sync.
        $hotelKey = 'gridsense-demo-key-hotel';
        $hospitalKey = 'gridsense-demo-key-hospital';

        EdgeDevice::create([
            'building_id' => $hotel->id,
            'identifier' => 'gs-edge-0001',
            'name' => 'Serena Main Block Gateway',
            'api_key_hash' => Hash::make($hotelKey),
            'status' => 'online',
            'firmware_version' => '1.0.0',
        ]);

        EdgeDevice::create([
            'building_id' => $hospital->id,
            'identifier' => 'gs-edge-0002',
            'name' => 'Muhimbili Gateway',
            'api_key_hash' => Hash::make($hospitalKey),
            'status' => 'online',
            'firmware_version' => '1.0.0',
        ]);

        // Automation rules — evaluated on the edge in production; mirrored in the cloud.
        AutomationRule::create([
            'building_id' => $hotel->id, 'name' => 'Low tank → start pump',
            'category' => 'water', 'sensor_type' => 'water_level',
            'operator' => 'lt', 'threshold' => 50, 'action' => 'activate_pump',
            'alert_severity' => 'medium', 'cooldown_seconds' => 300,
        ]);
        AutomationRule::create([
            'building_id' => $hotel->id, 'name' => 'Grid lost → switch to generator',
            'category' => 'electricity', 'sensor_type' => 'electricity_meter',
            'operator' => 'eq', 'threshold' => 0, 'action' => 'switch_backup_power',
            'alert_severity' => 'critical', 'cooldown_seconds' => 60,
        ]);
        AutomationRule::create([
            'building_id' => $hospital->id, 'name' => 'Grid lost → switch to generator',
            'category' => 'electricity', 'sensor_type' => 'electricity_meter',
            'operator' => 'eq', 'threshold' => 0, 'action' => 'switch_backup_power',
            'alert_severity' => 'critical', 'cooldown_seconds' => 60,
        ]);

        $this->command->newLine();
        $this->command->info('Edge device demo keys (X-Device-Key header):');
        $this->command->line("  gs-edge-0001  →  {$hotelKey}");
        $this->command->line("  gs-edge-0002  →  {$hospitalKey}");
    }
}
