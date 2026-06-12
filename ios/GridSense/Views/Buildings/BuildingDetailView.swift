import SwiftUI

struct BuildingDetailView: View {
    let building: Building
    @StateObject private var vm = BuildingDetailViewModel()

    var body: some View {
        ScrollView {
            if let data = vm.data {
                VStack(spacing: 20) {
                    statusGrid(data)
                    sensorsList(data.sensors)
                }
                .padding(16)
            } else if vm.isLoading {
                ProgressView()
                    .frame(maxWidth: .infinity)
                    .padding(.top, 80)
            }
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle(building.name)
        .navigationBarTitleDisplayMode(.inline)
        .task { await vm.load(buildingId: building.id) }
        .refreshable { await vm.load(buildingId: building.id) }
    }

    @ViewBuilder
    private func statusGrid(_ data: DashboardData) -> some View {
        LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 3), spacing: 12) {
            StatusTileView(icon: "bolt.fill", label: "Electricity",
                          value: "\(Int(data.electricityUsage)) kW",
                          status: data.building.electricityStatus)
            StatusTileView(icon: "drop.fill", label: "Water",
                          value: "\(data.waterLevel)%",
                          status: data.building.waterStatus)
            StatusTileView(icon: "shield.fill", label: "Security",
                          value: data.securityArmed ? "Armed" : "Disarmed",
                          status: data.building.securityStatus)
        }
    }

    @ViewBuilder
    private func sensorsList(_ sensors: [Sensor]) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Sensors").font(.headline).fontWeight(.semibold)
            ForEach(sensors) { sensor in
                NavigationLink {
                    SensorDetailView(sensor: sensor, buildingId: building.id)
                } label: {
                    SensorRowView(sensor: sensor)
                }
                .buttonStyle(.plain)
            }
        }
    }
}
