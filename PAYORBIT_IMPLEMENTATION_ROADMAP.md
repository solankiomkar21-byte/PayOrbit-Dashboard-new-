# PAYORBIT — GLOBAL TRADE OS IMPLEMENTATION ROADMAP

**Starting Baseline:** Verified Phases 1–5 (`schemaVersion: 5`, 7/7 tests green, existing 4-role Banking & Treasury workflows running cleanly).  
**Delivery Rule:** Execute phase by phase. After each phase, `npm test`, `npm run build`, and new phase automated tests must pass with zero regressions to Phases 1–5.

---

## Phase 1: Global Trade Data Foundation & Hybrid Storage
- **Goal:** Establish normalized relational trade persistence (`server/data/trade_intel.sqlite` via Node 24 built-in `node:sqlite`), `DataSource` registry, `DataFreshness` engine, and `CompanyTradeProfile` extensions without altering existing `db.json` banking schemas destructively.
- **Backend Additions:** `server/tradeDb.js` (SQLite schema + migrations + FTS5 HS index), `server/repositories/tradeRepo.js`, `server/engines/freshness.js`, seed dataset tagged clearly with provenance (`CURATED_REFERENCE_DEMO` / `OFFICIAL_PUBLIC_IMPORT`).
- **Frontend Additions:** Extend `companies` / profile APIs to read/save Importer vs. Exporter capability, tax registrations (`IEC`, `GSTIN`, `EORI`/`EIN`), product categories, and workspace mode preference.
- **Exit Criteria:** SQLite initializes cleanly on boot/test; dual-DB backup & reset-demo keeps working; Phases 1–5 suite remains 7/7 green.

## Phase 2: Importer & Exporter Workspaces (Profile + Context-Aware Dashboards)
- **Goal:** Differentiate Importer vs. Exporter journeys inside the existing Mint & Deep Forest Green design system while allowing dual-role MSMEs to switch cleanly.
- **Frontend Modules:** `portals/customer/ImporterDashboard.jsx`, `portals/customer/ExporterDashboard.jsx`, `portals/customer/TradeProfileSetup.jsx`, workspace switcher in `Sidebar.jsx`/`Navbar.jsx`.
- **Backend APIs:** `/api/trade/profile`, `/api/trade/dashboard?mode=import|export` aggregating persisted orders, banking requests, compliance alerts, and exposure summaries.
- **Exit Criteria:** Importer sees import duties, supplier obligations, customs docs & FX payables; Exporter sees incentives, LUT/IEC status, buyer receivables & destination tariffs; zero loss of existing `CustomerOverview.jsx`.

## Phase 3: HS Code Intelligence & Global Tariff Engine
- **Goal:** Build searchable HS & national tariff nomenclature (`ITC-HS`, `US HTS`, `EU CN`) and multi-component tariff schedules with USITC/WTO adapter ingestion support.
- **Backend Modules:** `server/adapters/usitcAdapter.js`, `server/adapters/wtoAdapter.js`, `server/engines/hsClassifier.js` (deterministic keyword + FTS5 ranking + explanatory notes, manual confirmation required), `server/engines/ftaEvaluator.js` (Rules of Origin + exclusion checks).
- **Frontend Modules:** `portals/trade/ProductCatalog.jsx`, `portals/trade/HsFinderModal.jsx`, `portals/trade/TariffExplorer.jsx`, `portals/trade/FtaExplorer.jsx`.
- **Exit Criteria:** Users can classify products, confirm HS codes manually (with explicit non-binding disclaimer), inspect multi-component duties (`BCD`, `SWS`, `IGST/VAT`, `ADD`), and evaluate FTA conditions.

## Phase 4: Government Schemes & Deterministic Eligibility Engine
- **Goal:** Empower MSMEs to discover applicable central/state export incentives and destination importer/MSME facilitation programs via explainable deterministic rules.
- **Backend Modules:** `server/engines/schemeEligibility.js`, seeded verified-reference scheme catalog (`RoDTEP`, `Duty Drawback`, `Advance Authorisation`, `EPCG`, plus documented target-market programs) with strict `status`, `conditions`, `requiredDocs`, `officialUrl`, and `lastVerified`.
- **Frontend Modules:** `portals/trade/SchemesDiscovery.jsx` (filterable by company profile, HS code, direction, and output eligibility bucket: `Potentially Eligible`, `Conditionally Eligible`, `Not Eligible`, `Insufficient Info`).
- **Exit Criteria:** Every suggestion prints rule trace, unmet conditions, official source link, and explicit non-guarantee disclaimer.

## Phase 5: Landed Cost, Export Cost & Market Comparison Engine (Flagship)
- **Goal:** Deliver auditable Import Landed Cost, Export Deal Profitability / Break-even, and Multi-Country Market Comparison calculators connected to tariff, FTA, and FX engines.
- **Backend Modules:** `server/engines/landedCostEngine.js` (pluggable India, US, EU, UAE tax chains), `server/engines/exportCostEngine.js`, immutable snapshot persistence in `trade_calculations` + exportable summary CSV/JSON and optional link to `PO-REQ-*`.
- **Frontend Modules:** `portals/trade/LandedCostCalculator.jsx`, `portals/trade/ExportCostCalculator.jsx`, `portals/trade/MarketComparisonView.jsx` (including transparent formula trace & assumptions panel).
- **Exit Criteria:** Exact multi-step formula audit trail matches backend math; India CIF->BCD->SWS->IGST cascade verified via unit tests; calculation snapshots link seamlessly to Banking Request creation.

## Phase 6: Unified Document Vault, Monitoring & Dynamic Checklists
- **Goal:** Evolve request-only document uploads into a full Trade Document Vault with expiry tracking, automated 30/15/7-day alerts, mismatch checks, and rule-driven checklists.
- **Backend Modules:** `server/engines/documentRules.js` (checklists driven by direction, origin, destination, HS code, transport mode, payment term), `server/engines/documentMonitor.js` (expiry + invoice/amount/currency/counterparty mismatch flags), vault endpoints `/api/trade/vault/*`.
- **Frontend Modules:** Upgrade `portals/customer/CustomerDocuments.jsx` & add `portals/trade/ComplianceMonitor.jsx` surfacing Valid, Missing, Expiring Soon, Expired, and Mismatched counts.
- **Exit Criteria:** Changing transport mode (`SEA` -> `AIR`) or payment term (`OPEN_ACCOUNT` -> `LC`) dynamically updates required documents (`Bill of Lading` vs `Airway Bill`, `Letter of Credit`).

## Phase 7: Live FX Intelligence, Trade Operations & Business Trust / Risk
- **Goal:** Upgrade `/api/fx/rates` to cached ECB/Frankfurter live feeds with graceful simulated fallback, add Shipment/Order tracking & Counterparty Trust/Dispute workflows with appeals.
- **Backend Modules:** `server/adapters/fxAdapter.js` (Frankfurter + SQLite cache + INR realization & import payable scenario API), `server/adapters/ofacAdapter.js` (public OFAC screening option for AML Brain), Trade Orders/Shipments/Disputes/Appeals APIs.
- **Frontend Modules:** Upgrade `FxEngine.jsx` (exposure & alerts, clear `LIVE ECB INDICATIVE` vs `SIMULATED FALLBACK` badges), add `portals/trade/ShipmentsTracker.jsx`, `portals/trade/OrdersWorkspace.jsx`, `portals/trade/TrustAndDisputes.jsx` (strict separation of `Verified Records` vs `Disputed Allegations` + counter-response & appeal form).
- **Exit Criteria:** External FX outage degrades cleanly to cached/simulated rates; unverified complaints never auto-mark companies as defaulters; officer/admin verification required.

## Phase 8: Selective Document OCR / Classification Assistance & Admin Governance
- **Goal:** Add assistive PDF text/field extraction and HS keyword similarity helpers (zero mandatory LLM dependency), plus Admin Data Source Sync & Freshness Control Console.
- **Backend & Frontend:** Admin `DataSourcesAdmin.jsx` (trigger USITC/WTO/FX/OFAC sync, view `data_import_jobs`, flag stale records, upload official CSV tariff updates), assistive PDF metadata extractor in upload flow requiring explicit user/officer confirmation.
- **Exit Criteria:** Admin can inspect freshness health across every source and approve/flag records; Auditors can inspect trade calculation & data-source provenance in `/api/audit-pack`.

## Phase 9: Comprehensive QA, Security & Performance Hardening
- **Goal:** Full end-to-end verification across all 4 roles (Importer, Exporter, Dual-role MSME, Bank Officer, Admin, Compliance Auditor), automated regression suites, bundle/API latency profiling, and presentation dry run.
- **Exit Criteria:** All Phases 1–5 + GTOS automated tests pass 100%; zero IDOR/cross-company leakage on trade orders/calculations/vault docs; production `vite build` succeeds cleanly.
