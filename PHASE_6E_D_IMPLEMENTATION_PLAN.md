# PAYORBIT — PHASE 6E-D IMPLEMENTATION PLAN
## Professional PDF Generation, Document Rendering & Immutable Artifact Management

**Pre-Implementation Audit Completed:** `PHASE_6E_IMPLEMENTATION_PLAN.md`, `PHASE_6E_B_DATA_MAPPING.md`, `PHASE_6E_C_IMPLEMENTATION_PLAN.md`, `PHASE_6E_C_IMPLEMENTATION_REPORT.md`, `DocumentTemplateService.js`, `PreparedDocumentRepository.js`, `DocumentPrefillService.js`, `DocumentEditorService.js`, `TradeDocumentStorage.js`, `TradeDocumentVaultService.js`, `PdfAnnotatedViewer.jsx`, `PdfDocumentQualityService.js`, and `package.json`.  
**Execution Boundary:** Phase 6E-D ONLY (stopped prior to Phase 6E-E Banking Request Submission). Zero paid APIs or external rendering services.

---

## 1. Rendering Architecture

PDF generation runs exclusively on the Node.js server against an **immutable saved version** (`prepared_document_versions`) loaded authoritatively from SQLite (`trade_intel.sqlite`):

`Prepared Document` → `Open Editor (6E-C)` → `Validate (READY | NEEDS_REVIEW)` → `Save Version` → `Generate PDF (PdfDocumentRendererService + pdfkit)` → `Verify PDF via Local PDF.js (PdfTextExtractionService + PdfDocumentQualityService)` → `Store Immutably via Vault (TradeDocumentStorage + trade_documents)` → `Record Artifact Metadata (generated_document_artifacts)` → `Authorized Preview / Streaming Download (PDF.js Viewer)`

Never rendered from unsaved UI inputs, arbitrary client HTML, or unvalidated draft state.

---

## 2. PDF Generation Library & Rationale

- **Selected Library:** **`pdfkit` (`0.21.0`, MIT License)** paired with **`dejavu-fonts-ttf` (`2.37.3`, permissive Bitstream Vera / Arev open-source license)**.
- **Rationale:**
  1. Pure Node.js in-process deterministic stream rendering (`Buffer` output, `bufferPages: true` enabling exact `Page X of Y` footers without guessing total page count upfront).
  2. Native A4 dimensions (`595.28 × 841.89 pt`), configurable `portrait` / `landscape` orientation, precise box/text measurement (`heightOfString`, `widthOfString`), automatic multi-page breaks, and repeating column headers.
  3. Full Unicode glyph coverage (`₹` INR, `€` EUR, `£` GBP, `¥` JPY/CNY, `—`, `Müller`, `Zürich`, `São Paulo`, extended Latin/Greek/Cyrillic) via embedded TrueType CID Type0 fonts (`DejaVuSans.ttf`, `DejaVuSans-Bold.ttf`) — zero browser headless binary bloat and zero paid APIs.

---

## 3. Template Rendering Strategy (All 8 Templates via One Engine)

Instead of 8 separate PDF codebases, `PdfDocumentRendererService` uses a **configuration-driven sectioned layout renderer** fed cleanly by:
- Saved version data (`fields[]`, `lineItems[]`, `conflicts[]`, `financialSummary`, `validationReport`)
- Pinned `document_template_versions` metadata (`layoutSections`, `formattingConfig`, `supportedFields`, `disclaimerText`)
- Document-type profile map defining only subtle structural presentation variations (e.g., Party Block labels for Seller/Buyer vs. Shipper/Consignee vs. Bank Recipient Letterhead block, line-item column subsets for Packing List weights/packages vs. Commercial Invoice pricing, and Bank/Checklist narrative & checklist blocks) across:
  1. `Commercial Invoice` (`TPL-CI`)
  2. `Proforma Invoice` (`TPL-PI`)
  3. `Packing List` (`TPL-PL`)
  4. `Purchase Order` (`TPL-PO`)
  5. `Export Order Summary` (`TPL-EOS`)
  6. `Import Order Summary` (`TPL-IOS`)
  7. `Bank Request Cover Letter` (`TPL-BCL`)
  8. `Document Submission Checklist` (`TPL-DSC`)

Every rendered PDF includes clean trade-document typography, subtle PayOrbit wordmark, document reference/version badge, UTC generation timestamp, clear provenance indicators where values are unconfirmed or missing, page numbers (`Page X of Y`), signature/authorization block (clearly non-signed), and the mandatory PayOrbit non-official/non-legal disclaimer.

---

## 4. Snapshot Integrity & Readiness Gate

1. **Authoritative Version Resolution:** Backend requires an explicit `preparedDocumentVersionId` OR resolves `draft.currentSnapshotVersion`, verifies that `version_stamp` / `prepared_version_id` has not mutated during the transaction, and renders strictly from that snapshot's persisted `fields`, `lineItems`, `financialSummary`, and `validationReport`.
2. **Readiness Gate (Reusing 6E-C Validation Engine):**
   - `BLOCKED` → Rejected (`HTTP 400`, explicit blocking reasons returned; cannot be bypassed via direct API call).
   - `NEEDS_REVIEW` → Permitted, recording `validation_state_at_generation = 'NEEDS_REVIEW'` + warnings summary metadata both in DB and subtly on document footer/header notice.
   - `READY` → Permitted (`validation_state_at_generation = 'READY'`).
3. **Monetary Fidelity:** Reproduces persisted string representations and BigInt ISO-4217 currency precision (`JPY` 0 decimals, `KWD` 3 decimals, `USD`/`INR`/`EUR`/`GBP` 2 decimals) without recalculating with floating point or fabricating missing values.

---

## 5. Secure Storage Architecture & Encryption Disclosures

- Reuses existing [`TradeDocumentStorage.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/TradeDocumentStorage.js) + Vault persistence (`trade_documents`, `trade_document_versions`):
  - Stored outside public web root at `<dataDir>/secure_trade_vault/<companyId>/<uuid>.pdf`.
  - Written with exclusive-create flag (`wx`), preventing overwrites.
  - Strict containment check (`path.resolve` prefix guard) and filename sanitization (`sanitizeFilename`).
  - Server-generated SHA-256 checksum (`sha256_hash`) verified before streaming downloads and exposed in metadata (never physical `storage_key`).
- **Existing Vault Encryption Disclosure (Observed Reality):** Neither `TradeDocumentStorage` nor existing Phase 6A Vault applies application-layer symmetric file encryption at rest; security relies on filesystem boundary isolation, opaque UUID filenames, SHA-256 integrity checks, and server-side RBAC. This report and code documentation explicitly avoid claiming at-rest encryption.

---

## 6. Database Schema (`Migration v16`: `016_generated_pdf_artifacts_6e_d.js`)

Additive table `generated_document_artifacts`:
- `id` (`GPDF-...`), `company_id` (FK), `prepared_document_id` (FK), `prepared_version_id` (FK), `prepared_snapshot_version`, `template_id` (FK), `template_version_id` (FK), `template_version_number`, `document_type`, `orientation` (`PORTRAIT` | `LANDSCAPE`), `vault_document_id` (FK `trade_documents`), `vault_version_id` (FK `trade_document_versions`), `original_filename`, `mime_type` (`application/pdf`), `file_size`, `sha256_hash`, `page_count`, `validation_state_at_gen`, `validation_warnings_json`, `pdf_verification_json`, `engine_version`, `status` (`GENERATED` | `VERIFICATION_FAILED`), `generated_by`, `generated_by_name`, `created_at`.
- Unique idempotency constraint on `(prepared_document_id, prepared_version_id, orientation)` where `status = 'GENERATED'` so duplicate clicks never spawn duplicate artifacts while allowing portrait/landscape or subsequent saved versions (`v2`, `v3`) cleanly without overwriting older PDFs.

---

## 7. API Architecture & RBAC (`/api/trade/prepared-documents`)

- `POST /drafts/:id/generate-pdf` (`Customer` own company only; `403` for Bank Officer, Auditor, Admin, cross-company)
- `GET /drafts/:id/artifacts` (`Customer` own company, `Bank Officer` `bankId`-scoped companies, `Auditor` read-only; `Admin` `403`)
- `GET /artifacts/:artifactId` (Authorized metadata + SHA-256 + verification summary)
- `GET /artifacts/:artifactId/download?inline=1` (Authorized binary PDF streaming with `X-Content-Type-Options: nosniff`, `Cache-Control: private, no-store`, SHA-256 tamper verification on disk, `inline` vs `attachment` disposition)

---

## 8. Local PDF Verification

Immediately after rendering bytes, `DocumentPdfService` parses the generated buffer using existing **`PdfTextExtractionService`** + **`PdfDocumentQualityService`** (powered by Mozilla `pdfjs-dist@6.5.438`):
- Verifies valid PDF header (`%PDF-1.`), non-empty buffer, `pageCount >= 1`, `SOURCE_CONTENT_CLIPPED` absent, and expected document title/reference text extractable across rendered pages.
- Rejects and blocks storage if corruption or clipping is detected.

---

## 9. Error Handling

- Validation `BLOCKED` → `HTTP 400` with explicit blockers.
- Unsaved/nonexistent `preparedVersionId` → `HTTP 404` / `HTTP 400`.
- Unsupported orientation (`!= PORTRAIT | LANDSCAPE`) → `HTTP 400`.
- Corrupted/missing Vault file at download time (hash mismatch or missing blob) → `HTTP 500` / `HTTP 404` integrity error without leaking paths.
- Cross-company / unauthorized role access → `HTTP 403`.

---

## 10. Testing & Visual Quality Audit Strategy

- Automated `tests/phase6e_d_pdf_generation.test.js` covering all 24 requirements from Prompt Section 12.
- Scripted + inspected real PDF visual audit generating sample PDFs for all 8 templates (including multi-page long descriptions + Unicode/INR/EUR/JPY/KWD symbols + Landscape option), rendering/checking text bounding boxes & clipping via PDF.js and inspecting pages cleanly before reporting completion.
- Full `npm test`, `phase6d_independent_audit_probe.mjs`, `npm run build`, and 4-role × desktop (`1440×900`) & mobile (`375×812`) browser verification.
