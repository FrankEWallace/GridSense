import SwiftUI

struct AlertsView: View {
    @StateObject private var vm = AlertsViewModel()

    var body: some View {
        NavigationStack {
            Group {
                if vm.isLoading && vm.alerts.isEmpty {
                    ProgressView().frame(maxWidth: .infinity, maxHeight: .infinity)
                } else if vm.filtered.isEmpty {
                    emptyState
                } else {
                    alertList
                }
            }
            .navigationTitle("Alerts")
            .toolbar { filterMenu }
            .task { await vm.load() }
            .refreshable { await vm.load() }
        }
    }

    private var alertList: some View {
        List {
            ForEach(vm.filtered) { alert in
                AlertRowView(alert: alert)
                    .listRowInsets(EdgeInsets(top: 6, leading: 16, bottom: 6, trailing: 16))
                    .listRowSeparator(.hidden)
                    .listRowBackground(Color.clear)
                    .swipeActions(edge: .trailing) {
                        Button { Task { await vm.acknowledge(alert) } } label: {
                            Label("Dismiss", systemImage: "checkmark.circle")
                        }
                        .tint(.green)
                    }
            }
        }
        .listStyle(.plain)
    }

    private var emptyState: some View {
        VStack(spacing: 16) {
            Image(systemName: "bell.slash.circle.fill")
                .font(.system(size: 64)).foregroundColor(.green)
            Text("No Active Alerts").font(.title3).fontWeight(.semibold)
            Text("All systems operating normally").foregroundColor(.secondary)
        }
    }

    @ToolbarContentBuilder
    private var filterMenu: some ToolbarContent {
        ToolbarItem(placement: .navigationBarTrailing) {
            Menu {
                Button("All Alerts") { vm.filter = nil }
                Divider()
                Button("Critical") { vm.filter = .critical }
                Button("High") { vm.filter = .high }
                Button("Medium") { vm.filter = .medium }
                Button("Low") { vm.filter = .low }
            } label: {
                Image(systemName: vm.filter != nil ? "line.3.horizontal.decrease.circle.fill" : "line.3.horizontal.decrease.circle")
            }
        }
    }
}

// MARK: - Alert Row

struct AlertRowView: View {
    let alert: Alert

    var severityColor: Color {
        switch alert.severity {
        case .low: return .yellow
        case .medium: return .orange
        case .high: return .red
        case .critical: return .purple
        }
    }

    var categoryIcon: String {
        switch alert.category {
        case .electricity: return "bolt.fill"
        case .water: return "drop.fill"
        case .security: return "shield.fill"
        case .system: return "gear.badge.xmark"
        }
    }

    var body: some View {
        HStack(spacing: 12) {
            RoundedRectangle(cornerRadius: 3).fill(severityColor).frame(width: 4, height: 56)

            Image(systemName: categoryIcon)
                .foregroundColor(severityColor).font(.system(size: 20)).frame(width: 28)

            VStack(alignment: .leading, spacing: 3) {
                Text(alert.title).font(.subheadline).fontWeight(.semibold)
                Text(alert.message).font(.caption).foregroundColor(.secondary).lineLimit(2)
            }

            Spacer()

            VStack(alignment: .trailing, spacing: 4) {
                Text(alert.severity.rawValue.uppercased())
                    .font(.system(size: 9, weight: .bold))
                    .padding(.horizontal, 6).padding(.vertical, 3)
                    .background(severityColor.opacity(0.15))
                    .foregroundColor(severityColor)
                    .clipShape(Capsule())
                Text(alert.createdAt).font(.caption2).foregroundColor(.secondary)
            }
        }
        .padding(.horizontal, 12).padding(.vertical, 10)
        .background(Color(.systemBackground))
        .clipShape(RoundedRectangle(cornerRadius: 14))
        .shadow(color: .black.opacity(0.04), radius: 6, y: 2)
    }
}
