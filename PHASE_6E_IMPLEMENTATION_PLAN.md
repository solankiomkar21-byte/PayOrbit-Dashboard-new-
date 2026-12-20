# PAYORBIT — PHASE 6E IMPLEMENTATION PLAN
## Assisted Document Preparation & Banking Coordination Workflows

**Baseline Inspected:** Phase 6A–6D (`Migration v12`, `44/44` passing tests, `19/19` independent Phase 6D audit probes, `server/data/db.json` at `schemaVersion: 5`)  
**Reports Reviewed:** [`PHASE_6D_IMPLEMENTATION_REPORT.md`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/PHASE_6D_IMPLEMENTATION_REPORT.md), [`PHASE_6D_INDEPENDENT_ACCEPTANCE_REPORT.md`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/PHASE_6D_INDEPENDENT_ACCEPTANCE_REPORT.md), [`PHASE_6D_SECURITY_AND_RBAC_AUDIT.md`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/PHASE_6D_SECURITY_AND_RBAC_AUDIT.md)  
**Subphase Delivery Gate:** Sequential execution (`6E-A` → `6E-B` → `6E-C` → `6E-D` → `6E-E` → `6E-F` → `6E-G` → `6E-H`). After completing each subphase, run tests, inspect, fix defects, report completion, and **stop for approval** before starting the next subphase.

---

## 1. Existing Architecture Assessment & Integration Strategy

### Verified Reusable Capabilities
- **Persistence & Migrations (`server/trade/`):** SQLite `trade_intel.sqlite` at Migration **`v12`** via `TradeMigrator` + `SqliteDbClient`. Legacy banking requests, demo users, companies, and demo banks (`bank-1`, `bank-2`) live in `server/data/db.json` (`schemaVersion: 5`).
- **Secure Document Storage (`TradeDocumentStorage.js`, `TradeDocumentRepository.js`, `TradeDocumentVaultService.js`):** Supports company-isolated upload/ingestion (`uploadDocument`, `appendNewVersion`), SHA-256 deduplication, magic-byte validation, immutable version numbers, and append-only `document_audit_events`, never exposing internal `storage_key`.
- **PDF Intelligence & Output Verification (`PdfTextExtractionService.js`, `PdfTableExtractionService.js`, `PdfDocumentQualityService.js`, `PdfAnnotatedViewer.jsx`):** Local Mozilla PDF.js (`pdfjs-dist@6.5.438`) layout analysis, bounding-box inspection, currency/minor-unit parsing (`iso4217.js`, `rateMath.js`), and edge-clipping detection (`SOURCE_CONTENT_CLIPPED`).
- **Confirmed Trade Workflows & Grouping (`DocumentWorkflowService.js`, `CrossDocValidationService.js`):** Provides confirmed scalar/line-item snapshots (`document_confirmations`), `trade_document_groups` + validation runs (`document_validation_runs`), `company_trade_profiles`, `importer_profiles`, `exporter_profiles`, `products`, `trade_orders`, and `shipments`.
- **Existing Legacy Banking Requests (`server/workflow.js`, `server/app.js` lines 360–985):** Uses `db.json` (`REQUEST_STATUSES: DRAFT..COMPLETED`).

### Key Architectural Boundary Decision
- **Do NOT alter `server/data/db.json` (`schemaVersion: 5`) or existing `/api/requests` endpoints.** All Phase 1–5 banking portals, tests, and existing `db.json` requests remain untouched and operational.
- All new Phase 6E entities (**Templates, Prepared Documents, Generated PDFs, and Trade Banking Coordination Requests**) reside in `trade_intel.sqlite` via additive migrations (`v13+`), while:
  - Reading company/bank directories cleanly via existing `TradeFoundationService.resolveAllowedCompanyIds` and `getJsonState().banks`
  - Storing generated PDFs inside the existing **Secure Trade Vault** (`trade_documents` + `trade_document_versions` + `trade_document_links`) so existing Vault download, preview, SHA-256 integrity, PDF.js viewer, and Cross-Doc Validation work automatically.

---

## 2. Required New Database Entities (`trade_intel.sqlite`)

1. **`document_templates` (`6E-A`):** Master catalog (`id`, `template_code`, `template_name`, `document_type`, `category`, `description`, `current_version`, `latest_version_id`, `is_system_default`, `is_active`, `created_by`, `created_at`, `updated_at`).
2. **`document_template_versions` (`6E-A`):** Immutable versioned definitions (`id`, `template_id`, `version_number`, `supported_fields_json`, `required_fields_json`, `optional_fields_json`, `validation_rules_json`, `formatting_config_json`, `layout_sections_json`, `disclaimer_text`, `change_note`, `created_by`, `created_at`) — preserves historical layouts so updating a template never mutates prior generated documents.
3. **`prepared_documents` & `prepared_document_versions` & `prepared_document_snapshots` (`6E-B`, `6E-C`, `6E-D`):** Drafts and finalized prepared document packages pinned to exact `template_version_id`, linked `trade_order_id` / `group_id`, per-field provenance (`CONFIRMED_SOURCE | UNCONFIRMED_EXTRACTED | USER_ENTERED | SYSTEM_CALCULATED`), source-conflict resolution history, integer-scaled financial summary, and `vault_document_id` / `vault_version_id` after PDF generation.
4. **`trade_banking_requests`, `trade_banking_request_documents`, `trade_banking_request_clarifications`, `trade_banking_request_reviews`, `trade_banking_request_events` (`6E-E`–`6E-H`):** Structured banking coordination workflows in `trade_intel.sqlite` separated cleanly from legacy `db.json` requests, supporting attachment provenance, warning acknowledgements, clarifications/responses, deterministic 11-state transitions, Bank Officer review notes, and Auditor read-only inspection.

---

## 3. Proposed Additive Migrations (Subphase-Aligned)

- **Migration `v13` (`013_document_templates_6e_a.js` — `6E-A`):** Creates `document_templates` and `document_template_versions` with indexes and idempotent seed data for the **8 required system templates**:
  1. Commercial Invoice (`TPL-CI-V1`)
  2. Proforma Invoice (`TPL-PI-V1`)
  3. Packing List (`TPL-PL-V1`)
  4. Purchase Order (`TPL-PO-V1`)
  5. Export Order Summary (`TPL-EOS-V1`)
  6. Import Order Summary (`TPL-IOS-V1`)
  7. Bank Request Cover Letter (`TPL-BCL-V1`)
  8. Document Submission Checklist (`TPL-DSC-V1`)
- **Migration `v14` (`6E-B` / `6E-C` / `6E-D`):** Adds `prepared_documents`, `prepared_document_versions`, `prepared_document_snapshots`, and `prepared_document_audit`.
- **Migration `v15` (`6E-E` / `6E-F` / `6E-G` / `6E-H`):** Adds `trade_banking_requests`, `trade_banking_request_documents`, `trade_banking_request_clarifications`, `trade_banking_request_reviews`, and `trade_banking_request_events`.
- Every migration implements additive DDL only + safe `down(db)` rollback verified via `TradeMigrator.verifyIntegrity()`.

---

## 4. API Architecture

- **`/api/trade/templates` (`6E-A` — `server/routes/documentTemplates.js`):**
  - `GET /api/trade/templates` — List active templates (with optional `includeInactive=true` for Admins, `documentType` filter) + latest version metadata.
  - `GET /api/trade/templates/:id` — Inspect template metadata, current version definition, and immutable version history (`versions[]`).
  - `GET /api/trade/templates/:id/versions/:versionId` — Inspect a specific historical template version snapshot.
  - `POST /api/trade/templates` (**Admin only**) — Create a new custom template (`v1`).
  - `POST /api/trade/templates/:id/versions` (**Admin only**) — Publish a new immutable version (`v+1`) without mutating historical versions.
  - `PATCH /api/trade/templates/:id/status` (**Admin only**) — Toggle `isActive` (`ACTIVE | INACTIVE`) with audit logging.
- **`/api/trade/prepared-documents` (`6E-B`–`6E-D`):** Prefill preview from Vault/Workflows/Orders/Profiles, conflict resolution, draft save, deterministic financial compute, local A4 PDF generate & store into Vault + PDF.js verification.
- **`/api/trade/banking-requests` (`6E-E`–`6E-H`):** Draft creation, attachment pinning, pre-submission completeness check, submit, officer receive/review/clarify/return/complete, customer response, immutable history & audit export.

---

## 5. Frontend Architecture & Design Continuity

- **Palette & Components:** Strictly preserve PayOrbit Deep Teal (`#073B36`), Forest Green (`#0B2926`), Mint (`#DDF5ED`), Pale Aqua (`#F0F8F5`), White (`#FFFFFF`), Emerald (`#20A982`), `card`, `data-table-compact`, `badge-*`, and existing `PdfAnnotatedViewer`. Zero decorative charts or AI-bloat cards.
- **Navigation & Screens (phased cleanly per subphase):**
  - `6E-A`: **Document Template Library** (`TradeTemplateLibraryView.jsx`) accessible across Customer (`#nav-tradeTemplates`), Bank Officer (`#nav-offTemplates` read-only), Admin (`#nav-admTemplates` create/version/activate-deactivate), and Compliance Auditor (`#nav-audTemplates` strictly read-only).
  - `6E-B`–`6E-D`: **Document Preparation & PDF Workspace** (`TradeDocumentPreparationView.jsx`).
  - `6E-E`–`6E-H`: **Trade Banking Coordination Requests** (`TradeBankingRequestsView.jsx` for Customer/Admin/Auditor & Officer Review Queue / Request Detail for Bank Officer).

---

## 6. Role-Based Access Rules (Server-Side Enforced)

| Capability | Customer (`Importer/Exporter`) | Bank Officer | Administrator | Compliance Auditor |
| :--- | :---: | :---: | :---: | :---: |
| Inspect Template Library & Versions | Read (Active) | Read (Active) | Read + Create + Version + Toggle | Read-Only (All Versions) |
| Prepare, Edit & Generate PDFs (`6E-B`–`6E-D`) | Own company only (`403` cross-company) | Read authorized company docs only (`403` write) | Company-scoped / Admin (`403` bank-specific bypass) | Read-Only (`requireNonAuditor`) |
| Trade Banking Requests (`6E-E`–`6E-G`) | Create, attach, submit, respond (own company) | Scoped to assigned `bankId`; review, clarify, complete review (`!=` official approval) | Platform monitoring & config | Strictly Read-Only across snapshots & logs |

---

## 7. Document Generation Strategy (`6E-D`)

- **Engine (`LocalA4PdfRenderer.js`):** Built directly in Node.js 24 (`Buffer` + `zlib.deflateSync` + WinAnsi Helvetica/Helvetica-Bold Type1) — zero paid dependencies and zero external OS binary requirements.
- **Layout Standards:** Strict A4 (`595.28 × 841.89 pt`), company branding strip, buyer/seller grid, repeating column headers across overflow pages, wrapped line descriptions, currency minor-unit formatting via `iso4217.js` + `BigInt` math (`rateMath.js`), page numbering (`Page X of Y`), and clear generated-document disclaimer (*"Prepared via PayOrbit — Not an official government or bank-issued certificate"*).
- **Mandatory PDF.js Output Validation:** Immediately after rendering bytes, run `PdfTextExtractionService`, `PdfTableExtractionService`, and `PdfDocumentQualityService` verifying page count, zero `SOURCE_CONTENT_CLIPPED`, all expected line items extracted, and matching grand total before calling `TradeDocumentVaultService` to store immutably with SHA-256 hash.

---

## 8. Banking Workflow Design (`6E-E`–`6E-H`)

- **11-State Deterministic Machine:** `DRAFT` → `READY_FOR_SUBMISSION` → `SUBMITTED` → `RECEIVED` → `UNDER_BANK_REVIEW` ⇄ `CLARIFICATION_REQUIRED` → `CUSTOMER_RESPONSE_SUBMITTED` → `REVIEW_COMPLETED` / `RETURNED` → `CLOSED` / `CANCELLED`.
- **Safeguards:** Mandatory attachment & version pinning, duplicate attachment detection, unresolved warning confirmation capture, atomic SQLite transactions preventing duplicate submit/transition races, Bank Officer bank-scope isolation (`req.bankId === user.bankId`), and explicit banner distinguishing PayOrbit internal bank review from official external bank execution/approval.

---

## 9. Testing Strategy

- Automated `node:test` suites per subphase (`tests/phase6e_a_templates.test.js`, `6e_b_c_d_preparation_pdf.test.js`, `6e_e_f_g_h_banking.test.js`), migration `up`/`down`/integrity tests, RBAC/isolation negative probes across all 4 roles, live PDF.js round-trip verification of generated PDFs, full Phase 1–6E regression run (`npm test`), Vite build (`npm run build`), and 4-role × 4-viewport (`1440×900`, `1024×768`, `768×1024`, `375×812`) live browser verification.

---

## 10. Dependencies & Risks

- **Zero New Paid/External Packages:** Relies strictly on existing stack (`pdfjs-dist@6.5.438`, Node `crypto`/`zlib`, React 18, SQLite `node:sqlite`).
- **Risks & Mitigations:**
  1. *Multi-page PDF table alignment drift or edge clipping* → Mitigated by strict `MediaBox` line-height budgeting + automatic PDF.js verification gate in `6E-D`.
  2. *Confusion between legacy `/api/requests` (`db.json`) and GTOS Phase 6E requests* → Mitigated by explicit route/table separation and keeping `db.json` untouched at `schemaVersion: 5`.
  3. *Template edits affecting old documents* → Mitigated by immutable `document_template_versions` snapshots referenced by `template_version_id`.
