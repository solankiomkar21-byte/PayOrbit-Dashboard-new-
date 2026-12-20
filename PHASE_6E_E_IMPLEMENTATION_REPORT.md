# PAYORBIT — PHASE 6E-E IMPLEMENTATION REPORT
## Banking Request Management & Transaction-Linked Document Coordination

**Project:** PayOrbit — Global Trade Operating System (GTOS)  
**Subphase Completed:** Phase 6E-E  
**Status:** Complete & Verified — Stopped Prior to Phase 6E-F  
**Date:** 2026-12-20  

---

## 1. Architecture Summary

Phase 6E-E introduces a unified, schema-driven **Trade Banking Request Management & Document Coordination** system across Importers and Exporters inside `trade_intel.sqlite` (`/api/trade/banking-requests/*`), while fully preserving PayOrbit's existing Phases 1–5 banking requests in `server/data/db.json` (`schemaVersion: 5` at `/api/requests/*`).

The platform enables customers to:
1. Select from **7 banking service categories** and **29 unique configurable request types**.
2. Complete dynamic, conditional metadata-driven forms with server-side validation.
3. Link verified own-company trade transactions, orders, shipments, document groups, prepared drafts, PDF artifacts, or legacy requests via normalized entity-link records.
4. Attach **existing Secure Vault documents** (pinned to immutable version IDs) and **existing immutable generated PDF artifacts** strictly by reference—**without duplicating physical files or creating redundant Vault entries**.
5. Submit requests along the strictly scoped `DRAFT → SUBMITTED` lifecycle, freezing an immutable snapshot of fields, linked entities, and attached document pointers.

**Strict Scope Boundaries Respected**:
No Bank Officer review workspace, payment execution, FX execution, LC/BG issuance, FIRC/e-FIRC issuance, BRC/eBRC issuance, external bank APIs, government portal integrations, WhatsApp integrations, or paid APIs were implemented.

---

## 2. Database Changes (Additive Migration `v17`)

[`server/trade/migrations/017_trade_banking_requests_6e_e.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/migrations/017_trade_banking_requests_6e_e.js) (registered in [`server/trade/migrations/index.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/migrations/index.js)) adds 6 normalized tables to `trade_intel.sqlite`:

1. **`banking_request_types`**: Configurable request-type metadata, category grouping, direction scope (`IMPORT` / `EXPORT` / `BOTH`), `field_schema_json` (including `conditionalOn` rules), `attachment_requirements_json`, `transaction_link_policy`, `default_priority`, `is_active`, and schema `version`.
2. **`banking_requests`**: Request headers (`id`, unique `reference_number` formatted `PO-BRQ-YYYY-XXXXXX`, `company_id`, `parent_request_id`, `category_code`, `request_type_code`, `title`, `priority`, `status` strictly `DRAFT | SUBMITTED`, `form_data_json`, `notes`, `current_version`, `version_stamp`, `idempotency_key`, `submit_idempotency_key`, `submitted_at`, `submitted_by`, `submitted_by_name`).
3. **`banking_request_versions`**: Immutable snapshots (`version_number`, `status_at_snapshot`, `form_data_json`, `attachments_snapshot_json`, `entity_links_snapshot_json`, `change_note`, `created_by`, `created_at`).
4. **`banking_request_attachments`**: Reference-only document pointers (`source_type` `VAULT_DOCUMENT | GENERATED_PDF_ARTIFACT`, FKs to `trade_documents(id)`, `trade_document_versions(id)`, `generated_document_artifacts(id)`, `prepared_documents(id)`, `snapshot_filename`, `snapshot_mime_type`, `snapshot_sha256`, `status` `ACTIVE | DETACHED`, attach & detach audit columns; **zero `storage_key` or binary columns**).
5. **`banking_request_entity_links`**: Normalized entity links (`entity_type` `TRADE_ORDER | SHIPMENT | DOCUMENT_GROUP | PREPARED_DOCUMENT | GENERATED_PDF_ARTIFACT | LEGACY_BANKING_REQUEST`, `entity_id`, `entity_label`, `entity_summary_json`, `status` `ACTIVE | DETACHED`).
6. **`banking_request_audit`**: Append-only audit events (`REQUEST_DRAFT_CREATED`, `REQUEST_DRAFT_UPDATED`, `ENTITY_LINKED`, `ENTITY_DETACHED`, `ATTACHMENT_LINKED`, `ATTACHMENT_DETACHED`, `REQUEST_SUBMITTED`, `REQUEST_REVISION_CREATED`).

- Migration lifecycle verified (`v17 → v16 → v17` rollback & re-upgrade + `verifyIntegrity().ok === true`).
- Existing `server/data/db.json` verified untouched at `schemaVersion: 5`.

---

## 3. Request Categories & Configurable Types (29 Unique Types Across 7 Categories)

| Category | Code | Seeded Request Types (Unique, Deduplicated) |
|---|---|---|
| Import Payments | `IMPORT_PAYMENTS` | `IMP_ADV_PAY` (Advance Payment Against Imports), `IMP_BILL_PAY` (Import Bill Payment), `IMP_REMIT` (Import Remittance), `IMP_PAY_FOLLOWUP` (Import Payment Follow-up) |
| Export Proceeds | `EXPORT_PROCEEDS` | `EXP_BILL_REAL` (Export Bill Realization), `EXP_PROC_FOLLOWUP` (Export Proceeds Follow-up), `EXP_DOC_REQ` (Export Documentation Request) |
| Trade Finance | `TRADE_FINANCE` | `TF_LC_REQ`, `TF_LC_AMEND`, `TF_BG_REQ`, `TF_BG_AMEND`, `TF_PRE_SHIP`, `TF_POST_SHIP` |
| Forex Services | `FOREX_SERVICES` | `FX_CONV_REQ`, `FX_FWD_INQ`, `FX_RATE_INQ`, `FX_DOC_REQ` |
| Remittance Services | `REMITTANCE_SERVICES` | `REM_INWARD` *(canonical single home across Export Proceeds & Remittance Services)*, `REM_OUTWARD`, `REM_STATUS_INQ` |
| Bank Documentation | `BANK_DOCUMENTATION` | `BD_FIRC_REQ`, `BD_BRC_REQ`, `BD_STMT_REQ`, `BD_CERT_REQ`, `BD_DOC_CLARIFY` |
| Compliance & KYC | `COMPLIANCE_KYC` | `KYC_UPDATE`, `KYC_IEC_UPDATE`, `KYC_PURPOSE_CODE`, `KYC_BANK_QUERY` |

*(Per Section 4 guidance, `Inward Remittance` is placed once under `REMITTANCE_SERVICES` rather than duplicated under `EXPORT_PROCEEDS`.)*

---

## 4. Request Lifecycle

Implemented strictly: **`DRAFT → SUBMITTED`**
- **Drafts (`DRAFT`)**: Editable via `PATCH /api/trade/banking-requests/:id` with optimistic concurrency (`expectedVersionStamp`, HTTP `409` on mismatch), conditional schema validation, attachment linking/detachment, and transaction linking/unlinking.
- **Submission (`SUBMITTED`)**: Enforces server-side required/conditional schema checks, ISO-4217 currency checks, positive number checks, valid date checks, and live availability of all attached documents (`400` if any blocker or unavailable attachment exists). Writes an immutable `banking_request_versions` record freezing form data, entity links, and attachments, supports `submitIdempotencyKey`, and blocks post-submit edits/attachments/detachments with HTTP `409`.
- **Controlled Revision**: `POST /:id/create-revision` creates a new child `DRAFT` referencing `parentRequestId` without mutating historical submitted snapshots.

---

## 5. Transaction-Link Architecture

- Normalized links stored in `banking_request_entity_links` validate server-side:
  1. Valid `entityType` (`TRADE_ORDER`, `SHIPMENT`, `DOCUMENT_GROUP`, `PREPARED_DOCUMENT`, `GENERATED_PDF_ARTIFACT`, `LEGACY_BANKING_REQUEST`).
  2. Entity existence in the authoritative SQLite table or `db.json` requests array (`404` if missing).
  3. Exact ownership match (`entityCompanyId === draft.companyId`, `403` on cross-company).
  4. Duplicate active link idempotency and append-only audit logging (`ENTITY_LINKED`, `ENTITY_DETACHED`).
- Transaction linking remains optional when `transactionLinkPolicy === 'OPTIONAL'`; no synthetic transactions are generated.

---

## 6. Attachment-Link Architecture

```
banking_requests
      │
      └──▶ banking_request_attachments (Metadata + Foreign Keys Only)
                ├── source_type = 'VAULT_DOCUMENT'
                │       ├── vault_document_id  ──▶ trade_documents(id)
                │       └── vault_version_id   ──▶ trade_document_versions(id)  [Pinned Version]
                └── source_type = 'GENERATED_PDF_ARTIFACT'
                        ├── artifact_id        ──▶ generated_document_artifacts(id)
                        ├── vault_document_id  ──▶ trade_documents(id)
                        └── vault_version_id   ──▶ trade_document_versions(id)  [Immutable PDF]
```

- Rejects frontend-supplied `storageKey`, `storage_key`, or `fileBuffer` with `HTTP 400`.
- Evaluates live source health on read (`AVAILABLE`, `SOURCE_ARCHIVED`, `SOURCE_FILE_MISSING`, `SOURCE_UNAVAILABLE`, `INTEGRITY_MISMATCH`) plus `isSupersededVersion` when a Vault document advances to a newer version while keeping the attachment pinned to its original version.

---

## 7. Proof of Physical Non-Duplication & Immutable Version Linkage

Verified directly by automated test **`Phase 6E-E PHYSICAL NON-DUPLICATION PROOF & Immutable Version Linkage (Vault + PDF Artifacts)`** in [`tests/phase6e_e_banking_requests.test.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/tests/phase6e_e_banking_requests.test.js):

1. **Zero Disk File Creation on Attach**:
   - Before attaching, recursive enumeration (`listFilesRecursive`) of `<dataDir>/secure_trade_vault` recorded the exact baseline file paths for the uploaded Vault PDF (`v1`) and Phase 6E-D generated PDF artifact (`artifact.id`).
   - After `POST /attachments` for both `VAULT_DOCUMENT` and `GENERATED_PDF_ARTIFACT`, `filesAfterAttach` matched `filesBeforeAttach` (`assert.deepEqual(filesAfterAttach, filesBeforeAttach)` — **0 new physical files created**).
   - SQLite table row counts (`trade_documents`, `trade_document_versions`, `generated_document_artifacts`) remained **identical** before and after attaching.
2. **Bit-Identical SHA-256 Digest**:
   - Recomputing SHA-256 directly from disk (`fs.readFileSync`) before and after attaching proved both the Vault PDF (`vaultShaAfter === vaultShaBefore`) and generated PDF artifact (`artShaAfter === artShaBefore`) remained bit-for-bit unchanged.
3. **Exact Immutable Artifact & Version Pinning**:
   - Attachment rows matched exact `artifactId === artifact.id`, `vaultDocumentId`, `vaultVersionId === vaultVer1Id`, and `snapshotSha256`.
   - Uploading replacement `v2` (`POST /api/trade/documents/:docId/versions`) kept the banking request attachment **pinned to `v1`** (`vaultVersionId === vaultVer1Id`, `vaultVersionNumber === 1`, `isSupersededVersion === true`, `currentVaultLatestVersionNumber === 2`) without silently redirecting to `v2`.
4. **Source File Survival After Detachment**:
   - Detaching the Vault attachment from the `DRAFT` (`DELETE .../attachments/:attId`) returned `status: 'DETACHED'`, kept the original physical file intact on disk (`fs.existsSync(diskVaultV1Path) === true`) with identical SHA-256, and `GET /api/trade/documents/:docId/download?version=1` continued serving `HTTP 200`.
5. **Unavailable Source Detection Without Substitution**:
   - Archiving the underlying Vault doc caused `GET /:id` on the submitted request to surface `availabilityStatus: 'SOURCE_ARCHIVED'` explicitly without substituting another file.

---

## 8. API Implementation & Files Changed

### Created Files
- [`PHASE_6E_E_IMPLEMENTATION_PLAN.md`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/PHASE_6E_E_IMPLEMENTATION_PLAN.md)
- [`server/trade/migrations/017_trade_banking_requests_6e_e.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/migrations/017_trade_banking_requests_6e_e.js)
- [`server/trade/repositories/BankingRequestRepository.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/repositories/BankingRequestRepository.js)
- [`server/trade/services/TradeBankingRequestService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/TradeBankingRequestService.js)
- [`server/routes/tradeBankingRequests.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/routes/tradeBankingRequests.js)
- [`portals/trade/TradeBankingRequestsView.jsx`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/portals/trade/TradeBankingRequestsView.jsx)
- [`tests/phase6e_e_banking_requests.test.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/tests/phase6e_e_banking_requests.test.js)
- [`PHASE_6E_E_IMPLEMENTATION_REPORT.md`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/PHASE_6E_E_IMPLEMENTATION_REPORT.md)

### Modified Files
- [`server/trade/migrations/index.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/migrations/index.js) — Registered `migration017`.
- [`server/trade/createTradeFoundation.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/createTradeFoundation.js) — Wired `bankingRequestRepo` & `bankingRequestService`.
- [`server/app.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/app.js) — Mounted `/api/trade/banking-requests`.
- [`Sidebar.jsx`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/Sidebar.jsx), [`App.jsx`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/App.jsx), [`Navbar.jsx`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/Navbar.jsx) — Added `Trade Banking Center` (Customer), `Trade Banking (RO)` (Auditor), and `Request Types Config` (Admin).

### Implemented Endpoints (`/api/trade/banking-requests`)
- `GET /categories`, `GET /types`, `GET /types/:code/schema`, `PATCH /config/types/:code`
- `GET /eligible-entities`, `GET /eligible-attachments`
- `GET /`, `POST /`, `GET /:id`, `PATCH /:id`
- `POST /:id/entity-links`, `DELETE /:id/entity-links/:linkId`
- `POST /:id/attachments`, `DELETE /:id/attachments/:attachmentId`
- `POST /:id/submit`, `POST /:id/create-revision`, `GET /:id/history`

---

## 9. RBAC & Security Verification

- **Customer**: Own-company access only (`403` cross-company on read, edit, attach, entity link, submit, and cross-company Vault/PDF linking).
- **Bank Officer**: Writes blocked (`403`); cross-bank reads blocked (`403`); no Phase 6E-E Bank Officer review workspace exposed in UI.
- **Compliance Auditor**: Read-only access (`200` list/detail/history; `403` on all `POST`/`PATCH`/`DELETE`; `0` create/edit/attach/submit buttons in UI).
- **Administrator**: Permitted request-type configuration only (`PATCH /config/types/:code` returns `200`; Customer/Auditor return `403`); blocked (`403`) from reading or mutating customer request records (`GET /`, `GET /:id`).
- **Unauthenticated**: Rejected with `401`.

---

## 10. Automated & Browser Verification Results

| Check | Scope | Result | Timing / Evidence |
|---|---|---|---|
| `node --test tests/phase6e_e_banking_requests.test.js` | Migration v17, 29 request types, lifecycle, physical non-duplication proof, entity links, 4-role RBAC | **5 / 5 Passed** (`0` fail, `0` skipped) | `15.10s` |
| `npm test` (`node --test tests/*.test.js`) | Full Phases 1–6E-E regression & 6E-E suite | **66 / 66 Passed** (`0` fail, `0` skipped) | `107.69s` (ran after all backend/test edits) |
| `node tests/phase6d_independent_audit_probe.mjs` | Phase 6D workflow & RBAC invariants | **19 / 19 Passed** | `schemaVersion: 5` intact |
| `npm run build` (`vite build`) | Production frontend bundle (post-final UI edit) | **Passed (Exit 0)** (`507` modules) | `8.20s` (`TradeBankingRequestsView` `53.87 kB`) |
| Live Browser Verification (`http://localhost:5173`) | Full 7-step Customer Wizard, Transaction link, Vault & PDF attach/preview/detach, Step preservation fix, Mobile `375×812`, Bank Officer boundary, Auditor RO, Admin Type Config | **Passed** | `0` console errors, `0` failed network requests (`PO-BRQ-2026-191D92` & `PO-BRQ-2026-F3CD92` submitted cleanly; mobile `375.2px <= 377px` zero overflow) |

---

## 11. Known Limitations, Prototype Boundaries & Next Gate

- **Mocked/Prototype vs Real-World Banking Scope**: All banking request references (`PO-BRQ-*`), trade coordination metadata, and existing demo bank records (`db.json`) are simulated workflow orchestration records only—no real bank integration, SWIFT/RTGS dispatch, FX booking, or official certificate issuance occurs.
- **Unmodified Storage Encryption Model**: Consistent with Phases 6A–6E-D, `secure_trade_vault/` relies on filesystem containment, server-side RBAC, and SHA-256 verification rather than per-file AES encryption at rest.
- **Minor UI Display Detail**: In the submitted Request Detail grid (`TradeBankingRequestsView.jsx`), conditional required schema fields (such as `Advance Percentage (%)` when `Advance Type` is not `PARTIAL_ADVANCE`) display `—` cleanly rather than hiding conditionally.
- **Next Gate**: **STOPPED after Phase 6E-E.** Ready for **Phase 6E-F** upon explicit user approval.
