import SwiftUI

struct BuildingsView: View {
    @StateObject private var vm = BuildingsViewModel()

    var body: some View {
        NavigationStack {
            List(vm.buildings) { building in
                NavigationLink {
                    BuildingDetailView(building: building)
                } label: {
                    BuildingRow(building: building)
                }
                .listRowInsets(EdgeInsets(top: 6, leading: 16, bottom: 6, trailing: 16))
                .listRowSeparator(.hidden)
                .listRowBackground(Color.clear)
            }
            .listStyle(.plain)
            .navigationTitle("Buildings")
            .task { await vm.load() }
            .refreshable { await vm.load() }
            .overlay {
                if vm.isLoading && vm.buildings.isEmpty { ProgressView() }
            }
        }
    }
}

struct BuildingRow: View {
    let building: Building

    var overallStatus: SystemStatus {
        let statuses = [building.electricityStatus, building.waterStatus, building.securityStatus]
        if statuses.contains(.critical) { return .critical }
        if statuses.contains(.warning) { return .warning }
        if statuses.contains(.offline) { return .offline }
        return .normal
    }

    var statusColor: Color {
        switch overallStatus {
        case .normal: return .green
        case .warning: return .orange
        case .critical: return .red
        case .offline: return .gray
        }
    }

    var typeIcon: String {
        switch building.type {
        case .hotel: return "building.columns.fill"
        case .hospital: return "cross.fill"
        case .office: return "building.2.fill"
        case .residential: return "house.fill"
        case .commercial: return "storefront.fill"
        }
    }

    var body: some View {
        HStack(spacing: 14) {
            RoundedRectangle(cornerRadius: 12).fill(statusColor.opacity(0.12)).frame(width: 50, height: 50)
                .overlay(Image(systemName: typeIcon).font(.system(size: 22)).foregroundColor(statusColor))

            VStack(alignment: .leading, spacing: 5) {
                Text(building.name).font(.subheadline).fontWeight(.semibold)
                Text(building.address).font(.caption).foregroundColor(.secondary)
                HStack(spacing: 8) {
                    systemDot(status: building.electricityStatus, icon: "bolt.fill")
                    systemDot(status: building.waterStatus, icon: "drop.fill")
                    systemDot(status: building.securityStatus, icon: "shield.fill")
                }
            }

            Spacer()

            if building.activeAlerts > 0 {
                Text("\(building.activeAlerts)")
                    .font(.system(size: 13, weight: .bold)).foregroundColor(.white)
                    .frame(width: 26, height: 26).background(.red).clipShape(Circle())
            }
        }
        .padding()
        .background(Color(.systemBackground))
        .clipShape(RoundedRectangle(cornerRadius: 16))
        .shadow(color: .black.opacity(0.04), radius: 8, y: 2)
    }

    @ViewBuilder
    private func systemDot(status: SystemStatus, icon: String) -> some View {
        let color: Color = {
            switch status {
            case .normal: return .green
            case .warning: return .orange
            case .critical: return .red
            case .offline: return .gray
            }
        }()
        Image(systemName: icon).font(.system(size: 9)).foregroundColor(color)
    }
}
