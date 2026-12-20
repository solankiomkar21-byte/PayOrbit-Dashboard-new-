# Phase 6E-G Implementation Report — Request Status Engine

**Status:** COMPLETE — Ready for Gate Review (Stopped before Phase 6E-H)  
**Scope:** Centralized deterministic status transition matrix, append-only status history ledger, persisted role-scoped notifications, priority-based SLA tracking, customer resubmission/cancellation loops, and officer/admin request closure.

---

## 1. Summary of Changes

### Database & Migration (`v19`)
- **`server/trade/migrations/019_request_status_engine_6e_g.js`** (registered in **`server/trade/migrations/index.js`**):
  - Additively adds `sla_due_at`, `resubmission_count`, `cancelled_at`, and `closed_at` to `banking_requests`.
  - Creates **`banking_request_status_history`** (append-only transition ledger with partial unique idempotency index on `(banking_request_id, idempotency_key)`).
  - Creates **`banking_request_notifications`** (persisted role- and scope-isolated notifications triggered inside the same DB transaction as transitions).
  - Backfills one `INITIAL_BACKFILL` history row per pre-existing request with none.
  - Safe `down(db)` rollback restores `v18`.

### Status Engine Service & Integration
- **`server/trade/services/RequestStatusEngineService.js`**:
  - Single authoritative transition matrix across all 10 stages (`DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `ADDITIONAL_INFORMATION_REQUIRED`, `RESUBMITTED`, `UNDER_PROCESSING`, `COMPLETED`, `REJECTED`, `CANCELLED`, `CLOSED`).
  - Terminal locks (`CANCELLED`, `CLOSED`), role & ownership/relationship RBAC (Auditor strictly read-only `403`), optimistic concurrency (`version_stamp`), idempotency key reuse, priority-based SLA computation (`URGENT` 12h, `HIGH` 24h, `NORMAL` 48h), and transactional notification dispatch.
  - Methods: `getAllowedTransitions`, `getStatusHistory`, `executeTransition`, `recordInitialSubmissionHistory`, `listNotifications`, `markNotificationRead`.
- **`server/trade/createTradeFoundation.js`** & **`server/app.js`**:
  - Instantiates `statusEngine` and injects it into `TradeBankingRequestService`, `BankOfficerWorkspaceService`, and `createTradeBankingRequestsRouter`.
- **`server/trade/services/BankOfficerWorkspaceService.js`**:
  - Routes `performOfficerAction` through `statusEngine.executeTransition` so all officer stage updates automatically record status history, SLA updates, and notifications.
- **`server/trade/services/TradeBankingRequestService.js`**:
  - Calls `statusEngine.recordInitialSubmissionHistory` inside `submitRequest`.

### API Endpoints (`server/routes/tradeBankingRequests.js`)
- `GET /api/trade/banking-requests/notifications` (`?unreadOnly=true`)
- `POST /api/trade/banking-requests/notifications/:notifId/read`
- `GET /api/trade/banking-requests/:id/allowed-transitions`
- `GET /api/trade/banking-requests/:id/status-history`
- `POST /api/trade/banking-requests/:id/resubmit` (Customer: `ADDITIONAL_INFORMATION_REQUIRED -> RESUBMITTED`)
- `POST /api/trade/banking-requests/:id/cancel` (Customer: `DRAFT | SUBMITTED | ADDITIONAL_INFORMATION_REQUIRED -> CANCELLED`)
- `POST /api/trade/banking-requests/:id/close` (Bank Officer / Admin: `COMPLETED | REJECTED -> CLOSED`)

### Frontend UI
- **`portals/trade/TradeBankingRequestsView.jsx`**: Added Customer **Resubmit to Bank Officer** panel (when `ADDITIONAL_INFORMATION_REQUIRED`), **Cancel Request** control (when cancellable), and **Status Engine History** card with resubmission count + SLA badge.
- **`portals/trade/OfficerBankingWorkspaceView.jsx`**: Added **Close Request** button (when `COMPLETED` or `REJECTED`) and **Status Engine History** card with SLA badge.

---

## 2. Verification Results

| Check | Result |
| --- | --- |
| `node --test tests/phase6e_g_request_status_engine.test.js` | **3/3 passed** (migration `v19` up/down/restore, full lifecycle + notifications + SLA + idempotency, RBAC/invalid transitions/cancel) |
| `npm test` (`node --test tests/*.test.js`) | **72/72 passed**, `0` failed, `0` skipped (`27,605 ms`) |
| `npm run build` | **Exit `0`** (`508` modules transformed in `9.40s`) |
| `server/data/db.json` `schemaVersion` | **`5` preserved** |

**Not checked in this turn:** Live browser UI walkthrough for the new 6E-G resubmission/cancel/close controls (verified via unit/integration tests and Vite production build).

---

## 3. Next Gate
**Phase 6E-H (Compliance, Audit & Governance)** has **not** been started and awaits explicit approval.
