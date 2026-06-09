export interface User {
  id: number;
  name: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export type BuildingType = 'hotel' | 'hospital' | 'office' | 'residential' | 'commercial';
export type SystemStatus = 'normal' | 'warning' | 'critical' | 'offline';
export type AlertSeverity = 'low' | 'medium' | 'high' | 'critical';
export type AlertCategory = 'electricity' | 'water' | 'security' | 'system';
export type SensorType =
  | 'electricity_meter'
  | 'water_level'
  | 'water_flow'
  | 'motion_sensor'
  | 'door_sensor'
  | 'temperature'
  | 'pressure';

export interface Building {
  id: number;
  name: string;
  address: string;
  type: BuildingType;
  electricity_status: SystemStatus;
  water_status: SystemStatus;
  security_status: SystemStatus;
  active_alerts: number;
}

export interface Sensor {
  id: number;
  name: string;
  type: SensorType;
  value: number;
  unit: string;
  status: SystemStatus;
  last_updated: string;
}

export interface Alert {
  id: number;
  building_id: number;
  building_name: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  category: AlertCategory;
  is_acknowledged: boolean;
  created_at: string;
}

export interface DashboardData {
  building: Building;
  sensors: Sensor[];
  recent_alerts: Alert[];
  electricity_usage: number;
  water_level: number;
  backup_power_active: boolean;
  pump_status: boolean;
  security_armed: boolean;
}

export interface SensorReading {
  value: number;
  recorded_at: string;
}

export interface SensorReadingsResponse {
  sensor_id: number;
  sensor_name: string;
  unit: string;
  readings: SensorReading[];
}

// MARK: - Mock Data

export const MOCK_BUILDING: Building = {
  id: 1,
  name: 'Serena Hotel — Main Block',
  address: 'Ohio St, Dar es Salaam',
  type: 'hotel',
  electricity_status: 'normal',
  water_status: 'warning',
  security_status: 'normal',
  active_alerts: 2,
};

export const MOCK_SENSORS: Sensor[] = [
  {id: 1, name: 'Main Grid Feed', type: 'electricity_meter', value: 142.5, unit: 'kW', status: 'normal', last_updated: '2 min ago'},
  {id: 2, name: 'Rooftop Tank A', type: 'water_level', value: 68.0, unit: '%', status: 'warning', last_updated: '1 min ago'},
  {id: 3, name: 'Main Entrance', type: 'motion_sensor', value: 1, unit: '', status: 'normal', last_updated: 'Just now'},
  {id: 4, name: 'Generator Output', type: 'electricity_meter', value: 0.0, unit: 'kW', status: 'offline', last_updated: 'Standby'},
];

export const MOCK_ALERTS: Alert[] = [
  {id: 1, building_id: 1, building_name: 'Serena Hotel', title: 'Low Water Level', message: 'Tank A at 68% — consider activating pump', severity: 'medium', category: 'water', is_acknowledged: false, created_at: '10 min ago'},
  {id: 2, building_id: 1, building_name: 'Serena Hotel', title: 'Voltage Fluctuation', message: 'Phase B showing ±8% fluctuation', severity: 'high', category: 'electricity', is_acknowledged: false, created_at: '25 min ago'},
  {id: 3, building_id: 2, building_name: 'National Hospital', title: 'Generator Start Fail', message: 'Backup generator failed to start on test cycle', severity: 'critical', category: 'electricity', is_acknowledged: false, created_at: '1 hr ago'},
  {id: 4, building_id: 1, building_name: 'Serena Hotel', title: 'Motion After Hours', message: 'Unexpected motion detected in Server Room B', severity: 'high', category: 'security', is_acknowledged: false, created_at: '2 hrs ago'},
];

export const MOCK_DASHBOARD: DashboardData = {
  building: MOCK_BUILDING,
  sensors: MOCK_SENSORS,
  recent_alerts: MOCK_ALERTS.slice(0, 2),
  electricity_usage: 142.5,
  water_level: 68,
  backup_power_active: false,
  pump_status: true,
  security_armed: true,
};

export const MOCK_BUILDINGS: Building[] = [
  MOCK_BUILDING,
  {id: 2, name: 'Muhimbili National Hospital', address: 'United Nations Rd, DSM', type: 'hospital', electricity_status: 'critical', water_status: 'normal', security_status: 'normal', active_alerts: 1},
  {id: 3, name: 'PPF Tower Office Block', address: 'Samora Ave, Dar es Salaam', type: 'office', electricity_status: 'normal', water_status: 'normal', security_status: 'normal', active_alerts: 0},
];
