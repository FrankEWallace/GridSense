import SwiftUI

struct LoginView: View {
    @EnvironmentObject var authVM: AuthViewModel
    @State private var email = ""
    @State private var password = ""
    @FocusState private var focused: Field?

    enum Field { case email, password }

    private let navy = Color(red: 0.102, green: 0.180, blue: 0.290)
    private let teal = Color(red: 0, green: 0.831, blue: 0.639)

    var body: some View {
        ZStack {
            navy.ignoresSafeArea()

            VStack(spacing: 0) {
                Spacer()
                logoSection
                Spacer().frame(height: 48)
                formSection
                Spacer()
                footerText
            }
        }
    }

    private var logoSection: some View {
        VStack(spacing: 14) {
            ZStack {
                Circle()
                    .fill(teal.opacity(0.15))
                    .frame(width: 96, height: 96)
                Image(systemName: "bolt.circle.fill")
                    .font(.system(size: 52))
                    .foregroundColor(teal)
            }
            Text("GridSense")
                .font(.system(size: 34, weight: .bold, design: .rounded))
                .foregroundColor(.white)
            Text("Smart Infrastructure Monitor")
                .font(.subheadline)
                .foregroundColor(.white.opacity(0.55))
        }
    }

    private var formSection: some View {
        VStack(spacing: 16) {
            labeledField(label: "Email", placeholder: "you@example.com") {
                TextField("", text: $email)
                    .textContentType(.emailAddress)
                    .keyboardType(.emailAddress)
                    .autocapitalization(.none)
                    .autocorrectionDisabled()
                    .focused($focused, equals: .email)
            }

            labeledField(label: "Password", placeholder: "") {
                SecureField("", text: $password)
                    .textContentType(.password)
                    .focused($focused, equals: .password)
            }

            if let error = authVM.errorMessage {
                HStack(spacing: 6) {
                    Image(systemName: "exclamationmark.circle.fill")
                    Text(error)
                        .font(.caption)
                }
                .foregroundColor(Color(red: 1, green: 0.232, blue: 0.188))
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 4)
            }

            Button {
                focused = nil
                Task { await authVM.login(email: email, password: password) }
            } label: {
                ZStack {
                    if authVM.isLoading {
                        ProgressView().tint(navy)
                    } else {
                        Text("Sign In")
                            .fontWeight(.semibold)
                            .foregroundColor(navy)
                    }
                }
                .frame(maxWidth: .infinity)
                .frame(height: 52)
                .background(teal)
                .clipShape(RoundedRectangle(cornerRadius: 12))
            }
            .disabled(authVM.isLoading || email.isEmpty || password.isEmpty)
            .opacity(email.isEmpty || password.isEmpty ? 0.55 : 1)
        }
        .padding(.horizontal, 28)
    }

    @ViewBuilder
    private func labeledField<F: View>(label: String, placeholder: String, @ViewBuilder field: () -> F) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(label)
                .font(.caption)
                .fontWeight(.semibold)
                .foregroundColor(.white.opacity(0.65))
            field()
                .padding()
                .background(.white.opacity(0.1))
                .clipShape(RoundedRectangle(cornerRadius: 12))
                .foregroundColor(.white)
                .overlay(
                    RoundedRectangle(cornerRadius: 12)
                        .stroke(.white.opacity(0.2), lineWidth: 1.5)
                )
        }
    }

    private var footerText: some View {
        Text("GridSense · Majisense Technologies Ltd")
            .font(.caption2)
            .foregroundColor(.white.opacity(0.28))
            .padding(.bottom, 32)
    }
}
