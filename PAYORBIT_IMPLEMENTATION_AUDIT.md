# PayOrbit Implementation Audit Report (Phase 0)

**Date:** 2026-12-16  
**Scope:** Evidence-based repository audit of existing PayOrbit codebase against `PayOrbit_PRD_v1` and `PayOrbit_TRD_v1`.  
**Workspace Root:** `c:\Users\solan\Downloads\PayOrbit-Dashboard-main\PayOrbit-Dashboard-main`  
**Status:** Audit Complete — Awaiting explicit approval before any code changes.

---

## 1. Executive Summary

The existing PayOrbit repository is a **working, lightweight React 18 + Vite 6 + Express 4 prototype** focused on cross-border inward remittance tracking for two Indian SaaS/export entities (`Apex Global Exports Pvt. Ltd.` and `Zenith SaaS Labs India`), backed by a JSON file (`server/data/db.json`).

While the existing Treasury Dashboard, Transactions, Settlements, Payouts, Customers, FIRC Tracker, AML Queue, Compliance View, Settings, and Audit ZIP Export provide a clean visual foundation and genuine disk persistence for basic treasury operations, **the core P0 requirement of the PRD and TRD — the two-sided Cross-Border Banking Workflow Orchestration Platform connecting Importer/Exporter Customers and Bank Officers — is completely absent.**

Specifically:
- **0%** of the Banking Request lifecycle (`DRAFT` → `SUBMITTED` → `UNDER_REVIEW` → `ACTION_REQUIRED` → `RESUBMITTED` → `APPROVED` → `PROCESSING` → `COMPLETED` / `REJECTED` / `CANCELLED`) exists.
- **0%** of Document Upload, storage, versioning, checklist validation, and preview exists.
- **0%** of Bank Queries, Customer Replies, Activity Timelines, and In-App Notifications exists.
- **Only 2 roles exist** (`admin`, `auditor`); `customer` (Importer/Exporter) and `bank_officer` roles and their dedicated portals do not exist.

---

## 2. Existing Architecture Verification

Comparing TRD Section 2 ("Presentation Claims – Verify in Code") against actual repository files:

| Claimed Component | Verified Reality in Code | Evidence |
|---|---|---|
| **Frontend: React 18 + Vite 6** | **Confirmed.** `react@^18.3.1`, `react-dom@^18.3.1`, `vite@^6.0.0` (resolved `v6.4.6`). `npm run build` succeeds in 5.01s. | `package.json`, `vite.config.js` |
| **Source Layout** | **Flat root layout** (no `src/` directory). All `.jsx`, `.css`, and `index.html` reside directly at project root. | `App.jsx`, `main.jsx`, `index.css` |
| **Routing & Navigation** | **No router library.** Uses React state `currentPage` in `App.jsx` (`AppShell`) with `React.lazy()` + `Suspense`. | `App.jsx` (lines 9–27, 47–71) |
| **Charts & Contexts** | **Confirmed.** `recharts@^2.14.1` used in `Dashboard.jsx`. `PayOrbitContext.jsx` + `CurrencyContext.jsx`. Light/dark themes via `[data-theme]` in `index.css`. | `Dashboard.jsx`, `PayOrbitContext.jsx`, `CurrencyContext.jsx`, `index.css` |
| **Backend: Node + Express** | **Confirmed.** `express@^4.21.0`, `cors@^2.8.5`, ESM (`"type": "module"`), running on `127.0.0.1:3001`. Vite proxies `/api` to `http://127.0.0.1:3001`. | `server/index.js`, `vite.config.js` |
| **Persistence: `server/data/db.json`** | **Confirmed, with caveats.** Loaded once on server startup into memory (`let state = loadState()`) and saved synchronously (`fs.writeFileSync`). No atomic write, no lock, no backup. | `server/index.js` (lines 68–89), `server/data/db.json` |
| **Authentication: Bearer-token** | **Confirmed, in-memory only.** `sessions = new Map()` maps `crypto.randomUUID()` tokens to user objects. All tokens vanish on server restart; no expiry. | `server/index.js` (lines 25, 91–95, 128–131) |
| **Authorization: `requireAuth` / `requireAdmin`** | **Confirmed for 2 roles only.** `admin` (`Treasury Admin`) and `auditor` (`Compliance Auditor`, read-only `403` on writes). No company or bank scoping. | `server/index.js` (lines 97–109) |
| **Audit Export: `GET /api/audit-pack`** | **Confirmed.** Custom zero-dependency STORE ZIP generator (`server/zip.js`) returning `01_compliance_summary.json` + 3 CSVs. Tested `200 OK` (2,412 bytes). | `server/index.js` (lines 149–195), `server/zip.js` |

---

## 3. Verification of Existing Technical Behavior

Runtime and static checks performed during audit:
1. **Build Check (`npm run build`)**: Passed cleanly (459 modules transformed, dist chunks generated).
2. **API Health & Endpoints**: Started `node server/index.js`:
   - `GET /api/health` returned `200 OK` (`{"status":"ok","service":"payorbit-api","dbPath":"server/data/db.json"}`).
   - `POST /api/auth/login` succeeded for `admin@payorbit.in` (`role: admin`) and `auditor@payorbit.in` (`role: auditor`).
   - `GET /api/state` returned 8 transactions from `server/data/db.json`.
   - `PUT /api/settings` as `auditor` returned `403 Forbidden` (server-side RBAC enforced for existing admin routes).
   - `GET /api/audit-pack?exporterId=exp-1` returned `200 OK` with 2,412-byte ZIP payload.
3. **Persistence Divergence Observed**: In `server/data/db.json`, `TX-1004` is currently `"Pending"` / `"Pending Invoice"`, whereas `DEFAULT_STATE` in `server/index.js` seeds `TX-1004` as `"Blocked"` / `"AML Hold"`. This proves `db.json` was previously mutated and persisted across restarts, confirming persistence works for existing mutations—while also showing why `AML Queue` currently looks empty on startup.

---

## 4. Working Functionality vs. Broken / Misleading / Missing Functionality

### 4.1 What Actually Works End-to-End
- Login / logout flow with Bearer token stored in `localStorage` (`payorbit_session_token`).
- Switching between `exp-1` (`Apex Global Exports Pvt. Ltd.`) and `exp-2` (`Zenith SaaS Labs India`) in the top `Navbar`.
- Creating customers (`POST /api/customers`), simulating inward payments (`POST /api/transactions` with `> $25,000` auto-hold), settling pending transactions into batches (`POST /api/settlements/settle`), creating payouts (`POST /api/payouts`), updating settings (`PUT /api/settings`), and releasing AML holds (`POST /api/fraud/:txId/release`), all persisting to `server/data/db.json`.
- Downloading a valid ZIP audit package (`GET /api/audit-pack`) filtered by `exporterId` and date range.
- Light/Dark theme switching and global USD/INR display toggle.

### 4.2 Broken, Buggy, or Misleading Behavior
1. **Hardcoded Credentials in Client JS (`LoginScreen.jsx`)**: Plaintext passwords (`payorbit2025`, `audit2025`) are embedded directly in `LoginScreen.jsx` and shipped in the frontend bundle.
2. **Silent Error Swallowing (`PayOrbitContext.jsx`)**: `addCustomer`, `addTransaction`, `issueFirc`, `releaseBlockedTx`, `settlePendingBatch`, and `addPayout` ignore non-OK API responses and show no error banner/toast to the user.
3. **Hardcoded Transaction Month (`server/index.js:229`)**: Every newly created transaction is stored with `month: 'Apr'` regardless of the actual date, and `Dashboard.jsx` only charts `['Mar', 'Apr']` dynamically while hardcoding `Nov`–`Feb` in `PayOrbitContext.jsx`.
4. **FIRC Issuance Side-Effect (`server/index.js:249`)**: `POST /api/firc/:txId/issue` clears `tx.status === 'Blocked'` to `'Pending'` without going through AML review, bypassing the Fraud/AML control.
5. **Misleading Compliance & Real-Rail Copy**:
   - `ComplianceViews.jsx`: `"Signed PDF Ready"` for FIRC; `"Daily T+1 sweep verified"` hardcoded as `'Compliant'`.
   - `Settings.jsx`: `"Auto-dispatch signed e-FIRC PDFs upon AD-I Bank settlement"`.
   - `VirtualAccounts.jsx`: Displays unmasked realistic account/routing/IBAN/BIC numbers without `DEMO` / `Simulated` labels.
   - `CurrencyContext.jsx`: Fetches live rates from external third-party endpoints (`open.er-api.com`, `cdn.jsdelivr.net`), without indicating simulated/indicative FX rates in an FX Engine view.
6. **ID Generation Vulnerability (`server/index.js`)**: Uses `array.length` (`TX-${1001 + state.transactions.length}`), which causes ID collisions if items are ever deleted or filtered.
7. **No `404` / Fallback Route or Error Boundary**: Backend returns default Express HTML 404 on unknown `/api/*` routes; frontend lacks a React ErrorBoundary.

### 4.3 Completely Missing Functionality (Against PRD & TRD)
1. **4-Role Architecture & Scoping**: No `customer` (Importer/Exporter) or `bank_officer` roles; no registration/demo login endpoint without exposed passwords; no company membership isolation; no bank assignment isolation; no dedicated role-based navigation menus.
2. **Core Banking Request Workflow (P0)**: No `Request` entity (`PO-REQ-*`), no 10-state machine (`DRAFT` .. `CANCELLED`), no customer request form, no bank selection, no request detail workspace.
3. **Document Center & Secure File Storage (P0)**: No multipart/file upload, no MIME/signature/size validation, no versioned document history, no missing-document checklist, no authorized preview/download endpoint outside static paths.
4. **Two-Sided Query & Decision Loop (P0)**: No bank officer inbox, no document review status (`accepted`/`rejected`/`clarification_required`), no bank queries (`ACTION_REQUIRED`), no customer reply + resubmission (`RESUBMITTED`), no approval/rejection with mandatory reason, no processing/completion stages, no internal officer notes.
5. **Shared Activity Timeline & Notifications (P0)**: No append-only `ActivityEvent` ledger, no `Notification` service or unread badge/drawer, no request summary download.
6. **P1 Enhancements**: No transaction detail view linked to banking requests, no dedicated FX Engine calculator/trends view, no Admin user/bank/checklist management, no Auditor read-only dedicated navigation or request/document/activity audit export.
7. **P2 Intelligence**: No simulated OCR/invoice extraction + mismatch detection (`extractionMode: 'simulated'`), no bank-wise configurable document checklists, no Business Trust & Risk Intelligence module (with dispute/appeal safeguards).

---

## 5. Reusable Components & Assets to Preserve

The existing codebase has high-quality visual primitives that should be preserved and extended rather than rewritten:
- **Design System (`index.css`)**: Clean light/dark CSS variable system (`--surface`, `--surface-light`, `--primary`, `--border`, `.card`, `.metrics-grid`, `.data-table`, `.badge-*`, `.btn-*`, `.form-input`, animations).
- **Layout Shell (`App.jsx`, `Sidebar.jsx`, `Navbar.jsx`, `LoadingScreen.jsx`)**: Responsive sidebar + header + lazy-loaded main content area. `Sidebar.jsx` can be generalized to render role-specific navigation sections cleanly.
- **SVG Icon Library (`Icons.jsx`)**: Crisp Feather-style inline SVG icons + `BrandMark`. Easily extensible with icons for Inbox, Bell, Upload, CheckCircle, AlertCircle, Clock, FileText, etc.
- **Contexts (`PayOrbitContext.jsx`, `CurrencyContext.jsx`)**: Clean React context pattern; `PayOrbitContext` can be refactored/expanded to expose role-aware portals, requests, notifications, and error handling.
- **ZIP Builder (`server/zip.js`)**: Zero-dependency valid ZIP archive generator — directly reusable for expanding `GET /api/audit-pack` to include Banking Requests, Document Metadata, and Activity Logs.
- **Existing Treasury Views**: `Dashboard.jsx`, `Transactions.jsx`, `Settlement.jsx`, `VirtualAccounts.jsx`, `Payouts.jsx`, `Customers.jsx`, `ComplianceViews.jsx`, `Settings.jsx` — all work and should be preserved and connected to the shared workflow data model.

---

## 6. Recommended Implementation Sequence

Follow the PRD/TRD phased sequence without breaking the runnable app at any phase:

1. **Phase 1 — Safe Foundation**: Back up `server/data/db.json`; introduce schema migration; implement hashed passwords (`crypto.scryptSync`) + persistent/expiring sessions; implement 4 roles (`customer`, `bank_officer`, `admin`, `auditor`) with strict company & bank scoping; remove hardcoded passwords from `LoginScreen.jsx`; implement centralized Request State Machine, Demo Banks, Companies/Memberships, Activity Events, Notifications, and secure Document Storage directory (`server/uploads/`).
2. **Phase 2 — Customer Portal**: Role-specific navigation; Customer Overview; Create Request form (`PO-REQ-*`); Document Upload + Checklist + Versioning + Preview; Request Detail + Timeline + Query Reply/Resubmission; Notifications & Request Summary download.
3. **Phase 3 — Bank Officer Portal**: Role-specific navigation; Bank Request Inbox with status tabs/filters; Request Review detail; Document review actions; Query creation (`ACTION_REQUIRED`) + internal notes; Approve/Reject (with reason) + Processing/Completed transitions + simulated UTR/reference generation.
4. **Phase 4 — Shared Workflow Synchronization & Admin/Auditor Portals**: Real-time/polling refresh & synchronized timeline/notifications across portals; Admin portal (Users, Banks, Companies, Checklists, Demo Seed Reset, Platform Analytics); Auditor read-only portal + expanded Audit ZIP Export.
5. **Phase 5 — Existing Module Integration & Guardrails**: Reconcile Dashboard KPIs & charts cleanly with seed data; link Transactions to Requests; mask Virtual Accounts; add FX Engine calculator/indicative view; add DEMO/Simulated labels across FIRC, Settlements, Payouts, AML, and PA-CB Compliance; fix `FIRC` status side-effect & `month` bug.
6. **Phase 6 — P2 Intelligence**: Simulated Invoice Extraction (`extractionMode: 'simulated'`) with manual confirmation & mismatch warnings; Bank-wise configurable document checklists; Fictional Business Trust & Risk Intelligence with verification provenance and dispute/appeal flow.
7. **Phase 7 — QA, Security Testing & Presentation Rehearsal**: Automated unit & integration tests for state transitions, RBAC, IDOR, file upload validation, and full 30-step End-to-End Acceptance Scenario rehearsal.
