# PAYORBIT — GLOBAL TRADE OPERATING SYSTEM AUDIT (PHASE 0)

**Project Root:** `c:\Users\solan\Downloads\PayOrbit-Dashboard-main\PayOrbit-Dashboard-main`  
**Audit Date:** 2026-12-16  
**Runtime Verified:** Node.js `v24.14.1` | Vite `6.0.0` | React `18.3.1` | Express `4.21.0`  
**Database Schema Verified:** `schemaVersion: 5` (`server/data/db.json`)  
**Automated Test Baseline:** `npm test` (`node --test tests/*.test.js`) -> **7/7 tests passing** (`1385.04ms`)

---

## 1. Executive Audit Verdict

PayOrbit has successfully evolved through **Phases 1–5** into a working, single-node **Cross-Border Banking Workflow & Treasury Orchestration Platform** with a unified Mint & Deep Forest Green fintech UI, four-role server-side RBAC, file-backed persistence, and 12-file audit ZIP generation.

However, under the **Global Trade Operating System (GTOS)** vision (Sections 1–23), PayOrbit currently covers **Banking & Financial Infrastructure (Layer 4)** and **Core Banking Request Workflows**, while **Global Trade Intelligence (Layer 2)**, **Trade Operations beyond Banking Requests (Layer 3)**, **Structured Trade Data & Source Connectors (Layer 5)**, and **Separate Importer vs. Exporter Operating Workspaces (Layer 1 enhancement)** are largely **Missing**.

> **Principle:** Zero existing Phases 1–5 working modules should be discarded. All GTOS modules must extend the current `schemaVersion: 5` architecture safely without breaking `tests/phase1.test.js` through `tests/phase5.test.js`.

---

## 2. Verified Existing Application Capabilities (Baseline Inventory)

### 2.1 Verified Frontend Architecture & File Inventory
- **Core Shell & State:** `App.jsx`, `Sidebar.jsx`, `Navbar.jsx`, `LoginScreen.jsx`, `LoadingScreen.jsx`, `PayOrbitContext.jsx`, `CurrencyContext.jsx`, `Icons.jsx`, `index.css` (`#073B36`, `#0B2926`, `#DDF5ED`, `#F0F8F5`, `#FFFFFF`, `#20A982`).
- **Role-Specific Portals (17 portal modules):**
  - **Customer (`portals/customer/`):** `CustomerOverview.jsx`, `CreateRequestWizard.jsx`, `CustomerRequestsList.jsx`, `CustomerRequestDetail.jsx`, `CustomerDocuments.jsx`, `CustomerNotifications.jsx`, `CustomerProfile.jsx`.
  - **Bank Officer (`portals/officer/`):** `OfficerOverview.jsx`, `OfficerRequestInbox.jsx`, `OfficerRequestDetail.jsx`, `OfficerCustomers.jsx`, `OfficerNotifications.jsx`, `OfficerProfile.jsx`.
  - **Admin (`portals/admin/`):** `AdminOverview.jsx`, `AdminUsers.jsx`, `AdminBanks.jsx`, `AdminCompanies.jsx`, `AdminChecklists.jsx`, `AdminSystemSettings.jsx`.
  - **Compliance Auditor (`portals/auditor/`):** `AuditorOverview.jsx`, `AuditorDocuments.jsx`, `AuditorExports.jsx`, `AuditorProfile.jsx`.
- **Shared Cross-Portal Components (`components/`):** `StatusBadge.jsx`, `DocumentPreviewModal.jsx`, `SharedRequestsDirectory.jsx`, `SharedRequestInspector.jsx`, `SharedActivityLogs.jsx`.
- **Unified Treasury & Compliance Modules:** `Dashboard.jsx`, `Transactions.jsx`, `VirtualAccounts.jsx` (masked demo accounts), `FxEngine.jsx`, `Settlement.jsx`, `Payouts.jsx`, `Customers.jsx`, `ComplianceViews.jsx` (FIRC Tracker, Fraud & AML Brain, PA-CB Compliance Posture), `Settings.jsx`.

### 2.2 Verified Backend & Persistence Inventory
- **API & Auth (`server/`):** `index.js`, `app.js`, `auth.js` (`scrypt` password hashing, `sessions.json` 24h expiring tokens, `httpOnly` cookie + Bearer header), `validators.js` (CSV formula escaping, minor-unit money validation, 8 currencies `USD, INR, EUR, GBP, AED, SGD, HKD, JPY`, magic-byte PDF/JPG/PNG validation), `workflow.js` (10-state `PO-REQ-*` state machine: `DRAFT, SUBMITTED, UNDER_REVIEW, ACTION_REQUIRED, RESUBMITTED, APPROVED, PROCESSING, COMPLETED, REJECTED, CANCELLED`), `zip.js` (12-file `/api/audit-pack`), `storage.js` (atomic temp-write-rename JSON persistence in `server/data/db.json`).
- **Verified `db.json` Collections (`schemaVersion: 5`):**
  - `companies` (3), `exporters` (3), `banks` (2), `users` (9), `memberships` (3), `checklists` (3)
  - `requests` (7), `documents` (8), `queries` (3), `decisions` (5), `bankAssignments` (7)
  - `activityEvents` (20), `notifications` (12), `riskFlags` (2), `amlRules` (2)
  - `virtualAccounts` (3), `customers` (7), `transactions` (8), `batches` (3), `payouts` (3), `settings` (5 keys)

---

## 3. Layer-by-Layer Audit Against Global Trade OS Requirements

| Architecture Layer | Required Capability | Current Status | Observed Evidence / Gap |
| :--- | :--- | :--- | :--- |
| **Layer 1: User Workspaces** | 4-Role Auth & Portal Shell | **Verified / Working** | 4 roles (`customer`, `bank_officer`, `admin`, `auditor`) enforced server-side with company/bank isolation. |
| | Importer vs. Exporter Differentiation | **Missing / Partial** | Companies currently lean exporter-oriented (`exporters` collection + `importExport` field on requests). No dedicated Importer Profile (GSTIN/import volume/suppliers), no Importer vs. Exporter mode switcher for dual-role MSMEs, no Import vs. Export Dashboards. |
| **Layer 2: Trade Intelligence** | HS Code Intelligence | **Missing** | No HS Chapter/Heading/Subheading/National Tariff (`ITC-HS`, `HTS`, `CN`) schema or classification workflow. |
| | Global Tariff Database | **Missing** | No origin/destination tariff schedule, no multi-component duty structure (BCD, SWS, IGST/VAT, Anti-dumping, Safeguard), no provenance/effective dates. |
| | Trade Agreement Intelligence | **Missing** | No FTA/PTA coverage table, no Rules of Origin evaluator, no CoO requirement indicator. |
| | Government Schemes & Incentives | **Missing** | No schemes table (e.g., RoDTEP, Duty Drawback, Advance Auth, EPCG), no deterministic eligibility engine, no benefit disclaimers/source URLs. |
| | Landed Cost & Export Cost Engine | **Missing** | No Import Landed Cost breakdown calculator, no Export Profitability/Break-even calculator, no Destination Market Comparison, no saved calculation snapshots. |
| | Live FX Intelligence | **Partial (Simulated Only)** | `/api/fx/rates` currently serves static/deterministic demo values labelled `INDICATIVE / DEMO RATES`. No external provider adapter, no DB FX cache, no exposure/realization scenario engine, no rate alert rules. |
| **Layer 3: Trade Operations** | Banking Requests & Approval Workflow | **Verified / Working** | Full 10-state machine (`PO-REQ-*`), queries, internal notes, audit events, notifications. |
| | Document Vault & Compliance Monitoring | **Partial** | Supports request-scoped PDF/JPG/PNG uploads (`server/uploads/`), versioning, and per-bank request checklists (`checklists`). Missing standalone company/product/shipment Document Vault, expiry dates, 30/15/7-day alerts, and dynamic rule-based checklists (direction + country + HS + transport mode). |
| | Trade Ops (Products, Shipments, POs, Invoices, Trade Finance, Disputes) | **Missing** | Only `invoiceNumber` / `invoiceDate` text fields exist on banking requests. No persisted Product catalog, Shipment/Container/AWB tracking, structured PO/Commercial Invoice entities, or Trade Finance (LC/PCFC/Bill Discounting) / Dispute workflows. |
| **Layer 4: Banking & Treasury** | Dashboard, Transactions, Virtual Accounts, Settlements, Payouts, FIRC, AML, PA-CB, Audit ZIP | **Verified / Working** | All upgraded and tested in Phase 5. FX Engine & AML Risk Rules can directly absorb live FX feeds and Sanctions/Country Risk adapters in future phases. |
| **Layer 5: Data & Intelligence** | Structured Trade DB (SQL), Source Adapters, Data Freshness, Sync Jobs, Selective ML | **Missing** | Single-file `JsonStorage` (`db.json`) is unsuited for tens of thousands of HS/Tariff rows. No `data_sources`, `data_import_jobs`, `verification_records`, freshness status engine, or optional OCR/classification ML hooks. |

---

## 4. Technical Readiness & Code Preservation Assessment

1. **Reusable Foundations to Keep Intact:**
   - `server/auth.js` (`scrypt` + expiring `sessions.json` + RBAC scoping helpers).
   - `server/workflow.js` (state transition engine — clean pattern to mirror for Tariff/Document freshness state machines and Shipment milestones).
   - `server/validators.js` (strict input validation, minor-unit integer/decimal money helpers, CSV injection prevention).
   - `server/zip.js` & `/api/audit-pack` (can be extended to include Trade Calculation & Compliance snapshots).
   - `PayOrbitContext.jsx` & role portals (`portals/*`) & Mint/Teal design tokens in `index.css`.
2. **Critical Infrastructure Gap Discovered:**
   - `Node v24.14.1` is installed locally, meaning zero-dependency embedded SQL via `node:sqlite` (`DatabaseSync`) or lightweight SQLite/PostgreSQL is viable without heavy native build chains. Trying to store global HS schedules, tariff components, FX history, and document vault indexes inside `server/data/db.json` would degrade read/write latency and break atomic serialization scalability.
