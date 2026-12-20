# Technical Risk Report

**Date:** 2026-12-16  
**Scope:** Security, architecture, data integrity, and compliance risks identified during Phase 0 audit.

---

## 1. Critical & High Risks (Must Address in Phase 1)

### RISK-01: Plaintext Credentials in Frontend & Backend (`LoginScreen.jsx`, `server/index.js`)
- **Severity:** High (Security / PRD Violation)
- **Observation:** `LoginScreen.jsx` hardcodes `admin@payorbit.in` / `payorbit2025` and `auditor@payorbit.in` / `audit2025` directly in `useState()` and `quickLogin()` handlers. `server/index.js` stores plaintext passwords in `DEMO_USERS`.
- **Impact:** Anyone inspecting the built frontend JS bundle extracts credentials. Directly violates Master Prompt Section 13 ("Do not hardcode passwords into publicly accessible frontend code") and TRD Section 10.
- **Mitigation:** Store `scrypt` password hashes + salts server-side (`server/auth.js`). Provide a dedicated demo-login endpoint (`POST /api/auth/demo-login` restricted to demo mode env flag) or password entry form without embedding plaintext passwords in client JSX.

### RISK-02: Volatile In-Memory Sessions & Missing Expiry (`server/index.js:25`)
- **Severity:** High (Reliability / Security)
- **Observation:** `const sessions = new Map()` holds Bearer tokens only in process memory with no expiration (`TTL`).
- **Impact:** Any server restart or crash logs out every active user during a presentation. Stolen tokens never expire.
- **Mitigation:** Persist sessions (or HMAC-signed tokens / `sessions` store in `server/data/sessions.json` with `expiresAt`), and add `httpOnly; SameSite=Lax` cookie option or expiring Bearer tokens with cleanup.

### RISK-03: Missing Multi-Tenant / Role Scoping (IDOR Risk) (`server/index.js:145, 149`)
- **Severity:** High (Security / PRD Core Acceptance)
- **Observation:** `GET /api/state` dumps the entire `db.json` (all exporters, customers, transactions, settings) to any authenticated user. `GET /api/audit-pack?exporterId=...` accepts any `exporterId` without checking user ownership.
- **Impact:** Once `customer` and `bank_officer` roles are added, a naive `/api/state` endpoint would leak other companies' requests, documents, internal bank notes, and unrelated banks' queues.
- **Mitigation:** Deprecate global `/api/state` for non-Admin/non-Auditor roles (or scope `/api/state` strictly by `req.user` role/company/bank). Enforce server-side `companyId` checks for Customers and `bankId` checks for Bank Officers on every request, document, query, and export endpoint.

### RISK-04: Non-Atomic JSON Writes & Schema Migration Risk (`server/index.js:68-89`)
- **Severity:** High (Data Integrity)
- **Observation:** `saveState()` uses `fs.writeFileSync(DB_PATH, JSON.stringify(state, null, 2))` directly on `db.json`. On parse error, `loadState()` silently overwrites `db.json` with `DEFAULT_STATE`!
- **Impact:** Concurrent requests or a mid-write crash can corrupt `db.json`, causing `loadState()` to wipe all user-created requests and history.
- **Mitigation:** Back up `db.json` before Phase 1 migration; implement atomic write (write to `db.json.tmp` then `fs.renameSync`); serialize writes via an in-process write queue; never silently overwrite a corrupted `db.json` without first copying it to `db.corrupt.<timestamp>.json`.

### RISK-05: Unsafe File Upload & Document Access Risks (Upcoming P0)
- **Severity:** High (Security)
- **Observation:** Document upload does not exist yet, and Vite serves `public/` / `dist/` statically.
- **Impact:** Naive implementation using `req.body` filenames or storing files inside `public/` would allow path traversal (`../`), XSS/HTML/SVG/executable uploads, or unauthenticated direct URL access to confidential trade invoices.
- **Mitigation:** Store uploaded binaries in `server/uploads/` (outside static roots), validate extension + MIME + magic bytes (`%PDF-`, JPEG `FF D8 FF`, PNG `89 50 4E 47`), cap file size (e.g., 5–10 MB), generate UUID `storageKey`s, serve with `Content-Disposition` & `X-Content-Type-Options: nosniff` only after server-side RBAC + ownership check.

---

## 2. Medium Risks (Address in Phase 1–5)

### RISK-06: Floating-Point Money Totals (`server/index.js`, `PayOrbitContext.jsx`)
- **Severity:** Medium (TRD Section 6 Requirement)
- **Observation:** Existing `transactions`, `batches`, and `payouts` store `amountUsd` as JS numbers and sum with `+`. TRD Section 6 requires: *"Store money as decimal strings or integer minor units with explicit currency; do not use floating-point arithmetic for financial totals."*
- **Mitigation:** For all new `Request` records, store `amountMinor` (integer cents/paise) + `amount` (decimal string) + `currency` (ISO code), and compute totals using integer minor-unit arithmetic. Preserve `amountUsd` compatibility on legacy records while migrating totals cleanly.

### RISK-07: Misleading Regulatory & Real-Banking Copy (`ComplianceViews.jsx`, `VirtualAccounts.jsx`, `Settings.jsx`)
- **Severity:** Medium (PRD Guardrails)
- **Observation:** Existing UI displays unmasked account/routing/IBAN numbers (`VirtualAccounts.jsx`), `"Signed PDF Ready"` (`FircTracker`), `"Auto-dispatch signed e-FIRC PDFs"` (`Settings.jsx`), and `"Daily T+1 sweep verified"` (`ComplianceView`) without `DEMO` / `Simulated` disclaimers.
- **Mitigation:** Add persistent `DEMO MODE` banner in the app shell, mask account coordinates, and clearly label simulated FIRC summaries, settlements, payouts, FX rates, and PA-CB posture as `DEMO / Simulated`.

### RISK-08: External Live FX Network Dependency (`CurrencyContext.jsx`)
- **Severity:** Medium (Reliability / PRD Alignment)
- **Observation:** `CurrencyContext.jsx` polls `open.er-api.com` and `cdn.jsdelivr.net` every 5 minutes from the browser.
- **Impact:** In offline/restricted demo environments, network requests fail or stall; also risks implying live FX execution rates rather than indicative demo rates.
- **Mitigation:** Default to deterministic indicative demo rates (with optional manual refresh clearly marked `Indicative / Simulated`) and never block UI rendering on external FX APIs.

### RISK-09: FIRC Issuance Bypassing AML Hold & Hardcoded Transaction Month (`server/index.js:229, 249`)
- **Severity:** Medium (Business Logic Bug)
- **Observation:** Issuing a FIRC unblocks an AML-held transaction (`if (tx.status === 'Blocked') tx.status = 'Pending'`). Also, new transactions hardcode `month: 'Apr'`.
- **Mitigation:** Prevent FIRC issuance while a transaction is `Blocked` (`400 Bad Request` until AML Hold is cleared); derive `month` from the actual transaction date.

### RISK-10: CSV Formula Injection in Audit Export (`server/index.js:111-114`)
- **Severity:** Medium (Security)
- **Observation:** `toCsv()` escapes double quotes, but does not prefix cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r`.
- **Impact:** User-entered request descriptions or beneficiary names starting with `=` could execute formulas when an auditor opens the exported CSV in Excel.
- **Mitigation:** Prefix dangerous leading characters with `'` inside `toCsv()`.

---

## 3. Low / Operational Risks

### RISK-11: Flat Root Source Layout & State-Only Navigation (`App.jsx`)
- **Severity:** Low (Maintainability)
- **Observation:** All frontend files sit at project root instead of `src/`, and navigation uses `useState('dashboard')` rather than URL paths.
- **Mitigation:** Keep Vite entry (`main.jsx` -> `App.jsx`) intact to avoid unnecessary churn, organize newly added portal views/components cleanly into `components/` and `portals/` subfolders, and optionally sync hash/query state (`#requests/PO-REQ-1001`) while preserving deep-link authorization checks.

### RISK-12: Missing Rate Limiting & Request Size Guards
- **Severity:** Low-Medium (Security)
- **Observation:** `express.json()` has no explicit limit beyond default, and `/api/auth/login` has no rate limiter.
- **Mitigation:** Set explicit `express.json({ limit: '1mb' })` and add lightweight in-memory sliding-window rate limiting on auth and write endpoints.
