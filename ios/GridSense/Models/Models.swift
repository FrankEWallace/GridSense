import Foundation

// MARK: - Auth

struct LoginRequest: Codable {
    let email: String
    let password: String
}

struct AuthResponse: Codable {
    let token: String
    let user: User
}

struct User: Codable, Identifiable {
    let id: Int
    let name: String
    let email: String
}

// MARK: - Building

struct Building: Codable, Identifiable {
    let id: Int
    let name: String
    let address: String
    let type: BuildingType
    let electricityStatus: SystemStatus
    let waterStatus: SystemStatus
    let securityStatus: SystemStatus
    let activeAlerts: Int

    enum CodingKeys: String, CodingKey {
        case id, name, address, type
        case electricityStatus = "electricity_status"
        case waterStatus = "water_status"
        case securityStatus = "security_status"
        case activeAlerts = "active_alerts"
    }
}

enum BuildingType: String, Codable {
    case hotel, hospital, office, residential, commercial
}

enum SystemStatus: String, Codable {
    case normal, warning, critical, offline
}

// MARK: - Sensor

struct Sensor: Codable, Identifiable {
    let id: Int
    let name: String
    let type: SensorType
    let value: Double
    let unit: String
    let status: SystemStatus
    let lastUpdated: String

    enum CodingKeys: String, CodingKey {
        case id, name, type, value, unit, status
        case lastUpdated = "last_updated"
    }
}

enum SensorType: String, Codable {
    case electricityMeter = "electricity_meter"
    case waterLevel = "water_level"
    case waterFlow = "water_flow"
    case motionSensor = "motion_sensor"
    case doorSensor = "door_sensor"
    case temperature
    case pressure
}

// MARK: - Alert

struct Alert: Codable, Identifiable {
    let id: Int
    let buildingId: Int
    let buildingName: String
    let title: String
    let message: String
    let severity: AlertSeverity
    let category: AlertCategory
    let isAcknowledged: Bool
    let createdAt: String

    enum CodingKeys: String, CodingKey {
        case id, title, message, severity, category
        case buildingId = "building_id"
        case buildingName = "building_name"
        case isAcknowledged = "is_acknowledged"
        case createdAt = "created_at"
    }
}

enum AlertSeverity: String, Codable {
    case low, medium, high, critical
}

enum AlertCategory: String, Codable {
    case electricity, water, security, system
}

// MARK: - Dashboard

struct DashboardData: Codable {
    let building: Building
    let sensors: [Sensor]
    let recentAlerts: [Alert]
    let electricityUsage: Double
    let waterLevel: Int
    let backupPowerActive: Bool
    let pumpStatus: Bool
    let securityArmed: Bool

    enum CodingKeys: String, CodingKey {
        case building, sensors
        case recentAlerts = "recent_alerts"
        case electricityUsage = "electricity_usage"
        case waterLevel = "water_level"
        case backupPowerActive = "backup_power_active"
        case pumpStatus = "pump_status"
        case securityArmed = "security_armed"
    }
}

// MARK: - Sensor Readings

struct SensorReading: Identifiable, Codable {
    let value: Double
    let recordedAt: String

    var id: String { recordedAt }

    enum CodingKeys: String, CodingKey {
        case value
        case recordedAt = "recorded_at"
    }
}

struct SensorReadingsResponse: Codable {
    let sensorId: Int
    let sensorName: String
    let unit: String
    let readings: [SensorReading]

    enum CodingKeys: String, CodingKey {
        case sensorId = "sensor_id"
        case sensorName = "sensor_name"
        case unit
        case readings
    }
}

// MARK: - Control

struct ControlAction: Codable {
    let action: String
    let value: Bool
    let buildingId: Int

    enum CodingKeys: String, CodingKey {
        case action, value
        case buildingId = "building_id"
    }
}

// MARK: - Mock Data

extension DashboardData {
    static var mock: DashboardData {
        DashboardData(
            building: Building(
                id: 1,
                name: "Serena Hotel — Main Block",
                address: "Ohio St, Dar es Salaam",
                type: .hotel,
                electricityStatus: .normal,
                waterStatus: .warning,
                securityStatus: .normal,
                activeAlerts: 2
            ),
            sensors: [
                Sensor(id: 1, name: "Main Grid Feed", type: .electricityMeter, value: 142.5, unit: "kW", status: .normal, lastUpdated: "2 min ago"),
                Sensor(id: 2, name: "Rooftop Tank A", type: .waterLevel, value: 68.0, unit: "%", status: .warning, lastUpdated: "1 min ago"),
                Sensor(id: 3, name: "Main Entrance", type: .motionSensor, value: 1, unit: "", status: .normal, lastUpdated: "Just now"),
                Sensor(id: 4, name: "Generator Output", type: .electricityMeter, value: 0.0, unit: "kW", status: .offline, lastUpdated: "Standby"),
            ],
            recentAlerts: Alert.mocks.prefix(2).map { $0 },
            electricityUsage: 142.5,
            waterLevel: 68,
            backupPowerActive: false,
            pumpStatus: true,
            securityArmed: true
        )
    }
}

extension Alert {
    static var mocks: [Alert] {
        [
            Alert(id: 1, buildingId: 1, buildingName: "Serena Hotel", title: "Low Water Level", message: "Tank A at 68% — consider activating pump", severity: .medium, category: .water, isAcknowledged: false, createdAt: "10 min ago"),
            Alert(id: 2, buildingId: 1, buildingName: "Serena Hotel", title: "Voltage Fluctuation", message: "Phase B showing ±8% fluctuation", severity: .high, category: .electricity, isAcknowledged: false, createdAt: "25 min ago"),
            Alert(id: 3, buildingId: 2, buildingName: "National Hospital", title: "Generator Start Fail", message: "Backup generator failed to start on test cycle", severity: .critical, category: .electricity, isAcknowledged: false, createdAt: "1 hr ago"),
            Alert(id: 4, buildingId: 1, buildingName: "Serena Hotel", title: "Motion After Hours", message: "Unexpected motion detected in Server Room B", severity: .high, category: .security, isAcknowledged: false, createdAt: "2 hrs ago"),
        ]
    }
}

extension Building {
    static var mocks: [Building] {
        [
            Building(id: 1, name: "Serena Hotel — Main Block", address: "Ohio St, Dar es Salaam", type: .hotel, electricityStatus: .normal, waterStatus: .warning, securityStatus: .normal, activeAlerts: 2),
            Building(id: 2, name: "Muhimbili National Hospital", address: "United Nations Rd, DSM", type: .hospital, electricityStatus: .critical, waterStatus: .normal, securityStatus: .normal, activeAlerts: 1),
            Building(id: 3, name: "PPF Tower Office Block", address: "Samora Ave, Dar es Salaam", type: .office, electricityStatus: .normal, waterStatus: .normal, securityStatus: .normal, activeAlerts: 0),
        ]
    }
}
