import SwiftUI

struct MainTabView: View {
    @StateObject private var dashboardVM = DashboardViewModel()

    var body: some View {
        TabView {
            DashboardView()
                .tabItem { Label("Dashboard", systemImage: "chart.bar.fill") }

            AlertsView()
                .tabItem { Label("Alerts", systemImage: "bell.fill") }

            ControlsView()
                .tabItem { Label("Controls", systemImage: "slider.horizontal.3") }

            BuildingsView()
                .tabItem { Label("Buildings", systemImage: "building.2.fill") }

            ProfileView()
                .tabItem { Label("Profile", systemImage: "person.circle.fill") }
        }
        .tint(Color(red: 0, green: 0.831, blue: 0.639))
        .environmentObject(dashboardVM)
    }
}
