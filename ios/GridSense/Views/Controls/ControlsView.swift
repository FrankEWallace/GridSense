import SwiftUI

struct ControlsView: View {
    @EnvironmentObject var vm: DashboardViewModel
    @State private var pending: ControlJob?

    struct ControlJob: Identifiable {
        let id = UUID()
        let action: String
        let value: Bool
        let title: String
        let message: String
    }

    var body: some View {
        NavigationStack {
            Group {
                if let data = vm.dashboardData {
                    ScrollView {
                        VStack(spacing: 24) {
                            powerSection(data)
                            waterSection(data)
                            securitySection(data)
                        }
                        .padding(16)
                    }
                } else {
                    ProgressView().frame(maxWidth: .infinity, maxHeight: .infinity)
                }
            }
            .navigationTitle("Controls")
            .task(id: vm.selectedBuildingId) { await vm.loadDashboard() }
            .alert(item: $pending) { job in
                Alert(
                    title: Text(job.title),
                    message: Text(job.message),
                    primaryButton: .destructive(Text("Confirm")) {
                        Task { await vm.executeControl(action: job.action, value: job.value) }
                    },
                    secondaryButton: .cancel()
                )
            }
        }
    }

    @ViewBuilder
    private func powerSection(_ data: DashboardData) -> some View {
        controlGroup(title: "Power Management", icon: "bolt.fill", color: .yellow) {
            ControlRow(
                label: "Grid Supply (TANESCO)",
                description: "Main utility grid connection",
                icon: "powerplug.fill",
                isOn: !data.backupPowerActive
            ) { v in
                pending = ControlJob(action: "backup_power", value: !v,
                    title: v ? "Switch to Backup Power" : "Restore Grid Power",
                    message: v ? "The building will switch to backup generator." : "Grid power will be restored.")
            }
            Divider().padding(.leading, 62)
            ControlRow(
                label: "Backup Generator",
                description: "Emergency standby power",
                icon: "bolt.circle.fill",
                isOn: data.backupPowerActive
            ) { v in
                pending = ControlJob(action: "backup_power", value: v,
                    title: v ? "Activate Generator" : "Deactivate Generator",
                    message: "This changes the building's active power source.")
            }
        }
    }

    @ViewBuilder
    private func waterSection(_ data: DashboardData) -> some View {
        controlGroup(title: "Water Systems", icon: "drop.fill", color: .blue) {
            ControlRow(
                label: "Water Pump",
                description: "Rooftop tank refill pump",
                icon: "arrow.up.circle.fill",
                isOn: data.pumpStatus
            ) { v in
                pending = ControlJob(action: "pump", value: v,
                    title: v ? "Activate Water Pump" : "Deactivate Water Pump",
                    message: v ? "Pumping will begin to fill rooftop tanks." : "The water pump will stop.")
            }
        }
    }

    @ViewBuilder
    private func securitySection(_ data: DashboardData) -> some View {
        controlGroup(title: "Security", icon: "shield.fill", color: .green) {
            ControlRow(
                label: "Security System",
                description: "Arm or disarm all zones",
                icon: "lock.shield.fill",
                isOn: data.securityArmed
            ) { v in
                pending = ControlJob(action: "security", value: v,
                    title: v ? "Arm Security System" : "Disarm Security System",
                    message: v ? "All motion, door and perimeter sensors will be active." : "Security will be disarmed for maintenance.")
            }
        }
    }

    @ViewBuilder
    private func controlGroup<Content: View>(title: String, icon: String, color: Color, @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Label(title, systemImage: icon).font(.headline).fontWeight(.semibold).foregroundColor(color)
            VStack(spacing: 0) { content() }
                .background(Color(.systemBackground))
                .clipShape(RoundedRectangle(cornerRadius: 16))
                .shadow(color: .black.opacity(0.05), radius: 8, y: 2)
        }
    }
}

struct ControlRow: View {
    let label: String
    let description: String
    let icon: String
    let isOn: Bool
    let onToggle: (Bool) -> Void

    var body: some View {
        HStack(spacing: 14) {
            Image(systemName: icon)
                .font(.system(size: 20))
                .foregroundColor(isOn ? .accentColor : .secondary)
                .frame(width: 32)

            VStack(alignment: .leading, spacing: 2) {
                Text(label).font(.subheadline).fontWeight(.medium)
                Text(description).font(.caption).foregroundColor(.secondary)
            }

            Spacer()

            Toggle("", isOn: Binding(get: { isOn }, set: { onToggle($0) }))
                .labelsHidden()
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 14)
    }
}
