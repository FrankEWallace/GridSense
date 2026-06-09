import SwiftUI

struct DashboardView: View {
    @EnvironmentObject var vm: DashboardViewModel

    var body: some View {
        NavigationStack {
            ScrollView {
                if let data = vm.dashboardData {
                    VStack(spacing: 20) {
                        buildingHeader(data.building)
                        statusGrid(data)
                        sensorSection(data.sensors)
                        if !data.recentAlerts.isEmpty {
                            recentAlerts(data.recentAlerts)
                        }
                    }
                    .padding(.horizontal, 16)
                    .padding(.bottom, 32)
                } else {
                    ProgressView("Loading…")
                        .frame(maxWidth: .infinity)
                        .padding(.top, 120)
                }
            }
            .navigationTitle("Dashboard")
            .navigationBarTitleDisplayMode(.large)
            .toolbar {
                if vm.buildings.count > 1 {
                    ToolbarItem(placement: .navigationBarTrailing) {
                        Menu {
                            ForEach(vm.buildings) { b in
                                Button {
                                    Task { await vm.selectBuilding(id: b.id) }
                                } label: {
                                    if b.id == vm.selectedBuildingId {
                                        Label(b.name, systemImage: "checkmark")
                                    } else {
                                        Text(b.name)
                                    }
                                }
                            }
                        } label: {
                            Image(systemName: "building.2")
                        }
                    }
                }
            }
            .task(id: vm.selectedBuildingId) {
                if vm.buildings.isEmpty { await vm.loadBuildings() }
                await vm.loadDashboard()
            }
            .refreshable { await vm.loadDashboard() }
        }
    }

    @ViewBuilder
    private func buildingHeader(_ b: Building) -> some View {
        HStack {
            VStack(alignment: .leading, spacing: 4) {
                Text(b.name).font(.headline).fontWeight(.semibold)
                Label(b.address, systemImage: "mappin.circle.fill")
                    .font(.caption)
                    .foregroundColor(.secondary)
            }
            Spacer()
            if b.activeAlerts > 0 {
                Label("\(b.activeAlerts)", systemImage: "bell.badge.fill")
                    .font(.caption.weight(.semibold))
                    .padding(.horizontal, 10).padding(.vertical, 6)
                    .background(.red.opacity(0.12))
                    .foregroundColor(.red)
                    .clipShape(Capsule())
            }
        }
        .padding()
        .background(Color(.systemBackground))
        .clipShape(RoundedRectangle(cornerRadius: 16))
        .shadow(color: .black.opacity(0.05), radius: 8, y: 2)
    }

    @ViewBuilder
    private func statusGrid(_ d: DashboardData) -> some View {
        LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 3), spacing: 12) {
            StatusTileView(icon: "bolt.fill", label: "Electricity",
                          value: "\(Int(d.electricityUsage)) kW", status: d.building.electricityStatus)
            StatusTileView(icon: "drop.fill", label: "Water",
                          value: "\(d.waterLevel)%", status: d.building.waterStatus)
            StatusTileView(icon: "shield.fill", label: "Security",
                          value: d.securityArmed ? "Armed" : "Disarmed", status: d.building.securityStatus)
        }
    }

    @ViewBuilder
    private func sensorSection(_ sensors: [Sensor]) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Live Sensors").font(.headline).fontWeight(.semibold)
            ForEach(sensors) { SensorRowView(sensor: $0) }
        }
    }

    @ViewBuilder
    private func recentAlerts(_ alerts: [Alert]) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Recent Alerts").font(.headline).fontWeight(.semibold)
            ForEach(alerts.prefix(3)) { AlertRowView(alert: $0) }
        }
    }
}

// MARK: - Status Tile

struct StatusTileView: View {
    let icon: String
    let label: String
    let value: String
    let status: SystemStatus

    var color: Color {
        switch status {
        case .normal: return .green
        case .warning: return .orange
        case .critical: return .red
        case .offline: return .gray
        }
    }

    var body: some View {
        VStack(spacing: 8) {
            Circle().fill(color.opacity(0.15)).frame(width: 44, height: 44)
                .overlay(Image(systemName: icon).font(.system(size: 20)).foregroundColor(color))
            Text(value).font(.system(size: 13, weight: .bold, design: .rounded))
            Text(label).font(.caption2).foregroundColor(.secondary)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 16)
        .background(Color(.systemBackground))
        .clipShape(RoundedRectangle(cornerRadius: 14))
        .shadow(color: .black.opacity(0.05), radius: 6, y: 2)
    }
}

// MARK: - Sensor Row

struct SensorRowView: View {
    let sensor: Sensor

    var color: Color {
        switch sensor.status {
        case .normal: return .green
        case .warning: return .orange
        case .critical: return .red
        case .offline: return .gray
        }
    }

    var icon: String {
        switch sensor.type {
        case .electricityMeter: return "bolt.horizontal.fill"
        case .waterLevel: return "drop.fill"
        case .waterFlow: return "drop.triangle.fill"
        case .motionSensor: return "figure.walk"
        case .doorSensor: return "door.left.hand.open"
        case .temperature: return "thermometer"
        case .pressure: return "gauge"
        }
    }

    var body: some View {
        HStack(spacing: 14) {
            RoundedRectangle(cornerRadius: 10).fill(color.opacity(0.12)).frame(width: 40, height: 40)
                .overlay(Image(systemName: icon).foregroundColor(color).font(.system(size: 16)))

            VStack(alignment: .leading, spacing: 2) {
                Text(sensor.name).font(.subheadline).fontWeight(.medium)
                Text(sensor.lastUpdated).font(.caption).foregroundColor(.secondary)
            }

            Spacer()

            VStack(alignment: .trailing, spacing: 2) {
                Text(sensor.unit.isEmpty ? (sensor.value > 0 ? "Active" : "Inactive") : "\(sensor.value, specifier: "%.1f")\(sensor.unit)")
                    .font(.system(size: 15, weight: .semibold, design: .rounded))
                Text(sensor.status.rawValue.capitalized).font(.caption2).foregroundColor(color)
            }
        }
        .padding()
        .background(Color(.systemBackground))
        .clipShape(RoundedRectangle(cornerRadius: 14))
        .shadow(color: .black.opacity(0.04), radius: 6, y: 2)
    }
}
