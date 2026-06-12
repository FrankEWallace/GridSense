import Foundation
import SwiftUI

@MainActor
final class DashboardViewModel: ObservableObject {
    @Published var dashboardData: DashboardData?
    @Published var isLoading = false
    @Published var errorMessage: String?
    @Published var selectedBuildingId = 1
    @Published var buildings: [Building] = []

    func loadBuildings() async {
        do {
            buildings = try await APIService.shared.getBuildings()
        } catch {
            buildings = Building.mocks
        }
    }

    func loadDashboard() async {
        isLoading = true
        errorMessage = nil
        do {
            dashboardData = try await APIService.shared.getDashboard(buildingId: selectedBuildingId)
        } catch {
            dashboardData = .mock
        }
        isLoading = false
    }

    func selectBuilding(id: Int) async {
        selectedBuildingId = id
        await loadDashboard()
    }

    func executeControl(action: String, value: Bool) async {
        do {
            try await APIService.shared.executeControl(action: action, value: value, buildingId: selectedBuildingId)
            await loadDashboard()
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}

// MARK: - Building Detail

@MainActor
final class BuildingDetailViewModel: ObservableObject {
    @Published var data: DashboardData?
    @Published var isLoading = false

    func load(buildingId: Int) async {
        isLoading = true
        do {
            data = try await APIService.shared.getDashboard(buildingId: buildingId)
        } catch {
            data = .mock
        }
        isLoading = false
    }
}

// MARK: - Sensor Readings

struct ChartPoint: Identifiable {
    let id: String
    let date: Date
    let value: Double
}

@MainActor
final class SensorReadingsViewModel: ObservableObject {
    @Published var chartPoints: [ChartPoint] = []
    @Published var unit: String = ""
    @Published var sensorName: String = ""
    @Published var isLoading = false

    func load(buildingId: Int, sensorId: Int) async {
        isLoading = true
        do {
            let resp = try await APIService.shared.getSensorReadings(buildingId: buildingId, sensorId: sensorId)
            unit = resp.unit
            sensorName = resp.sensorName
            chartPoints = parse(resp.readings)
        } catch {}
        isLoading = false
    }

    private static let isoFull: ISO8601DateFormatter = {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return f
    }()

    private static let isoBasic: ISO8601DateFormatter = {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime]
        return f
    }()

    private func parse(_ readings: [SensorReading]) -> [ChartPoint] {
        readings.compactMap { r in
            let date = Self.isoFull.date(from: r.recordedAt) ?? Self.isoBasic.date(from: r.recordedAt)
            guard let date else { return nil }
            return ChartPoint(id: r.recordedAt, date: date, value: r.value)
        }.sorted { $0.date < $1.date }
    }

    var minValue: Double { chartPoints.map(\.value).min() ?? 0 }
    var maxValue: Double { chartPoints.map(\.value).max() ?? 0 }
    var avgValue: Double {
        chartPoints.isEmpty ? 0 : chartPoints.map(\.value).reduce(0, +) / Double(chartPoints.count)
    }
}

// MARK: - Alerts

@MainActor
final class AlertsViewModel: ObservableObject {
    @Published var alerts: [Alert] = []
    @Published var isLoading = false
    @Published var filter: AlertSeverity?

    var filtered: [Alert] {
        guard let filter else { return alerts }
        return alerts.filter { $0.severity == filter }
    }

    func load() async {
        isLoading = true
        do {
            alerts = try await APIService.shared.getAlerts()
        } catch {
            alerts = Alert.mocks
        }
        isLoading = false
    }

    func acknowledge(_ alert: Alert) async {
        try? await APIService.shared.acknowledgeAlert(alert.id)
        alerts.removeAll { $0.id == alert.id }
    }
}

@MainActor
final class BuildingsViewModel: ObservableObject {
    @Published var buildings: [Building] = []
    @Published var isLoading = false

    func load() async {
        isLoading = true
        do {
            buildings = try await APIService.shared.getBuildings()
        } catch {
            buildings = Building.mocks
        }
        isLoading = false
    }
}
