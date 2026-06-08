# GridSense — Smart Infrastructure Monitor

**IE 445 Project · Majisense Technologies Ltd**

GridSense is an **edge-first IoT monitoring and automation platform** for commercial and
institutional buildings in Tanzania — hotels, hospitals, offices, and residential
complexes. It unifies **electricity, water, and security** into a single mobile and web
application, and is built to keep working through the two realities that define the
local environment: **unstable TANESCO grid power** and **intermittent internet**.

Each building runs a low-cost **edge device** that reads sensors, evaluates automation
rules, and drives actuators (backup-power contactor, water pump, alarm) **locally —
even when offline**. A Laravel cloud API aggregates history, powers multi-site
dashboards, relays remote commands, and (Phase 2) handles M-Pesa sub-metering & billing.

> **The core principle:** if a decision protects the building, it must be possible at the
> edge with no internet. The cloud is for memory, reporting, and remote reach.

---

## 📚 Documentation

The design lives in [`docs/`](./docs) — read these first:

| Doc | What it covers |
|-----|----------------|
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | Three-tier (edge / cloud / clients) design, offline-first rationale, data & control flow, failure modes, security boundaries, roadmap |
| [`docs/DATA_MODEL.md`](./docs/DATA_MODEL.md) | Full MySQL schema + ERD: existing tables, the edge/automation tables, and the Phase-2 billing model |
| [`docs/EDGE_SYNC.md`](./docs/EDGE_SYNC.md) | The edge ↔ cloud wire contract: auth, request/response payloads, idempotency, offline reconnection, status codes |

---

## Repository Structure

```
IE445 Project/
├── docs/         Architecture, data model, and edge-sync contract
├── ios/          SwiftUI iOS app (iPhone)
├── android/      React Native Android app
└── backend/      Laravel 13 REST API + edge ingestion & automation engine
```

---

## Architecture at a glance

```
  Clients (iOS / Android / web)
        │  HTTPS REST · Sanctum bearer token
        ▼
  Cloud  ── Laravel 13 + MySQL 8 ──  history · multi-site · remote control · billing
        ▲
        │  HTTPS batch sync · device key (+ HMAC)
        ▼
  Edge   ── one gateway per building ──  local sensors · OFFLINE automation · actuators
```

See [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) for the full picture.

---

## Backend Setup (Laravel 13)

**Prerequisites:** MAMP running with MySQL 8 on port 8889, PHP 8.3+

```bash
cd backend

# 1. Start MAMP, then create the database
/Applications/MAMP/Library/bin/mysql80/bin/mysql \
  -u root -proot -P 8889 -h 127.0.0.1 \
  -e "CREATE DATABASE gridsense CHARACTER SET utf8mb4;"

# 2. Run migrations and seed demo data (buildings, sensors, alerts,
#    edge devices, and automation rules)
php artisan migrate:fresh --seed

# 3. Start the dev server
php artisan serve
# → http://localhost:8000
```

**Demo manager login (mobile/web apps):**
- Email: `admin@gridsense.co.tz`
- Password: `password`

**Demo edge-device keys** (printed by the seeder; used in the `X-Device-Key` header):
- `gs-edge-0001` → `gridsense-demo-key-hotel`
- `gs-edge-0002` → `gridsense-demo-key-hospital`

### API Endpoints

**User-facing (Sanctum bearer token):**

| Method | Endpoint | Auth |
|--------|----------|------|
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/logout` | Bearer |
| GET | `/api/auth/me` | Bearer |
| GET | `/api/buildings` | Bearer |
| GET | `/api/buildings/{id}` | Bearer |
| GET | `/api/buildings/{id}/dashboard` | Bearer |
| GET | `/api/alerts` | Bearer |
| PATCH | `/api/alerts/{id}/acknowledge` | Bearer |
| POST | `/api/controls` | Bearer |

**Edge device (device-key auth — see [`docs/EDGE_SYNC.md`](./docs/EDGE_SYNC.md)):**

| Method | Endpoint | Auth |
|--------|----------|------|
| POST | `/api/edge/sync` | `X-Device-Id` + `X-Device-Key` |

A single `/api/edge/sync` call uploads buffered readings + edge-raised alerts
(idempotent on `client_seq`), runs the automation engine over the new values, and
returns the current rule set + config for the edge to apply.

**Try it** (simulate a TANESCO outage — grid drops to 0 kW):

```bash
curl -X POST http://localhost:8000/api/edge/sync \
  -H "Content-Type: application/json" \
  -H "X-Device-Id: gs-edge-0001" \
  -H "X-Device-Key: gridsense-demo-key-hotel" \
  -d '{
    "readings": [
      {"client_seq": 101, "sensor_ref": "main-grid-feed",  "value": 0,    "recorded_at": "2026-06-09T14:30:40Z"},
      {"client_seq": 102, "sensor_ref": "rooftop-tank-a",   "value": 41.5, "recorded_at": "2026-06-09T14:30:42Z"}
    ]
  }'
# → automation_fired: switch_backup_power + activate_pump, building actuator state updated
```

---

## iOS App Setup (SwiftUI)

**Prerequisites:** Xcode 16+ on macOS

```bash
open ios/GridSense.xcodeproj
# Set your development team in Signing & Capabilities,
# select an iPhone simulator, then press ⌘R.
```

The app connects to `http://localhost:8000/api` by default.

---

## Android App Setup (React Native 0.85)

**Prerequisites:** Android Studio, JDK 17, Android SDK

```bash
cd android
npm install        # already done
npm start          # Metro bundler
npm run android    # in a second terminal
```

> Android emulator API base URL: `http://10.0.2.2:8000/api`
> (the emulator maps `10.0.2.2` → the host machine's `localhost`)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Edge (per building) | Raspberry-class gateway, local SQLite buffer, Modbus/GPIO/MQTT sensors |
| iOS | Swift 5, SwiftUI, URLSession |
| Android | React Native 0.85, TypeScript, Axios |
| Backend | Laravel 13, PHP 8.3, MySQL 8 |
| User auth | Laravel Sanctum (API tokens) |
| Device auth | Per-device key (hashed) + HMAC signature |
| Payments (Phase 2) | M-Pesa (Daraja API) |

---

## Features

**Implemented**
- **Dashboard** — Live sensor readings: electricity (kW), water level (%), security status
- **Alerts** — Real-time feed with severity levels; acknowledge/dismiss
- **Controls** — Toggle backup power, water pump, security arm/disarm with confirmation
- **Buildings** — Multi-site management with per-building system status
- **Edge sync** — Idempotent batch ingestion of buffered sensor data from edge devices
- **Automation engine** — Threshold rules (e.g. *grid = 0 → switch to backup power*,
  *tank < 50% → start pump*) with cooldowns, alerting, and an audit log
- **Mock data fallback** — Both mobile apps display demo data when the API is unreachable

**Roadmap** (see [`docs/ARCHITECTURE.md` §8](./docs/ARCHITECTURE.md#8-roadmap))
- Remote-control command queue (cloud → edge), web dashboard, push notifications
- Digital sub-metering & automated M-Pesa billing
- Predictive early-warning analytics; edge fleet/firmware management

---

## Security

User and device traffic are **separate trust domains**. All endpoints are
building-scoped (`building.user_id === request user`). Run `/vibe-security` before any
production deployment. See [`docs/ARCHITECTURE.md` §6](./docs/ARCHITECTURE.md#6-security-boundaries).
