import Foundation

enum APIError: Error, LocalizedError {
    case invalidURL
    case networkError(Error)
    case invalidResponse
    case unauthorized
    case serverError(String)

    var errorDescription: String? {
        switch self {
        case .invalidURL: return "Invalid URL"
        case .networkError(let e): return e.localizedDescription
        case .invalidResponse: return "Invalid server response"
        case .unauthorized: return "Session expired. Please sign in again."
        case .serverError(let msg): return msg
        }
    }
}

final class APIService {
    static let shared = APIService()

    private let baseURL = "http://localhost:8000/api"

    private var token: String? {
        get { UserDefaults.standard.string(forKey: "gs_auth_token") }
        set { UserDefaults.standard.set(newValue, forKey: "gs_auth_token") }
    }

    var hasToken: Bool { token != nil }

    private init() {}

    private func request<T: Decodable>(_ endpoint: String, method: String = "GET", body: (some Encodable)? = nil as String?) async throws -> T {
        guard let url = URL(string: "\(baseURL)\(endpoint)") else { throw APIError.invalidURL }

        var req = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30)
        req.httpMethod = method
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue("application/json", forHTTPHeaderField: "Accept")

        if let token { req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization") }
        if let body { req.httpBody = try JSONEncoder().encode(body) }

        let (data, response) = try await URLSession.shared.data(for: req)
        guard let http = response as? HTTPURLResponse else { throw APIError.invalidResponse }

        if http.statusCode == 401 { throw APIError.unauthorized }
        if http.statusCode >= 400 {
            let msg = (try? JSONDecoder().decode([String: String].self, from: data))?["message"] ?? "Error \(http.statusCode)"
            throw APIError.serverError(msg)
        }

        return try JSONDecoder().decode(T.self, from: data)
    }

    private func requestVoid(_ endpoint: String, method: String = "POST", body: (some Encodable)? = nil as String?) async throws {
        guard let url = URL(string: "\(baseURL)\(endpoint)") else { throw APIError.invalidURL }

        var req = URLRequest(url: url)
        req.httpMethod = method
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let token { req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization") }
        if let body { req.httpBody = try JSONEncoder().encode(body) }

        let (_, response) = try await URLSession.shared.data(for: req)
        guard let http = response as? HTTPURLResponse else { throw APIError.invalidResponse }
        if http.statusCode == 401 { throw APIError.unauthorized }
        if http.statusCode >= 400 { throw APIError.serverError("Error \(http.statusCode)") }
    }

    // MARK: - Auth

    func login(email: String, password: String) async throws -> AuthResponse {
        let response: AuthResponse = try await request("/auth/login", method: "POST", body: LoginRequest(email: email, password: password))
        self.token = response.token
        return response
    }

    func logout() async throws {
        try await requestVoid("/auth/logout", method: "POST")
        clearToken()
    }

    func clearToken() { token = nil }

    // MARK: - Buildings

    func getBuildings() async throws -> [Building] {
        try await request("/buildings")
    }

    // MARK: - Dashboard

    func getDashboard(buildingId: Int) async throws -> DashboardData {
        try await request("/buildings/\(buildingId)/dashboard")
    }

    // MARK: - Alerts

    func getAlerts() async throws -> [Alert] {
        try await request("/alerts")
    }

    func acknowledgeAlert(_ id: Int) async throws {
        try await requestVoid("/alerts/\(id)/acknowledge", method: "PATCH")
    }

    // MARK: - Sensor Readings

    func getSensorReadings(buildingId: Int, sensorId: Int) async throws -> SensorReadingsResponse {
        try await request("/buildings/\(buildingId)/sensors/\(sensorId)/readings")
    }

    // MARK: - Controls

    func executeControl(action: String, value: Bool, buildingId: Int) async throws {
        try await requestVoid("/controls", method: "POST", body: ControlAction(action: action, value: value, buildingId: buildingId))
    }
}
