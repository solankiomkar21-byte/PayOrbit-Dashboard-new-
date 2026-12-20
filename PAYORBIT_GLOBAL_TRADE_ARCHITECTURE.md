# PAYORBIT — GLOBAL TRADE OS TARGET ARCHITECTURE

**Baseline Compatibility:** Extends `schemaVersion: 5` (`server/app.js`, `server/storage.js`)  
**Target Stack:** React 18 + Vite 6 + Node 24 / Express 4 + Hybrid JSON/SQLite (upgradable to PostgreSQL)

---

## 1. Five-Layer Product Architecture

```text
+-----------------------------------------------------------------------------+
| LAYER 1: USER WORKSPACES (Mint & Deep Forest Green Design System)          |
|  - Importer Workspace (Profile, Import Dashboard, Products, Duty/Compliance)|
|  - Exporter Workspace (Profile, Export Dashboard, Markets, Incentives/LUT)  |
|  - Dual-Role Switcher for MSMEs importing inputs & exporting finished goods |
|  - Bank Officer | Administrator | Compliance Auditor (existing portals kept)|
+-----------------------------------------------------------------------------+
                                      |
+-----------------------------------------------------------------------------+
| LAYER 2: SHARED GLOBAL TRADE INTELLIGENCE ENGINE                            |
|  - HS Code & National Tariff Resolver (ITC-HS, HTS, EU CN)                 |
|  - Multi-Component Tariff & Duty Calculator (Country-specific tax chains)   |
|  - Trade Agreement & Rules of Origin Evaluator                              |
|  - Deterministic Government Scheme Eligibility Engine (RoDTEP/Drawback/etc) |
|  - Import Landed Cost & Export Profitability Engine + Calculation Snapshots |
|  - Live FX Intelligence (Cached Provider + Fallback + Exposure Scenarios)   |
|  - Business, Counterparty & Country Risk Intelligence (Disputes & Appeals)  |
+-----------------------------------------------------------------------------+
                                      |
+-----------------------------------------------------------------------------+
| LAYER 3: TRADE OPERATIONS & UNIFIED COMPLIANCE                              |
|  - Product Registry (Linked to confirmed HS codes & technical specs)        |
|  - Import / Export Orders, POs, Commercial Invoices, Trade Finance Records  |
|  - Shipment & Logistics Milestone Tracker (Sea/Air/Courier + Carrier hooks) |
|  - Centralized Document Vault + Rule-Based Dynamic Checklists + Expiry Cron |
|  - Dispute Management (Customer/Counterparty submissions + Verification)     |
+-----------------------------------------------------------------------------+
                                      |
+-----------------------------------------------------------------------------+
| LAYER 4: BANKING & FINANCIAL INFRASTRUCTURE (EXISTING PHASES 1-5)           |
|  - PO-REQ-* Banking Request Workflow | Transactions | Virtual Accounts     |
|  - Bank Settlements | Vendor Payouts | FIRC Tracker | AML Brain | Audit ZIP |
+-----------------------------------------------------------------------------+
                                      |
+-----------------------------------------------------------------------------+
| LAYER 5: DATA, SYNC & DETERMINISTIC + SELECTIVE ML INFRASTRUCTURE           |
|  - Hybrid Persistence: Core Operational + Normalized Trade SQL Store        |
|  - Official Source Adapter Interface + Sync Jobs + Freshness State Machine  |
|  - Optional OCR / HS Description Assistant (Assistive, never auto-binding)  |
+-----------------------------------------------------------------------------+
```

---

## 2. Role & Workspace Topology (Importer / Exporter / Dual-Role MSME)

- **Company Trade Capability Profile:** Extend `companies` with `tradeCapabilities: ['IMPORTER', 'EXPORTER']` (supporting either or both), `businessType` (`MANUFACTURER`, `MERCHANT_EXPORTER`, `TRADER`, `MSME`), `taxIdentifiers` (`iec`, `gstin`, `ein`, `eori`), `annualTurnoverBand`, `primaryCountries`, and `profileVerificationStatus`.
- **Navigation Strategy:** Customers with `IMPORTER` capability see an **Import Hub** group; `EXPORTER` capability sees an **Export Hub** group; dual-role MSMEs get an in-header **Workspace Mode Toggle (`Import` | `Export` | `All Trade`)** alongside shared **Trade Intelligence** (HS Finder, Landed Cost, Schemes, FX Intelligence) and existing **Banking & Treasury** workflows.
- **Zero-Disruption Preservation:** Bank Officer, Admin, and Compliance Auditor portals keep their exact routes while gaining read/review visibility into Trade Intelligence snapshots attached to Banking Requests (`request.calculationId`, `request.hsCode`, `request.shipmentId`).

---

## 3. Recommended Hybrid Database Architecture & Migration Path

### 3.1 Why Hybrid JSON -> Embedded SQLite (`node:sqlite` / Postgres-ready SQL)?
- **Operational Data (Current `db.json`):** ~21 small collections (`users`, `requests`, `documents`, `transactions`, `batches`, `payouts`) fit fast in memory today, though concurrent updates benefit from transactional locks.
- **Global Trade Intelligence Data:** National tariff schedules (`ITC-HS` ~12,000+ lines, `USITC HTS` ~19,000+ lines, `EU CN/TARIC` ~15,000+ lines), component duties, rules of origin, FX time-series, and scheme rules quickly exceed 50,000–200,000 indexed rows. Loading all tariff rows into `db.json` on every API boot/write is non-viable.
- **Node 24 Advantage:** `node v24.14.1` ships built-in synchronous SQLite (`node:sqlite`), requiring **zero C++ native build tools** on Windows while enforcing foreign keys, full-text search (FTS5 for HS description lookup), indexed lookups by `(destinationCountry, hsCode, effectiveFrom)`, and clean SQL portability to PostgreSQL in multi-node cloud deployment.

### 3.2 Two-Stage Safe Migration Strategy
1. **Stage A (Immediate / Zero Risk):** Keep `server/data/db.json` (`schemaVersion: 5` -> `6`) for existing banking workflow collections so Phases 1–5 APIs and tests stay 100% intact. Introduce a dedicated SQLite trade database (`server/data/trade_intel.sqlite`) via a repository abstraction (`server/repositories/tradeRepo.js`) for all normalized GTOS reference & operational tables.
2. **Stage B (Optional Scale-Out):** Provide an idempotent migration script to move operational ledger tables (`requests`, `transactions`, `auditEvents`, etc.) into SQL tables when deployment moves beyond single-node Express.

### 3.3 Core Relational Entities in `trade_intel.sqlite`

| Domain | Entities | Key Design Invariants |
| :--- | :--- | :--- |
| **Reference & Taxonomy** | `countries`, `currencies`, `hs_codes`, `national_tariff_codes`, `data_sources`, `data_import_jobs`, `data_update_logs` | Hierarchical 2/4/6/8/10-digit HS mapping (`chapter`, `heading`, `subheading`, `nationalCode`), nomenclature tag (`WCO_HS`, `ITC_HS`, `US_HTS`, `EU_CN`), FTS index on descriptions. |
| **Tariffs & Agreements** | `tariff_schedules`, `tariff_components`, `trade_agreements`, `rules_of_origin`, `verification_records` | Every tariff line links to `tariff_components` (`BCD`, `SWS`, `IGST`, `VAT`, `ADD`, `CVD`, `SAFEGUARD`, `CESS`), plus `effective_from`, `effective_until`, `source_id`, `data_status`. |
| **Schemes & Rules** | `government_schemes`, `scheme_eligibility_rules`, `regulatory_requirements`, `document_requirements` | Deterministic JSON/AST predicates (`country`, `direction`, `hsPrefix`, `businessType`, `hasIec`, `msmeTier`), never free-text hallucinated logic. |
| **Trade Operations & FX** | `company_trade_profiles`, `products`, `trade_orders` (PO/CI), `shipments`, `shipment_events`, `document_vault`, `document_alerts`, `fx_rates`, `fx_rate_history`, `trade_calculations` | Calculation snapshots (`trade_calculations`) freeze exact formula steps, rate timestamps, FX rate used, source IDs, and disclaimers so historical estimates remain auditable. |
| **Risk & Disputes** | `counterparties`, `business_trust_records`, `disputes`, `appeal_records` | Strict `verification_status` enum (`VERIFIED_GOV`, `VERIFIED_COURT_OR_FILING`, `DISPUTED_ALLEGATION`, `RESOLVED`, `UNVERIFIED`). |

---

## 4. Deterministic Calculation & Rule Engine Architecture

Generative AI **must not** perform tariff math, tax chaining, or eligibility decisions.

### 4.1 Country-Specific Landed Cost Pipelines (Pure Deterministic Modules)
- **India Import Pipeline (`server/engines/landedCost/india.js`):**
  1. `CIF (Customs Assessable Value)` = `FOB + Freight + Insurance` (plus statutory landing/valuation adjustments if configured).
  2. `BCD` = `CIF * bcdRate` (or preferential FTA BCD if verified RoO & CoO flag enabled).
  3. `SWS (Social Welfare Surcharge)` = `BCD * swsRate` (only on eligible duties per schedule).
  4. `AidC / Anti-Dumping / Safeguard` applied per schedule rules (`ad_valorem` or `specific_per_unit`).
  5. `IGST Taxable Base` = `CIF + BCD + SWS + AidC/ADD/Safeguard` -> `IGST = base * igstRate`.
  6. `Total Customs Duties` + `Port/CHA/Inland Charges` = `Estimated Landed Cost` + itemized formula trace.
- **US / EU / UAE Pluggable Strategies:** Separate jurisdiction calculators (`section 301/MPF/HMF` in US; `Customs Value CIF + EU Duty + Member-State Import VAT` in EU; `GCC Customs Duty + UAE VAT` in UAE) selected via `CountryTaxStrategyRegistry`.

### 4.2 Deterministic Eligibility & Compliance Checklists
- **Scheme Rule Evaluator (`server/engines/schemeEligibility.js`):** Evaluates structured rules against `{ companyProfile, product, hsCode, origin, destination, direction }` and returns `{ status: 'POTENTIALLY_ELIGIBLE' | 'CONDITIONALLY_ELIGIBLE' | 'NOT_ELIGIBLE' | 'INSUFFICIENT_INFO' | 'REQUIRES_MANUAL_VERIFICATION', matchedConditions, missingData, missingDocs, sourceUrl, lastVerified }`.
- **Dynamic Document Checklist Engine (`server/engines/documentRules.js`):** Computes required docs from `(direction, originCountry, destinationCountry, hsChapter/hsCode, transportMode, paymentMethod)` rather than static global lists.

### 4.3 Selective ML / OCR Layer (Strictly Assistive & Optional)
- **Where ML/OCR Fits:** Extracting invoice fields from uploaded PDFs (`pdf-parse`/OCR adapter) and ranking top-5 candidate HS descriptions via TF-IDF/embedding similarity against `national_tariff_codes`.
- **Mandatory Guardrail:** Output is always marked `ASSISTIVE_SUGGESTION — USER CONFIRMATION REQUIRED`, never persisted as legally binding classification or verified customs data without explicit user sign-off.
