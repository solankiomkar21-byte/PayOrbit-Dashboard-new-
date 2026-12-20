# Proposed Implementation Roadmap

**Date:** 2026-12-16  
**Approach:** Incremental enhancement of the existing PayOrbit React + Express + `db.json` application, keeping the app runnable and verified after every phase.

---

## Architecture Principles & Design Decisions

1. **Preserve Existing Stack**: Keep React 18 + Vite 6 + Recharts + Express 4 + `server/data/db.json` (enhanced with atomic writes, backups, and schema versioning) rather than rewriting or introducing a heavy external DB.
2. **Modular Backend Structure**: Split growing backend logic out of monolithic `server/index.js` into clean ESM modules under `server/`:
   - `server/auth.js` (scrypt password hashing, persistent expiring sessions in `server/data/sessions.json` or `db.json`, rate limiting, role/scope middleware)
   - `server/workflow.js` (centralized Request State Machine, valid transitions, role guards, activity logger)
   - `server/storage.js` (atomic JSON persistence, backup helper, seed data, secure file upload/download outside public dir)
   - `server/routes/*.js` (auth, requests, documents, queries, notifications, admin, treasury, audit)
3. **Role-Specific Frontend Portals**: Retain `App.jsx`, `Sidebar.jsx`, `Navbar.jsx`, and `index.css` visual identity; split portal views cleanly into `src/` or root `components/` / `pages/` modules (keeping existing root paths compatible or cleanly organized) with role-gated navigation matching Section 10 of the Master Prompt.
4. **One Shared Source of Truth**: Both Customer and Bank Officer portals read/write the exact same `requests`, `documents`, `queries`, `decisions`, `activityEvents`, and `notifications` collections in `db.json`.

---

## Phased Execution Plan

### Phase 1 — Foundation, Auth, RBAC & Data Model
- **Backup & Migration**: Copy existing `server/data/db.json` to `server/data/db.backup.json` and add backward-compatible schema migration so existing `exporters`, `customers`, `transactions`, `batches`, `payouts`, and `settings` remain intact.
- **Core Entities**: Add `users`, `companies` (3+ fictional demo companies), `memberships`, `banks` (2+ demo banks), `requests`, `documents`, `queries`, `decisions`, `activityEvents`, `notifications`, `riskFlags`, `checklists`, and `amlRules`.
- **Auth & Security**:
  - Replace plaintext passwords with `crypto.scryptSync` + per-user salt.
  - Seed demo accounts: `demo.exporter@payorbit.test` (and 2nd exporter for isolation testing), `demo.officer@payorbit.test` (and 2nd bank officer for bank-scope testing), `demo.admin@payorbit.test`, `demo.auditor@payorbit.test` (plus compatibility aliases or documented demo login selector without shipping plaintext passwords in client code).
  - Persist sessions with expiration (`expiresAt`) and add auth rate limiting.
  - Implement server-side scope middleware: Customer (`companyId`), Bank Officer (`bankId`), Admin (full), Auditor (strictly `GET` read-only).
- **Centralized Request State Machine**:
  - Statuses: `DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `ACTION_REQUIRED`, `RESUBMITTED`, `APPROVED`, `PROCESSING`, `COMPLETED`, `REJECTED`, `CANCELLED`.
  - Transition validator enforcing `(fromStatus, toStatus, actorRole, scope, requiredFields)` + automatic append-only `ActivityEvent`.
- **Secure Document Storage**: Store uploads under `server/uploads/` (outside `public/` and `dist/`), validate MIME + magic bytes + size limit, generate UUID storage keys, and serve only via authorized `GET /api/documents/:id`.

### Phase 2 — Customer / Importer-Exporter Portal (P0)
- **Navigation**: `Overview`, `Banking Requests`, `Create Request`, `Documents`, `Notifications`, `Profile`.
- **Customer Overview**: Company/IEC profile, request status KPIs, pending action alerts (`ACTION_REQUIRED`), recent timeline activity.
- **Create / Edit Request**: Full form (Request Reference / auto `PO-REQ-XXXX`, Request Type, Import/Export, Beneficiary/Counterparty, Country, Demo Bank, Currency, Amount as decimal string/minor units, Purpose Code, Invoice Number, Invoice Date, Expected Payment Date, Description), Save Draft (`PATCH /api/requests/:id`), and Submit (`POST /api/requests/:id/submit`).
- **Document Center & Upload**: Multi-file upload (`PDF`, `JPG`, `JPEG`, `PNG`), drag/drop or file picker, progress feedback, category selection (Commercial Invoice, Packing List, Bill of Lading, Shipping Bill, Purchase Order, LC, Certificate of Origin, Other), version history (replacing creates v2, v3...), missing-document checklist indicators, and secure preview modal.
- **Request Detail & Query Response**: View officer comments/queries, reply with text + upload corrected documents, and resubmit (`RESUBMITTED`), plus printable/downloadable Request Summary (HTML/JSON/text).

### Phase 3 — Bank Officer Portal (P0)
- **Navigation**: `Overview`, `Request Inbox`, `Under Review`, `Action Required`, `Approved`, `Completed`, `Customers`, `Reports`.
- **Scoped Request Inbox**: Displays only requests assigned to the officer's `bankId` with status tabs, search, and overdue/due-date indicators.
- **Request Review Workspace**: Full customer/company metadata, transaction details, document checklist with per-document review actions (`Verified` / `Needs Correction` / `Missing`), secure document preview, and internal officer notes (hidden from Customer via `visibility: 'internal'`).
- **Query & Decision Actions**:
  - Claim / Start Review (`SUBMITTED` / `RESUBMITTED` → `UNDER_REVIEW`).
  - Raise Query (`UNDER_REVIEW` → `ACTION_REQUIRED`), creating `Query` + `Notification` for customer.
  - Approve (`UNDER_REVIEW` → `APPROVED` with simulated approval reference), Move to Processing (`PROCESSING` with simulated UTR/bank ref), Complete (`COMPLETED`), or Reject (`REJECTED` with mandatory reason).

### Phase 4 — Shared Workflow Synchronization, Admin & Auditor Portals (P0/P1)
- **Synchronized State & Notifications**: Unread notification bell/badge in Navbar + Notification Center view; automatic refresh/polling (plus immediate refresh after mutations) so changes by Officer reflect immediately in Customer view and vice versa.
- **Admin Portal**: Navigation (`Overview`, `Users`, `Banks`, `Customers`, `Requests`, `Compliance`, `Audit Logs`, `Settings`). Manage demo users, banks, companies, document checklists, view system-wide requests, and trigger Admin-only Demo Seed Reset (`POST /api/admin/reset-demo`).
- **Auditor Portal**: Navigation (`Overview`, `Transactions`, `Banking Requests`, `Documents`, `Compliance`, `Audit Logs`, `Exports`). Read-only access across requests, document version histories, queries, decisions, append-only activity logs, and expanded Audit ZIP Export.

### Phase 5 — Existing Module Integration & Guardrails (P1)
- **Preserve & Connect**:
  - `Dashboard.jsx`: Reconcile KPIs and monthly charts cleanly with seeded data (eliminate hardcoded static Nov–Feb mismatch or clearly label seeded historical baseline + fix `month` calculation from actual `tx.date`).
  - `Transactions.jsx`: Link transactions to `requestId`, show transaction detail drawer with bank/documents/timeline, support multi-currency display.
  - `VirtualAccounts.jsx`: Mask account/routing/IBAN numbers (`****8829`) and add explicit `DEMO / SIMULATED` banner.
  - `FX Engine`: Add dedicated FX calculator & currency pairs view (or modal/sub-view) clearly labelled `Indicative / Simulated Rates`, removing silent dependency on live external FX APIs.
  - `Settlement.jsx` & `Payouts.jsx`: Add `Simulated Tracking Only` labels, expected dates, confirmation dialogs, and disable misleading live-execution claims.
  - `ComplianceViews.jsx`: Fix FIRC side-effect bug (`server/index.js:249`), replace `"Signed PDF Ready"` with downloadable DEMO FIRC summary, add configurable demo rules & review notes to AML Queue, and add informational disclaimer to PA-CB Compliance Posture.
  - `Audit Pack`: Include `05_banking_requests.csv`, `06_document_metadata.csv`, and `07_activity_logs.csv`, enforce role/company scope, and escape CSV formula prefixes.

### Phase 6 — P2 Intelligence Layer
- **Smart Document Intelligence**: Simulated invoice field extraction (`invoiceNumber`, `invoiceDate`, `exporter`, `importer`, `currency`, `amount`, `extractionMode: 'simulated'`), automated mismatch warnings (amount/currency/invoice ref vs. request), missing mandatory document alerts, bank-wise checklist templates, and mandatory human confirmation toggle.
- **Business Trust & Risk Intelligence**: Fictional company verification profiles, trade references, documented payment delay/dispute records with provenance (`source`, `verificationStatus`), business right-of-response, and formal appeal workflow (strictly avoiding unverified defaulter blacklists).

### Phase 7 — QA, Security Verification & Presentation Rehearsal
- Write automated Node test suite (`node --test`) covering:
  - State machine transitions (valid & invalid).
  - Negative RBAC & IDOR tests (Customer A cannot read Customer B; Customer cannot approve; Officer Bank A cannot access Bank B; Auditor gets `403` on all mutations; unauthenticated/unauthorized user cannot download `/api/documents/:id`).
  - Document upload validation (reject `.exe`/`.js`/oversized files, verify version increment on replacement).
  - Full 30-step End-to-End Acceptance Scenario test against live Express server + persistence across restart.
- Verify responsive layouts (desktop, tablet, mobile) and zero console/backend errors.
