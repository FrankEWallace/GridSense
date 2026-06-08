<?php

namespace Database\Seeders;

use App\Models\Alert;
use App\Models\Building;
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
    }
}
