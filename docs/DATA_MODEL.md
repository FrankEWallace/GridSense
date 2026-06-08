# GridSense — Data Model

Companion to [`ARCHITECTURE.md`](./ARCHITECTURE.md). Describes the MySQL schema:
what exists today, what the edge/automation slice adds, and the Phase-2 billing tables.

---

## 1. Entity-relationship overview

```
                            ┌──────────┐
                            │  users   │  (building managers)
                            └────┬─────┘
                                 │ 1
                                 │ owns
                                 │ *
                            ┌────▼─────┐ 1        1 ┌────────────────┐
                            │ buildings│───────────►│  edge_devices  │
                            └────┬─────┘  (one gateway per building) └──────┘
              ┌──────────────┬───┼───────────────┬──────────────────┐
              │ *            │ * │               │ *                │ *
        ┌─────▼────┐   ┌─────▼───▼──┐     ┌──────▼─────────┐  ┌─────▼──────────────┐
        │ sensors  │   │   alerts   │     │automation_rules│  │ control_commands   │
        └────┬─────┘   └────────────┘     └───────┬────────┘  └────────────────────┘
             │ 1                                   │ 1
             │ *                                   │ *
       ┌─────▼─────────┐                  ┌────────▼────────┐
       │sensor_readings│                  │ automation_logs │
       └───────────────┘                  └─────────────────┘

   Phase 2 (billing):  buildings 1─* tenants ─* meters ─* invoices ─* payments
```

Legend: `1─*` one-to-many; arrow points to the "many" side.

---

## 2. Existing tables (Phase 1, already migrated)

### `users`
Standard Laravel + Sanctum. A user is a building manager / operator.
`id, name, email (unique), password, timestamps`.

### `buildings`
A physical site under management. Holds the **current actuator state** and
**rolled-up system status** for fast dashboard reads.

| Column | Type | Notes |
|---|---|---|
| `id` | bigint PK | |
| `user_id` | FK → users | owner; cascade delete |
| `name` | string | e.g. "Serena Hotel — Main Block" |
| `address` | string | |
| `type` | enum | hotel, hospital, office, residential, commercial |
| `electricity_status` | enum | normal, warning, critical, offline |
| `water_status` | enum | normal, warning, critical, offline |
| `security_status` | enum | normal, warning, critical, offline |
| `backup_power_active` | bool | actuator state |
| `pump_status` | bool | actuator state |
| `security_armed` | bool | actuator state |
| `timestamps` | | |

### `sensors`
A measurement point inside a building.

| Column | Type | Notes |
|---|---|---|
| `id` | bigint PK | |
| `building_id` | FK → buildings | cascade delete |
| `name` | string | "Rooftop Tank A" |
| `type` | enum | electricity_meter, water_level, water_flow, motion_sensor, door_sensor, temperature, pressure |
| `unit` | string | "kW", "%", … |
| `status` | enum | normal, warning, critical, offline |
| `current_value` | decimal(10,2) | latest reading (denormalised for speed) |
| `is_active` | bool | |
| `timestamps` | | |

### `sensor_readings`
The time-series. Append-only; no `updated_at`.

| Column | Type | Notes |
|---|---|---|
| `id` | bigint PK | |
| `sensor_id` | FK → sensors | cascade delete |
| `value` | decimal(10,2) | |
| `recorded_at` | timestamp | **device** timestamp; default now() |
| index | | `(sensor_id, recorded_at)` |

### `alerts`
A monitoring event needing attention.

| Column | Type | Notes |
|---|---|---|
| `id` | bigint PK | |
| `building_id` | FK → buildings | cascade delete |
| `title`, `message` | string / text | |
| `severity` | enum | low, medium, high, critical |
| `category` | enum | electricity, water, security, system |
| `is_acknowledged` | bool | |
| `acknowledged_at` | timestamp nullable | |
| `timestamps` | | |
| index | | `(building_id, is_acknowledged)` |

---

## 3. New tables (this edge/automation slice)

### `edge_devices`
The gateway installed in a building. One-to-one with `buildings` in practice.
Authenticates telemetry sync.

| Column | Type | Notes |
|---|---|---|
| `id` | bigint PK | |
| `building_id` | FK → buildings | cascade delete |
| `identifier` | string unique | stable hardware ID, e.g. `gs-edge-0001` |
| `name` | string | "Serena Main Block Gateway" |
| `api_key_hash` | string | **hashed** device key (never store plaintext) |
| `status` | enum | online, offline, provisioning |
| `firmware_version` | string nullable | |
| `last_seen_at` | timestamp nullable | last successful authenticated request |
| `last_sync_at` | timestamp nullable | last accepted telemetry batch |
| `last_client_seq` | unsigned bigint | high-water mark for idempotent ingest |
| `timestamps` | | |

A nullable `edge_device_id` is also added to **`sensors`** so each sensor can be
attributed to the device that reports it (null = cloud/demo sensor).

### `automation_rules`
A threshold → action rule. Authored in the cloud, evaluated at the edge (and mirrored
in the cloud for demo buildings).

| Column | Type | Notes |
|---|---|---|
| `id` | bigint PK | |
| `building_id` | FK → buildings | cascade delete |
| `name` | string | "Low tank → start pump" |
| `category` | enum | electricity, water, security, system |
| `sensor_type` | enum | which sensor type the trigger watches |
| `operator` | enum | `lt, lte, gt, gte, eq` |
| `threshold` | decimal(10,2) | compared against the sensor value |
| `action` | enum | activate_pump, deactivate_pump, switch_backup_power, arm_security, notify_only |
| `alert_severity` | enum | severity of the alert raised when it fires |
| `is_enabled` | bool | |
| `cooldown_seconds` | unsigned int | min gap between firings (anti-flap) |
| `last_triggered_at` | timestamp nullable | for cooldown |
| `timestamps` | | |

### `automation_logs`
Immutable audit trail of every rule firing.

| Column | Type | Notes |
|---|---|---|
| `id` | bigint PK | |
| `automation_rule_id` | FK → automation_rules | cascade delete |
| `building_id` | FK → buildings | cascade delete |
| `sensor_value` | decimal(10,2) | value that tripped the rule |
| `action` | string | action taken |
| `outcome` | enum | executed, skipped_cooldown, failed |
| `source` | enum | edge, cloud_mirror |
| `triggered_at` | timestamp | |

> **`control_commands`** (cloud → edge queue) is specified in
> [`EDGE_SYNC.md` §5](./EDGE_SYNC.md). It is part of the same slice's design but the
> queue table is introduced alongside the remote-control work; this slice ships the
> ingestion + automation path first.

---

## 4. Phase 2 — M-Pesa sub-metering & billing (design only)

Not yet migrated. Sketched here so the model is complete.

### `tenants`
Occupant being billed in a shared building.
`id, building_id FK, name, contact_phone (M-Pesa MSISDN), unit_label, is_active, timestamps`

### `meters`
A logical sub-meter assigned to a tenant, fed by one or more sensors.
`id, building_id FK, tenant_id FK nullable, sensor_id FK, utility enum(electricity,water), tariff_per_unit decimal, timestamps`

### `invoices`
A billing period's charge for a tenant.
`id, tenant_id FK, meter_id FK, period_start date, period_end date, units_consumed decimal, amount decimal, currency default 'TZS', status enum(draft,sent,paid,overdue), due_date date, timestamps`

### `payments`
An M-Pesa transaction settling (part of) an invoice.
`id, invoice_id FK, mpesa_receipt string unique, msisdn string, amount decimal, status enum(pending,success,failed), raw_callback json, paid_at timestamp nullable, timestamps`

Billing flow: meter readings → period rollup → `invoice` → STK push via M-Pesa Daraja
→ callback creates `payment` → invoice marked `paid`.

---

## 5. Indexing & retention notes

- `sensor_readings` is the high-volume table. Keep the `(sensor_id, recorded_at)`
  index; consider monthly partitioning or a downsampling/rollup job in Phase 3.
- Ingest idempotency relies on `edge_devices.last_client_seq`; the sync endpoint
  rejects/ignores batches at or below the stored high-water mark.
- Cascade deletes flow building → sensors → readings, and building → alerts/rules/logs,
  so removing a building cleans up fully.
