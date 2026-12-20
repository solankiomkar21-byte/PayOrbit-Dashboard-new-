# PAYORBIT — PHASE 1 TECHNICAL DATABASE ARCHITECTURE (`trade_intel.sqlite`)

**Phase 1 Scope:** Global Trade Data Foundation & Hybrid Storage  
**SQLite Engine:** Node `v24.14.1` built-in `node:sqlite` (`DatabaseSync`)  
**Migration Schema Version:** `v6` (`001`..`006`, adding micro-scaled FX history dedupe & immutable calculation scenario fields)

---

## 1. Hybrid Ownership Boundary (`db.json` vs `trade_intel.sqlite`)

PayOrbit maintains strict separation between existing **Phases 1–5 Banking Workflow & Treasury state** and new **Global Trade Intelligence state**:

| Concern | Authoritative Store | Owned Entities | Notes |
| :--- | :--- | :--- | :--- |
| **Auth, Sessions & RBAC** | `server/data/db.json` & `sessions.json` | `users`, `banks`, `companies`, `memberships` | Unchanged at `schemaVersion: 5`. No user passwords or session hashes are duplicated into SQLite. |
| **Banking Workflows & Treasury** | `server/data/db.json` | `requests` (`PO-REQ-*`), `documents`, `queries`, `decisions`, `bankAssignments`, `activityEvents`, `notifications`, `transactions`, `batches`, `payouts`, `virtualAccounts`, `riskFlags`, `amlRules`, `settings` | 100% preserved for Phases 1–5. |
| **Data Provenance & Sync** | `server/data/trade_intel.sqlite` | `schema_migrations`, `data_sources`, `data_import_jobs`, `data_update_logs`, `verification_records` | Tracks provider URLs, license terms, retrieval/effective/verification dates, provenance, and freshness status. |
| **Trade Reference & Intelligence** | `server/data/trade_intel.sqlite` | `countries`, `currencies`, `hs_codes`, `national_tariff_codes`, `tariff_schedules`, `tariff_components`, `trade_agreements`, `rules_of_origin`, `government_schemes`, `scheme_eligibility_rules`, `regulatory_requirements`, `document_requirements`, `fx_rates`, `fx_rate_history` | Normalized, indexed SQL storage. |
| **Company-Scoped Trade Ops** | `server/data/trade_intel.sqlite` | `company_trade_profiles`, `importer_profiles`, `exporter_profiles`, `company_compliance_deadlines`, `products`, `trade_calculations`, `trade_orders`, `shipments`, `shipment_events`, `document_vault`, `document_alerts`, `counterparties`, `business_trust_records`, `disputes`, `appeal_records` | Linked logically to `db.json` via `company_id` and verified against `req.user` + `db.json` bank assignments. Single company supports dual-role Importer & Exporter operational profiles without duplicating auth or companies. |

---

## 2. Maintainable Repository / Service Architecture (PostgreSQL Migration Ready)

- **Driver Layer (`server/trade/dbClient.js`):** Standardizes SQL execution onto `.query(sql, params)`, `.get(sql, params)`, `.run(sql, params)`, `.exec(sql)`, and `.transaction(fn)` using ANSI SQL and positional `?` placeholders. Future migration to PostgreSQL (`pg.Pool`) requires implementing only a matching `PgDbClient` adapter that translates `?` -> `$1..$n`.
- **Repositories (`server/trade/repositories/`):**
  - `GovernanceRepository`: CRUD & audit trails for `data_sources`, `data_import_jobs`, `data_update_logs`, `verification_records`.
  - `ReferenceRepository`: Queries for countries, currencies, HS codes, tariff schedules/components, FTAs, government schemes, and FX cache.
  - `TradeOperationsRepository`: Company-scoped persistence enforcing `WHERE company_id IN (...)` in SQL.
- **Services (`server/trade/services/`):**
  - `FreshnessService`: Evaluates record validity (`CURRENT`, `SCHEDULED`, `EXPIRING_SOON`, `EXPIRED`, `SUPERSEDED`, `UNVERIFIED`, `OUTDATED`, `UNAVAILABLE`) and enforces the strict invariant that `CURATED_DEMO_REFERENCE` and `SIMULATED_FALLBACK` rows **never** resolve as `isLiveVerifiedGovernment = true`.
  - `TradeFoundationService`: Enforces RBAC company/bank isolation, delegates persistence cleanly, and exposes Admin backup/restore/migration operations.

---

## 3. Versioned Migrations, Integrity & Rollback Runbook

- Migrations live in `server/trade/migrations/`:
  - `001_initial_governance_and_reference.js` (`up` / `down`)
  - `002_company_trade_operations_and_risk.js` (`up` / `down`)
- `TradeMigrator` (`server/trade/migrator.js`) computes a deterministic SHA-256 checksum over each migration's `version`, `name`, `up`, and `down` handlers and records it in `schema_migrations`.
- **Safety Guarantees:**
  - Every migration runs inside an atomic SQL transaction (`BEGIN IMMEDIATE ... COMMIT`).
  - Checksum mismatch aborts startup/migration rather than silently mutating schemas.
  - `rollbackTo(targetVersion)` and `rollbackLast()` execute `down()` handlers in reverse version order inside transactions.
  - `verifyIntegrity()` verifies migration checksums, `PRAGMA integrity_check`, and `PRAGMA foreign_key_check`.

---

## 4. Backup & Restore Architecture (`server/trade/backup.js`)

- **Snapshot Creation:** Uses SQLite `VACUUM INTO '<file>'` to guarantee a clean, transactional online snapshot under `<dataDir>/backups/trade_intel/` plus a `.manifest.json` containing file SHA-256, `schemaVersion`, byte size, and ISO timestamp.
- **Verified Restore Procedure:**
  1. Verifies backup existence and SHA-256 checksum against `.manifest.json`.
  2. Opens an isolated SQLite handle on the backup file to verify `PRAGMA integrity_check` and `PRAGMA foreign_key_check`.
  3. Takes an automatic `pre-restore` snapshot of the current active database.
  4. Closes active DB handles cleanly, clears sidecar `-wal`/`-shm` files, atomically swaps the `.restore.tmp` copy into place, reconnects, and re-runs `checkIntegrity()`.

---

## 5. Seed Provenance & Data Governance Guarantee

Seeded prototype records in `server/trade/seed.js` represent **DEMO / REFERENCE DATA** (`CURATED_DEMO_REFERENCE` or `SIMULATED_FALLBACK`, `is_verified_government = 0`). `FreshnessService` decorates API responses with `_governance` / `_freshness` metadata detailing authority, `sourceUrl`, license, retrieval/effective dates, and statutory disclaimers so curated/demo or expired fixtures (such as the intentional 2025 USITC expired test fixture `SRC-DEMO-USITC`) can never be misread as verified live government data.
