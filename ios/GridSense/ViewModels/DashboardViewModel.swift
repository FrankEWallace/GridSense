import Foundation
import SwiftUI

@MainActor
final class DashboardViewModel: ObservableObject {
    @Published var dashboardData: DashboardData?
    @Published var isLoading = false
    @Published var errorMessage: String?
    @Published var selectedBuildingId = 1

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

    func executeControl(action: String, value: Bool) async {
        do {
            try await APIService.shared.executeControl(action: action, value: value, buildingId: selectedBuildingId)
            await loadDashboard()
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}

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
