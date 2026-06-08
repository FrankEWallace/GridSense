# GridSense — System Architecture

**IE 445 Project · Majisense Technologies Ltd**
Smart infrastructure monitoring & automation for buildings in Tanzania.

> This document is the single source of truth for *how the system is shaped*. For the
> database design see [`DATA_MODEL.md`](./DATA_MODEL.md); for the device protocol see
> [`EDGE_SYNC.md`](./EDGE_SYNC.md).

---

## 1. The problem the architecture must survive

Buildings in Tanzania face three realities that drive every design decision:

1. **Unstable grid power** — TANESCO outages and voltage fluctuation are frequent.
2. **Intermittent internet** — connectivity is often weak, metered, or absent.
3. **Late failure detection** — problems are noticed *after* damage is done.

The non-negotiable consequence: **the system must keep monitoring, alerting, and
automating when the internet is down.** The cloud is for memory, reporting, and remote
reach — never for keeping a building safe in the moment.

This is why GridSense is **edge-first**, not cloud-first.

---

## 2. Three tiers

```
┌─────────────────────────────────────────────────────────────────────┐
│  TIER 3 — CLIENTS            iOS (SwiftUI) · Android (React Native)   │
│                              Web dashboard (future)                   │
│   • View live + historical data        • Acknowledge alerts          │
│   • Remote control commands            • Multi-site management        │
└───────────────────────────────▲─────────────────────────────────────┘
                                 │  HTTPS / REST  (Sanctum bearer token)
                                 │  ◄── reads & control commands ──►
┌───────────────────────────────▼─────────────────────────────────────┐
│  TIER 2 — CLOUD              Laravel 13 API + MySQL 8                 │
│   • Ingests buffered data from edge     • History, reports, billing   │
│   • Multi-building aggregation          • M-Pesa sub-metering         │
│   • Relays control commands to edge     • Push notifications          │
│   • System-of-record (durable)                                       │
└───────────────────────────────▲─────────────────────────────────────┘
                                 │  HTTPS batch sync  (device key + HMAC)
                                 │  ◄── buffered readings / events ──►
                                 │  ◄── pending commands & config ──►
┌───────────────────────────────▼─────────────────────────────────────┐
│  TIER 1 — EDGE  (one per building)   Raspberry Pi / industrial gateway│
│   • Reads sensors over Modbus/GPIO/MQTT  • LOCAL automation rules     │
│   • Local time-series buffer (SQLite)    • Drives relays/contactors   │
│   • Evaluates thresholds OFFLINE         • Survives internet loss     │
│                                                                       │
│   Sensors:  electricity meter · water level · water flow ·            │
│             pump activity · motion · door · temperature · pressure    │
│   Actuators: backup-power contactor · pump relay · alarm/siren        │
└───────────────────────────────────────────────────────────────────────┘
```

### Tier 1 — Edge device (the reliability core)
- One low-cost computer (Raspberry Pi class) per building.
- Polls sensors continuously and writes to a **local SQLite buffer**.
- Runs the **automation rule engine locally** — e.g. *"if grid voltage = 0 for 10s,
  close the generator contactor"* — with **zero dependence on the cloud**.
- Raises alerts locally (buzzer/SMS via local GSM modem optionally) and queues them
  for the cloud.
- Syncs to the cloud opportunistically (see §4). When offline it keeps working and
  keeps buffering; nothing is lost.

### Tier 2 — Cloud (the system of record)
- Laravel 13 REST API backed by MySQL 8.
- **Ingests** batched readings/events from many edge devices.
- Stores **history** for reporting, trends, and early-warning analytics.
- Provides the **multi-site** view and relays **remote control commands** down to the
  correct edge device on its next sync.
- Hosts **M-Pesa sub-metering & billing** (Phase 2).
- Sends **push notifications** to managers' phones.

### Tier 3 — Clients
- **iOS** (SwiftUI) and **Android** (React Native) apps for building managers today;
  a web dashboard later. All talk only to the cloud API over HTTPS with a Sanctum
  bearer token. They never talk to edge devices directly.

---

## 3. Why responsibilities are split this way

| Concern | Lives at | Why |
|---|---|---|
| Keep the building safe *right now* | **Edge** | Must work with no internet |
| Threshold + automation logic | **Edge** (authoritative) + Cloud (mirror) | Latency & reliability |
| Durable history & reports | **Cloud** | Edge storage is small/volatile |
| Multi-building view | **Cloud** | Only the cloud sees all sites |
| Remote control | **Cloud → Edge** | Command queued, edge executes & ACKs |
| Billing / M-Pesa | **Cloud** | Needs internet + durable ledger anyway |
| User auth | **Cloud** (Sanctum) | — |
| Device auth | **Cloud** (device key + HMAC) | Distinct trust domain from users |

**Rule of thumb:** *if a decision protects the building, it must be possible at the
edge. If a decision needs memory or reach, it lives in the cloud.*

---

## 4. Data & control flow

### 4.1 Telemetry (edge → cloud)
1. Edge samples sensors → appends to local SQLite buffer with a monotonic
   `client_seq` and the device's own timestamp.
2. On a timer (default 30 s) **or** when connectivity returns, the edge POSTs a
   **batch** of unsynced rows to `POST /api/edge/sync`.
3. Cloud upserts readings (idempotent on `edge_device_id` + `client_seq`), updates
   each sensor's `current_value`/`status`, and persists any edge-raised alerts.
4. Cloud responds with the **high-water mark** it accepted; edge marks those rows
   synced and may prune them.

### 4.2 Control (cloud → edge)
1. Manager toggles backup power / pump / security in the app →
   `POST /api/controls` creates a **pending command** for the building's edge device.
2. The edge device receives pending commands **in the response** to its next sync.
3. Edge executes the command on the hardware, then reports the result on the
   following sync (`command_acks`). The cloud marks the command `executed`/`failed`.

> Control is **eventually consistent** by design — bounded by the sync interval
> (≤30 s typical). For life-safety actions, the *edge's own* automation rules act
> immediately and independently; remote control is a convenience layer on top.

### 4.3 Automation (entirely at the edge)
- Rules are authored in the cloud, **pushed down** to the edge in the sync response,
  and **evaluated locally** by the edge on every sample.
- When a rule fires, the edge actuates hardware *and* emits an alert + automation-log
  entry, which ride the next sync up to the cloud for the audit trail.
- The cloud also keeps a **mirror evaluator** so demo/simulated buildings (no real
  edge) still produce alerts — see `AutomationEngine` in the backend slice.

---

## 5. Failure modes & how the design absorbs them

| Failure | Behaviour |
|---|---|
| Internet down | Edge keeps monitoring, automating, buffering. Apps show last-known cloud state. |
| Grid power lost | Edge automation closes generator contactor in seconds; alert queued. |
| Edge device reboots | SQLite buffer is durable; resumes from last `client_seq`. |
| Cloud down | Edge unaffected; buffers until cloud returns. Apps degrade to read-only. |
| Duplicate/replayed batch | Idempotent upsert on `(edge_device_id, client_seq)` — no double counting. |
| Clock skew on edge | Cloud stores both `recorded_at` (device) and `received_at` (server). |

---

## 6. Security boundaries

- **Users** authenticate with Sanctum bearer tokens (mobile/web).
- **Edge devices** authenticate with a per-device key (hashed at rest) plus an
  **HMAC-SHA256 signature** over the request body to prevent tampering/replay.
- Two separate trust domains — a stolen user token cannot push telemetry, and a
  stolen device key cannot read another building's data.
- All traffic is HTTPS. Building-scoped authorization is enforced on every endpoint
  (`building.user_id === request user`).
- Full pre-production checklist: run `/vibe-security` before deploying.

---

## 7. Technology choices

| Layer | Technology | Rationale |
|---|---|---|
| Edge runtime | Raspberry Pi / Python agent + SQLite | Cheap, offline-durable, widely serviceable in TZ |
| Edge ↔ sensors | Modbus RTU / GPIO / MQTT | Standard industrial + DIY sensor interfaces |
| Cloud API | Laravel 13, PHP 8.3 | Team familiarity, batteries-included, Sanctum |
| Database | MySQL 8 | Reliable relational store; time-series in `sensor_readings` |
| Mobile | SwiftUI (iOS), React Native (Android) | Native iOS + cross-platform Android |
| Auth | Sanctum (users), device key + HMAC (edge) | Two trust domains |
| Payments | M-Pesa (Daraja API) | Dominant mobile money in Tanzania |
| Notifications | Push (APNs/FCM) | Manager alerting |

---

## 8. Roadmap

- **Phase 1 (now)** — Monitoring, alerts, manual remote control, edge sync ingestion,
  edge + cloud-mirror automation engine. *(Backend slice in this repo.)*
- **Phase 2** — Digital sub-metering, M-Pesa automated billing, web dashboard,
  push notifications.
- **Phase 3** — Predictive early-warning analytics (trend/anomaly detection),
  fleet/firmware management for edge devices.
