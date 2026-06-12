import SwiftUI
import Charts

struct SensorDetailView: View {
    let sensor: Sensor
    let buildingId: Int
    @StateObject private var vm = SensorReadingsViewModel()

    private let teal = Color(red: 0, green: 0.831, blue: 0.639)

    var body: some View {
        ScrollView {
            VStack(spacing: 20) {
                if vm.isLoading {
                    ProgressView().frame(height: 200)
                } else if vm.chartPoints.isEmpty {
                    noDataView
                } else {
                    chartCard
                    statsRow
                }
            }
            .padding(16)
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle(sensor.name)
        .navigationBarTitleDisplayMode(.inline)
        .task { await vm.load(buildingId: buildingId, sensorId: sensor.id) }
    }

    private var chartCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Last 24 Hours").font(.headline).fontWeight(.semibold)
            Chart(vm.chartPoints) { point in
                LineMark(
                    x: .value("Time", point.date),
                    y: .value(vm.unit.isEmpty ? "Value" : vm.unit, point.value)
                )
                .foregroundStyle(teal)
                AreaMark(
                    x: .value("Time", point.date),
                    y: .value(vm.unit.isEmpty ? "Value" : vm.unit, point.value)
                )
                .foregroundStyle(teal.opacity(0.12))
            }
            .chartXAxis {
                AxisMarks(values: .stride(by: .hour, count: 6)) {
                    AxisGridLine()
                    AxisValueLabel(format: .dateTime.hour())
                }
            }
            .chartYAxis {
                AxisMarks { _ in
                    AxisGridLine()
                    AxisValueLabel()
                }
            }
            .frame(height: 200)
        }
        .padding()
        .background(Color(.systemBackground))
        .clipShape(RoundedRectangle(cornerRadius: 16))
        .shadow(color: .black.opacity(0.04), radius: 8, y: 2)
    }

    private var statsRow: some View {
        HStack(spacing: 12) {
            statTile(label: "Min", value: String(format: "%.1f%@", vm.minValue, vm.unit))
            statTile(label: "Avg", value: String(format: "%.1f%@", vm.avgValue, vm.unit))
            statTile(label: "Max", value: String(format: "%.1f%@", vm.maxValue, vm.unit))
        }
    }

    @ViewBuilder
    private func statTile(label: String, value: String) -> some View {
        VStack(spacing: 6) {
            Text(value).font(.system(size: 15, weight: .bold, design: .rounded))
            Text(label).font(.caption2).foregroundColor(.secondary)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 14)
        .background(Color(.systemBackground))
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .shadow(color: .black.opacity(0.04), radius: 6, y: 2)
    }

    private var noDataView: some View {
        VStack(spacing: 12) {
            Image(systemName: "waveform.path.ecg")
                .font(.system(size: 48)).foregroundColor(.secondary)
            Text("No History Yet").font(.headline)
            Text("Readings will appear once the edge device starts syncing.")
                .font(.caption).foregroundColor(.secondary).multilineTextAlignment(.center)
        }
        .padding(40)
    }
}
