# PAYORBIT — PHASE 6E-E IMPLEMENTATION PLAN
## Banking Request Management & Transaction-Linked Document Coordination

**Subphase:** 6E-E  
**Date:** 2026-12-20  
**Status:** Architecture Audit Complete — Pre-Implementation Plan  

---

## 1. Existing Banking & Trade Architecture Assessment

### 1.1 Existing Systems Audited
1. **Legacy Phases 1–5 Banking Workflow (`server/data/db.json` & `server/app.js`)**:
   - Requests (`PO-REQ-1001`..`PO-REQ-1007`), bank assignments, queries, officer decisions, and Treasury transactions live in `server/data/db.json` (`schemaVersion: 5`) served at `/api/requests/*`.
   - Frontend views (`CustomerRequestsList.jsx`, `CreateRequestWizard.jsx`, `OfficerRequestInbox.jsx`, `SharedRequestInspector.jsx`) depend directly on `db.json` and `PayOrbitContext.jsx`.
   - **Preservation Decision**: Phase 6E-E **must NOT alter or migrate `server/data/db.json`** (`schemaVersion: 5`). Legacy `/api/requests/*` remains completely intact. Phase 6E-E implements GTOS Banking Request Management in `trade_intel.sqlite` under `/api/trade/banking-requests/*` with a dedicated GTOS navigation entry (`Trade Banking Requests` in Customer Workspace, Read-Only Audit tab for Auditor, and Request Type Config tab for Admin).
2. **Secure Trade Document Vault (`TradeDocumentVaultService.js`, `TradeDocumentStorage.js`, `TradeDocumentRepository.js`)**:
   - Physical files are written once (`wx` exclusive flag) inside `<dataDir>/secure_trade_vault/<companyId>/<uuid>.<ext>` tracked by `trade_documents` and immutable `trade_document_versions` (`id`, `version_number`, `sha256_hash`, `original_filename`, `mime_type`, `file_size`).
   - Public repository methods (`sanitizeDocumentRow`, `sanitizeVersionRow`) deliberately omit internal `storage_key`.
   - Archiving marks `is_archived = 1`, `status = 'ARCHIVED'` while retaining immutable version records unless missing on disk.
3. **Immutable PDF Artifacts (`GeneratedPdfArtifactRepository.js`, `DocumentPdfService.js`)**:
   - Generated A4 PDFs are stored in `generated_document_artifacts` and linked to `prepared_documents`, `prepared_document_versions`, `trade_documents`, and `trade_document_versions`, identified by `artifact.id`, `preparedVersionId`, `preparedSnapshotVersion`, `vaultDocumentId`, `vaultVersionId`, and `sha256Hash`.
4. **Prefill & Editor (`PreparedDocumentRepository.js`, `DocumentPrefillService.js`, `DocumentEditorService.js`)**:
   - `TradeFoundationService.resolveAllowedCompanyIds(user)` is the single authoritative RBAC company-scoping helper (`Customer`: own `companyId` + `memberships`; `Bank Officer`: companies whose legacy requests belong to `user.bankId`; `Auditor`/`Admin`: `null`, with Admin restricted from customer operational data unless explicitly scoped).
   - `TradeOperationsRepository` manages company-scoped `trade_orders` and `shipments`.
   - `CrossDocValidationRepository` manages `trade_document_groups` (`DOCUMENT_GROUP`).

### 1.2 Architectural Conflicts Checked
- **No table name collision**: `trade_intel.sqlite` (through Migration `v16`) currently contains zero `banking_request*` tables.
- **Overlapping Prompt Category Names**: Prompt Section 4 lists `Inward Remittance` under both `EXPORT_PROCEEDS` and `REMITTANCE_SERVICES`. To honor *"Avoid duplicate request types where categories overlap"*, `Inward Remittance` is canonically placed once under `REMITTANCE_SERVICES` with multi-direction metadata, while `EXPORT_PROCEEDS` covers `Export Bill Realization`, `Export Proceeds Follow-up`, and `Export Documentation Request`.

---

## 2. Request Lifecycle (`DRAFT → SUBMITTED`)

Phase 6E-E strictly implements **two statuses only**:

```
DRAFT  ──(Customer Validate & Submit)──▶  SUBMITTED (Immutable Snapshot)
```

1. **`DRAFT`**:
   - Created via `POST /api/trade/banking-requests` (`idempotencyKey` supported).
   - Mutable by owning Customer via `PATCH /api/trade/banking-requests/:id`.
   - Supports attaching/detaching transaction links (`banking_request_entity_links`) and Vault/PDF references (`banking_request_attachments`).
   - Optimistic concurrency enforced via `version_stamp` (`expectedVersionStamp` mismatch returns `HTTP 409`).
2. **`SUBMITTED`**:
   - Triggered exclusively via `POST /api/trade/banking-requests/:id/submit` after full server-side schema & attachment validation.
   - Records `submitted_at`, `submitted_by`, `submitted_by_name`, increments `current_version`, and writes an immutable `banking_request_versions` snapshot containing frozen `form_data_json`, `attachments_snapshot_json`, and `entity_links_snapshot_json`.
   - Blocks silent mutations (`PATCH`, `attach`, `detach`, `link`, `unlink`, duplicate incompatible re-submit) with `HTTP 409` (same `idempotencyKey` returns idempotent response).
   - Controlled follow-up corrections after submission use explicit child revision draft creation (`POST /api/trade/banking-requests/:id/create-revision`) linking `parent_request_id` to the immutable submitted request without altering historical records.
3. **Out of Scope**: No `UNDER_REVIEW`, `ACTION_REQUIRED`, `APPROVED`, `REJECTED`, officer decisioning, or external bank dispatch exists in 6E-E.

---

## 3. Request Categories & Configurable Types

All 7 categories and 30 unique types are seeded in `banking_request_types` (Migration `v17`) with metadata schemas (`field_schema_json`), `attachment_requirements_json`, `transaction_link_policy` (`OPTIONAL` | `RECOMMENDED` | `REQUIRED_IF_TRADE_LINKED`), and `is_active`:

1. **Import Payments (`IMPORT_PAYMENTS`)**:
   - `IMP_ADV_PAY`: Advance Payment Against Imports
   - `IMP_BILL_PAY`: Import Bill Payment
   - `IMP_REMIT`: Import Remittance
   - `IMP_PAY_FOLLOWUP`: Import Payment Follow-up
2. **Export Proceeds (`EXPORT_PROCEEDS`)**:
   - `EXP_BILL_REAL`: Export Bill Realization
   - `EXP_PROC_FOLLOWUP`: Export Proceeds Follow-up
   - `EXP_DOC_REQ`: Export Documentation Request
3. **Trade Finance (`TRADE_FINANCE`)**:
   - `TF_LC_REQ`: Letter of Credit Request
   - `TF_LC_AMEND`: Letter of Credit Amendment
   - `TF_BG_REQ`: Bank Guarantee Request
   - `TF_BG_AMEND`: Bank Guarantee Amendment
   - `TF_PRE_SHIP`: Pre-shipment Finance Inquiry
   - `TF_POST_SHIP`: Post-shipment Finance Inquiry
4. **Forex Services (`FOREX_SERVICES`)**:
   - `FX_CONV_REQ`: Forex Conversion Request
   - `FX_FWD_INQ`: Forward Contract Inquiry
   - `FX_RATE_INQ`: Currency Rate Inquiry
   - `FX_DOC_REQ`: Foreign Exchange Documentation Request
5. **Remittance Services (`REMITTANCE_SERVICES`)**:
   - `REM_INWARD`: Inward Remittance *(canonical single home across Export/Remittance)*
   - `REM_OUTWARD`: Outward Remittance
   - `REM_STATUS_INQ`: Remittance Status Inquiry
6. **Bank Documentation (`BANK_DOCUMENTATION`)**:
   - `BD_FIRC_REQ`: FIRC / e-FIRC Request
   - `BD_BRC_REQ`: BRC / eBRC Assistance Request
   - `BD_STMT_REQ`: Bank Statement Request
   - `BD_CERT_REQ`: Bank Certificate Request
   - `BD_DOC_CLARIFY`: Bank Document Clarification
7. **Compliance & KYC (`COMPLIANCE_KYC`)**:
   - `KYC_UPDATE`: KYC Update Request
   - `KYC_IEC_UPDATE`: IEC / KYC Information Update
   - `KYC_PURPOSE_CODE`: Purpose Code Clarification
   - `KYC_BANK_QUERY`: Bank Compliance Query

Each type defines structured typed fields (`text`, `number`, `currency`, `date`, `select`, `textarea`), `required: true/false`, conditional rules (`conditionalOn`), and validation constraints.

---

## 4. Transaction & Entity Linking Architecture (`banking_request_entity_links`)

Normalized links replace unstructured JSON blobs. Supported server-validated entity types:
- `TRADE_ORDER` → `trade_orders` (`company_id` verified)
- `SHIPMENT` → `shipments` (`company_id` verified)
- `DOCUMENT_GROUP` → `trade_document_groups` (`company_id` verified)
- `PREPARED_DOCUMENT` → `prepared_documents` (`company_id` verified)
- `GENERATED_PDF_ARTIFACT` → `generated_document_artifacts` (`company_id` verified)
- `LEGACY_BANKING_REQUEST` → `db.json` `requests` (`companyId` verified)

Server validation enforces: existence in authoritative table/store, identical `companyId`, active RBAC write check, uniqueness for active link `(banking_request_id, entity_type, entity_id)`, and append-only `ENTITY_LINKED` / `ENTITY_DETACHED` audit logging. Transaction linking remains optional when not required by the request type; fake transactions are never fabricated.

---

## 5. Reference-Only Document Attachment Architecture (`banking_request_attachments`)

**Invariant: ZERO physical file duplication and ZERO Vault record duplication.**

```
banking_requests
      │
      └──▶ banking_request_attachments (metadata + FK pointer only)
                ├── source_type = 'VAULT_DOCUMENT'
                │       ├── vault_document_id  ──▶ trade_documents(id)
                │       └── vault_version_id   ──▶ trade_document_versions(id)  [Pinned Immutable Version]
                └── source_type = 'GENERATED_PDF_ARTIFACT'
                        ├── artifact_id        ──▶ generated_document_artifacts(id)
                        ├── vault_document_id  ──▶ trade_documents(id)
                        └── vault_version_id   ──▶ trade_document_versions(id)  [Exact Artifact Snapshot]
```

Rules enforced:
1. Attaching `VAULT_DOCUMENT` resolves the authoritative `trade_documents` row and pins a specific `trade_document_versions` row (`versionId` supplied by user or `latest_version_id` resolved server-side at attach time), storing `snapshot_sha256`, `snapshot_filename`, `snapshot_mime_type`, and `snapshot_document_type`. If the Vault document is later replaced with `v2`, the attachment **stays pinned to `v1`**.
2. Attaching `GENERATED_PDF_ARTIFACT` links `generated_document_artifacts.id` and mirrors its immutable `vault_document_id`, `vault_version_id`, `prepared_document_id`, `prepared_snapshot_version`, and `sha256_hash`.
3. **Never** calls `TradeDocumentStorage.writeImmutableVersion`, `VaultService.uploadDocument`, or `DocumentPdfService.generatePdfForDraftVersion`. Vault file counts and SHA-256 digests on disk remain byte-for-byte unchanged.
4. Detaching sets `status = 'DETACHED'` (`detached_at`, `detached_by`, `detach_reason`) on the link row while keeping the source Vault document/artifact completely untouched.
5. Reading attachments evaluates live source availability (`ACTIVE`, `SOURCE_ARCHIVED`, `SOURCE_FILE_MISSING`, `INTEGRITY_MISMATCH`) cleanly without silently substituting another file.
6. Previews and downloads stream strictly via authorized Vault/Artifact endpoints using server-resolved paths; `storage_key` is never stored or exposed in banking request records.

---

## 6. Database Design (Additive Migration `017_trade_banking_requests_6e_e.js`)

Tables added in `trade_intel.sqlite` with clean `down(db)` rollback:
1. `banking_request_types`: configurable categories, codes, direction scope, field schemas, attachment guidance, transaction-link policies, `is_active`, `version`, `updated_at`, `updated_by`.
2. `banking_requests`: `id` (`BRQ-...`), `reference_number` (unique `PO-BRQ-YYYY-XXXXXX`), `company_id`, `parent_request_id`, `category_code`, `request_type_code`, `title`, `priority` (`NORMAL` | `HIGH` | `URGENT`), `status` (`DRAFT` | `SUBMITTED`), `form_data_json`, `notes`, `current_version`, `version_stamp`, `idempotency_key`, `submitted_at`, `submitted_by`, `submitted_by_name`, `created_by`, `created_by_name`, `created_at`, `updated_at`.
3. `banking_request_versions`: immutable submission/amendment snapshots (`id`, `banking_request_id`, `version_number`, `status_at_snapshot`, `form_data_json`, `attachments_snapshot_json`, `entity_links_snapshot_json`, `change_note`, `created_by`, `created_by_name`, `created_at`), `UNIQUE(banking_request_id, version_number)`.
4. `banking_request_attachments`: normalized reference links (`id`, `banking_request_id`, `company_id`, `source_type`, `vault_document_id`, `vault_version_id`, `vault_version_number`, `artifact_id`, `prepared_document_id`, `prepared_snapshot_version`, `snapshot_filename`, `snapshot_mime_type`, `snapshot_document_type`, `snapshot_sha256`, `attachment_description`, `status`, `attached_by`, `attached_by_name`, `attached_at`, `detached_by`, `detached_at`, `detach_reason`).
5. `banking_request_entity_links`: normalized entity links (`id`, `banking_request_id`, `company_id`, `entity_type`, `entity_id`, `entity_label`, `entity_direction`, `entity_summary_json`, `status`, `linked_by`, `linked_by_name`, `linked_at`, `detached_by`, `detached_at`).
6. `banking_request_audit`: append-only events (`id`, `banking_request_id`, `company_id`, `actor_user_id`, `actor_role`, `actor_name`, `action`, `previous_value_json`, `new_value_json`, `reason`, `created_at`).

---

## 7. Authorization Model (4-Role RBAC)

| Role | Config Types Read | Config Types Write | Request Create / Draft Edit / Attach / Submit | Read Company Requests & Attachments | Cross-Company |
|---|---|---|---|---|---|
| **Customer** | `200` (active) | `403` | `200`/`201` (own `companyId` only) | `200` (own `companyId` only) | `403` |
| **Bank Officer** | `200` (active) | `403` | `403` (writes blocked) | `200` (assigned bank companies only; no Officer review UI built in 6E-E) | `403` |
| **Compliance Auditor** | `200` (all) | `403` | `403` (strictly read-only) | `200` (read-only across platform) | N/A (RO) |
| **Administrator** | `200` (all) | `200` (manage config) | `403` (unless explicit company membership) | `403` (unrestricted customer data denied) | `403` |
| **Unauthenticated** | `401` | `401` | `401` | `401` | `401` |

---

## 8. API Architecture (`/api/trade/banking-requests`)

- `GET /categories` — List categories & active request types (all auth roles).
- `GET /types` — List request type schemas (Admin/Auditor see inactive too; query `?category=&search=`).
- `GET /types/:code/schema` — Dynamic schema & validation rules for selected type.
- `PATCH /config/types/:code` — Admin-only configuration update (`isActive`, `description`, `priority`, `fieldSchema`, `attachmentRequirements`).
- `GET /eligible-entities` — Own-company trade orders, shipments, document groups, prepared docs, generated PDFs, and legacy requests for Step 4 picker.
- `GET /eligible-attachments` — Own-company active Vault documents (with versions) and generated PDF artifacts for Step 5 reusable picker (`?search=&sourceType=&docType=`).
- `GET /` — List requests scoped by company/RBAC with summary KPI counts + search, category, type, status (`DRAFT`/`SUBMITTED`), and date range filters.
- `POST /` — Create `DRAFT` request (Customer only; `idempotencyKey` supported).
- `GET /:id` — Full request detail, live attachment availability status, entity links, immutable versions, and audit history.
- `PATCH /:id` — Update `DRAFT` form fields, title, priority, notes (`expectedVersionStamp` optimistic lock; `409` on `SUBMITTED`).
- `POST /:id/entity-links` & `DELETE /:id/entity-links/:linkId` — Link/unlink verified own-company trade entities on `DRAFT`.
- `POST /:id/attachments` & `DELETE /:id/attachments/:attachmentId` — Attach/detach Vault document version or generated PDF artifact reference on `DRAFT` (never copying files).
- `POST /:id/submit` — Server-side schema + attachment validation, freeze `SUBMITTED` immutable version snapshot (`idempotencyKey` + `expectedVersionStamp` supported).
- `POST /:id/create-revision` — Create a controlled follow-up `DRAFT` referencing a `SUBMITTED` parent request (`parentRequestId`) without mutating historical snapshots.
- `GET /:id/history` — Append-only audit events & snapshots.

---

## 9. Validation Rules

- Server reloads authoritative `banking_request_types.field_schema_json`.
- Unknown `requestTypeCode` or `is_active = 0` type rejected on new draft creation (`400`).
- Conditional & required fields evaluated dynamically (e.g., `currency` validated against ISO-4217; `amount` strictly parsed positive finite decimal; dates verified `YYYY-MM-DD`).
- Cross-company payload IDs (`companyId`, `vaultDocumentId`, `artifactId`, `entityId`) rejected with `403` whenever ownership validation fails.
- Client cannot submit raw storage keys or pre-marked `status: 'SUBMITTED'` on `POST /`.

---

## 10. Migration & Regression Risks

- **SQLite FK Safety on `v17` Upgrade/Rollback**: `down(db)` drops tables in strict reverse dependency order (`banking_request_audit`, `banking_request_entity_links`, `banking_request_attachments`, `banking_request_versions`, `banking_requests`, `banking_request_types`).
- **Dual Banking Routes Risk**: Existing `/api/requests` (`db.json`) routes remain untouched and tested by `phase1`–`phase6e_d` tests; new UI uses clearly distinguished label (`Trade Banking Requests` under GTOS Workspace alongside existing `Banking Requests` legacy requests).
- **Physical Non-Duplication Proof**: Dedicated test in `tests/phase6e_e_banking_requests.test.js` will assert pre/post disk file count in `secure_trade_vault`, pre/post `trade_documents` + `trade_document_versions` SQLite row counts, identical pre/post disk SHA-256 digests, exact `vault_version_id` / `artifact_id` linkage even after Vault v2 upload, and physical file survival after draft detachment.
