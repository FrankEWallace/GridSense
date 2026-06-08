# GridSense — Edge ↔ Cloud Sync Contract

Companion to [`ARCHITECTURE.md`](./ARCHITECTURE.md) and [`DATA_MODEL.md`](./DATA_MODEL.md).
This is the wire contract between an **edge device** (Tier 1) and the **cloud API**
(Tier 2). It is intentionally small, idempotent, and offline-tolerant.

---

## 1. Principles

1. **Edge is authoritative in the moment; cloud is the durable record.** Sync never
   blocks a building-safety decision.
2. **Batch, don't stream.** The edge buffers locally and ships batches — cheap on
   metered/intermittent links.
3. **Idempotent ingest.** Every reading carries a monotonic `client_seq`. Re-sending a
   batch (after a dropped response) never double-counts.
4. **One round trip does both directions.** The sync *response* carries pending control
   commands and the current rule set down to the edge.
5. **Trust nothing from the client.** Device key + HMAC signature; cloud stamps its own
   `received_at`.

---

## 2. Authentication

Each edge device is provisioned with:
- `identifier` — stable ID, e.g. `gs-edge-0001` (sent in the `X-Device-Id` header).
- `device_key` — a long random secret shown **once** at provisioning. The cloud stores
  only `api_key_hash`. Sent in the `X-Device-Key` header.

Every request additionally carries an HMAC over the raw body:

```
X-Signature: sha256=<hex( HMAC-SHA256(device_key, raw_request_body) )>
```

The server recomputes the HMAC with the stored key and rejects on mismatch — this
authenticates the body and blocks tampering/replay even if TLS terminates upstream.

Auth failures → `401`. Unknown/disabled device → `403`.

> **Phase-1 note:** the shipped middleware validates `X-Device-Id` + `X-Device-Key`
> against `api_key_hash`. The `X-Signature` HMAC check is specified here and is a
> drop-in tightening for production; the demo seeder prints a usable device key.

---

## 3. Endpoint

```
POST /api/edge/sync
Content-Type: application/json
X-Device-Id:  gs-edge-0001
X-Device-Key: <device_key>
X-Signature:  sha256=<hmac>      # production
```

A single call **uploads** buffered telemetry and **downloads** commands + config.

---

## 4. Request body (edge → cloud)

```jsonc
{
  "device_time": "2026-06-09T14:32:05Z",   // edge wall clock at send
  "firmware_version": "1.0.3",

  // Append-only telemetry buffered since last successful sync.
  // client_seq is a per-device monotonic counter (never reused).
  "readings": [
    { "client_seq": 10481, "sensor_ref": "main-grid",   "value": 0.0,   "recorded_at": "2026-06-09T14:31:40Z" },
    { "client_seq": 10482, "sensor_ref": "tank-a",       "value": 41.5,  "recorded_at": "2026-06-09T14:31:42Z" },
    { "client_seq": 10483, "sensor_ref": "generator",    "value": 85.0,  "recorded_at": "2026-06-09T14:31:45Z" }
  ],

  // Alerts the edge raised locally (e.g. its own automation fired while offline).
  "events": [
    {
      "client_seq": 10484,
      "category": "electricity",
      "severity": "critical",
      "title": "Grid Power Lost",
      "message": "Grid feed 0 kW for 12s — generator engaged",
      "recorded_at": "2026-06-09T14:31:52Z"
    }
  ],

  // Results of control commands previously handed to this device.
  "command_acks": [
    { "command_id": 77, "status": "executed", "executed_at": "2026-06-09T14:30:11Z" }
  ]
}
```

- `sensor_ref` is the edge's local handle for a sensor; the cloud maps it to a
  `sensors.id` for that device's building (auto-provisioning unknown refs is optional).
- `recorded_at` is the **device** timestamp. The cloud also records `received_at`.
- Omit any array that is empty.

---

## 5. Response body (cloud → edge)

```jsonc
{
  "accepted_through_seq": 10484,   // high-water mark; edge may prune ≤ this

  // Pending remote-control commands for this building's hardware.
  "commands": [
    { "id": 78, "action": "activate_pump",        "value": true,  "issued_at": "2026-06-09T14:32:00Z" },
    { "id": 79, "action": "switch_backup_power",  "value": true,  "issued_at": "2026-06-09T14:32:01Z" }
  ],

  // Current automation rule set — edge replaces its local copy with this.
  "rules": [
    { "id": 5, "sensor_type": "water_level",     "operator": "lt", "threshold": 50, "action": "activate_pump",      "cooldown_seconds": 300, "enabled": true },
    { "id": 6, "sensor_type": "electricity_meter","operator": "eq", "threshold": 0,  "action": "switch_backup_power", "cooldown_seconds": 60,  "enabled": true }
  ],

  "config": { "sync_interval_seconds": 30 },
  "server_time": "2026-06-09T14:32:06Z"
}
```

The edge, on receiving this:
1. Marks all buffered rows with `client_seq <= accepted_through_seq` as synced (prunable).
2. Executes each `command`, then reports the outcome in the **next** request's
   `command_acks`.
3. Replaces its local rule set with `rules`.
4. Applies `config` (e.g. adjusts its sync timer).

---

## 6. Idempotency & ordering

- The cloud keeps `edge_devices.last_client_seq` (high-water mark).
- On ingest it processes only rows with `client_seq > last_client_seq`, then advances
  the mark to the max seq seen. Re-sent batches are silently de-duplicated.
- Within a batch, rows are applied in `client_seq` order.
- A command is delivered until the edge ACKs it; duplicate delivery is safe because
  commands are idempotent state-sets (`pump = true`), not toggles.

---

## 7. Offline & reconnection behaviour

| Situation | Edge | Cloud |
|---|---|---|
| Link down | Keep sampling, automating, buffering in SQLite | — |
| Link returns | Ship the whole backlog in seq order (paginated if large) | Ingest idempotently, advance high-water mark |
| Response lost after ingest | Re-send same batch next cycle | De-dupes on `client_seq` — no double count |
| Buffer very large | Send in pages of N (e.g. 500) until caught up | Accept each page, return running high-water mark |

---

## 8. Status codes

| Code | Meaning | Edge action |
|---|---|---|
| `200` | Batch accepted | Prune ≤ `accepted_through_seq`, run commands |
| `207` | Partially accepted (some rows invalid) | Prune accepted, log + drop rejected |
| `400` | Malformed body | Log, do **not** prune, alert maintainer |
| `401` | Bad device key / signature | Re-provision; do not prune |
| `403` | Device disabled | Stop syncing; local automation continues |
| `429` | Rate limited | Back off, retry with jitter |
| `5xx` | Server error | Back off, retry; keep buffering |

---

## 9. Worked example — TANESCO outage while offline

1. Internet is down. Grid meter reads `0 kW`. Edge rule #6
   (`electricity_meter eq 0 → switch_backup_power`) fires **locally** → generator
   contactor closes in seconds. Edge writes a reading, an `event` alert, and an
   automation log to its buffer.
2. Connectivity returns 8 minutes later. Edge POSTs the backlog to `/api/edge/sync`.
3. Cloud ingests readings + the critical alert, advances the high-water mark, and
   returns `accepted_through_seq`. The building now shows "Grid Power Lost / on
   generator" in the manager's app, with the correct historical timestamps.
4. The building was protected the entire time without any cloud involvement.

This is the contract the [`EdgeController@sync`](../backend/app/Http/Controllers/Api/EdgeController.php)
implementation in this repo realises for Phase 1 (telemetry ingest + automation; the
HMAC check and full command queue are the documented production hardening).
