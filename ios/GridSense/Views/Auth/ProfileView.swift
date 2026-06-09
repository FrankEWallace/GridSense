import SwiftUI

struct ProfileView: View {
    @EnvironmentObject var authVM: AuthViewModel

    var body: some View {
        NavigationStack {
            List {
                if let user = authVM.currentUser {
                    Section("Account") {
                        LabeledContent("Name", value: user.name)
                        LabeledContent("Email", value: user.email)
                    }
                }

                Section {
                    Button(role: .destructive) {
                        Task { await authVM.logout() }
                    } label: {
                        HStack {
                            if authVM.isLoading {
                                ProgressView()
                            } else {
                                Label("Sign Out", systemImage: "rectangle.portrait.and.arrow.right")
                            }
                            Spacer()
                        }
                    }
                    .disabled(authVM.isLoading)
                }
            }
            .navigationTitle("Profile")
        }
    }
}
