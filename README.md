# GridSense — Smart Infrastructure Monitor

**IE 445 Project · Majisense Technologies Ltd**

Edge-enabled IoT monitoring and automation platform for commercial and institutional buildings in Tanzania. Monitors electricity, water, and security systems in real time through a unified mobile application.

---

## Repository Structure

```
IE445 Project/
├── ios/          SwiftUI iOS app (iPhone)
├── android/      React Native Android app
└── backend/      Laravel 11 REST API
```

---

## Backend Setup (Laravel 11)

**Prerequisites:** MAMP running with MySQL 8 on port 8889

```bash
cd backend

# 1. Start MAMP, then create the database
#    Open phpMyAdmin or run:
/Applications/MAMP/Library/bin/mysql80/bin/mysql \
  -u root -proot -P 8889 -h 127.0.0.1 \
  -e "CREATE DATABASE gridsense CHARACTER SET utf8mb4;"

# 2. Run migrations and seed demo data
php artisan migrate --seed

# 3. Start the dev server
php artisan serve
# → http://localhost:8000
```

**Demo credentials after seeding:**
- Email: `admin@gridsense.co.tz`
- Password: `password`

### API Endpoints

| Method | Endpoint | Auth |
|--------|----------|------|
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/logout` | Bearer |
| GET | `/api/buildings` | Bearer |
| GET | `/api/buildings/{id}/dashboard` | Bearer |
| GET | `/api/alerts` | Bearer |
| PATCH | `/api/alerts/{id}/acknowledge` | Bearer |
| POST | `/api/controls` | Bearer |

---

## iOS App Setup (SwiftUI)

**Prerequisites:** Xcode 16+ on macOS

```bash
# Open the project in Xcode
open ios/GridSense.xcodeproj

# Set your development team in Signing & Capabilities
# Select an iPhone simulator or device
# Press ⌘R to build and run
```

The app connects to `http://localhost:8000/api` by default.

---

## Android App Setup (React Native 0.85)

**Prerequisites:** Android Studio, JDK 17, Android SDK

```bash
cd android

# Install dependencies (already done)
npm install

# Start Metro bundler
npm start

# In a new terminal, run on Android emulator/device
npm run android
```

> The API base URL for the Android emulator is `http://10.0.2.2:8000/api`
> (Android emulator maps `10.0.2.2` → host machine's `localhost`)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| iOS | Swift 5, SwiftUI, URLSession |
| Android | React Native 0.85, TypeScript, Axios |
| Backend | Laravel 11, PHP 8.4, MySQL 8 |
| Auth | Laravel Sanctum (API tokens) |

---

## Features

- **Dashboard** — Live sensor readings: electricity (kW), water level (%), security status
- **Alerts** — Real-time alert feed with severity levels; swipe to dismiss
- **Controls** — Toggle backup power, water pump, security arm/disarm with confirmation
- **Buildings** — Multi-site management with per-building system status
- **Mock data fallback** — Both mobile apps display demo data when API is unreachable
