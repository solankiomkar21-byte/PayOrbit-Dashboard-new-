# PAYORBIT — PHASE 6E-C IMPLEMENTATION PLAN
## Document Editor & Controlled Document Modification

**Pre-Implementation Audit Completed:** Phase 6E-A (`013_document_templates_6e_a.js`, `DocumentTemplateService`), Phase 6E-B (`014_prepared_documents_6e_b.js`, `PreparedDocumentRepository`, `DocumentPrefillService`, `TradeDocumentPreparationView.jsx`, `PHASE_6E_B_DATA_MAPPING.md`), and Phase 6B–6D verification utilities (`DocumentFieldValidationService`, `iso4217.js`, `rateMath.js`, `DocumentWorkflowService`).  
**Scope Boundary:** Controlled document editor ONLY. Excludes PDF generation (`6E-D`), external banking request submission (`6E-E+`), FIRC/customs filings, or paid APIs.

---

## 1. Existing Architecture Assessment

- **Persistence (`trade_intel.sqlite` at `v14`):** `prepared_documents` holds active draft state, `version_stamp` (optimistic concurrency), `current_snapshot_version`, `fields_json`, `line_items_json`, `conflicts_json`, `completion_summary_json`, and `source_snapshot_json`. `prepared_document_versions` preserves immutable snapshots; `prepared_document_audit` logs append-only mutations. `server/data/db.json` remains untouched at `schemaVersion: 5`.
- **Template Schemas (`6E-A`):** 8 versioned templates (`TPL-CI`, `TPL-PI`, `TPL-PL`, `TPL-PO`, `TPL-EOS`, `TPL-IOS`, `TPL-BCL`, `TPL-DSC`) define `supportedFields` (with `key`, `label`, `group`, `type`, `required`, `sourceHint`), `requiredFields`, `optionalFields`, `validationRules`, `formattingConfig` (`A4`, `ISO_4217`), and `layoutSections`.
- **Reusable Validation & Exact Monetary Utilities:**
  - `DocumentFieldValidationService` (`validateField`, `normalizeDateString`, 11 ICC Incoterms, HS 4–10 digit check, ambiguous `$` warning).
  - `iso4217.js` (`ISO_4217_CODES`, `getCurrencyMinorUnits`, `formatScaled1e4ForCurrency`).
  - `PdfTableExtractionService.js` / `DocumentFieldNormalizationService.js` (`parseMoneyOrNumber1e4`, `BigInt` 1e4 scaled arithmetic).

---

## 2. Database Changes (Additive Migration `v15`)

File: `server/trade/migrations/015_document_editor_6e_c.js`
- Add columns to `prepared_documents`:
  - `editor_status TEXT NOT NULL DEFAULT 'NOT_OPENED'` (`NOT_OPENED | IN_EDITOR | READY_FOR_PDF`)
  - `validation_state TEXT NOT NULL DEFAULT 'NEEDS_REVIEW'` (`READY | NEEDS_REVIEW | BLOCKED`)
  - `validation_report_json TEXT NOT NULL DEFAULT '{}'`
  - `financial_summary_json TEXT NOT NULL DEFAULT '{}'`
  - `last_edited_by TEXT DEFAULT ''`
  - `last_edited_by_name TEXT DEFAULT ''`
  - `last_edited_at TEXT DEFAULT ''`
- Add columns to `prepared_document_versions`:
  - `save_operation_id TEXT DEFAULT ''`
  - `validation_state TEXT NOT NULL DEFAULT 'NEEDS_REVIEW'`
  - `validation_report_json TEXT NOT NULL DEFAULT '{}'`
  - `financial_summary_json TEXT NOT NULL DEFAULT '{}'`
  - `changed_fields_json TEXT NOT NULL DEFAULT '[]'`
- `down(db)` cleanly drops additive columns without touching `v14` rows or `db.json`.

---

## 3. Editor Data Flow & Draft Lifecycle

`Prepared Draft (6E-B)` → `Open Editor` → `Review & Edit Fields / Line Items` → `Run Deterministic Validation (READY / NEEDS_REVIEW / BLOCKED)` → `Save Immutable Version Snapshot (v+1 with saveOperationId)` → `Preview Formatted Summary` → `Ready for PDF Generation (6E-D Handoff)`

- Source documents in the Vault (`trade_documents`), `document_confirmations`, `trade_orders`, and `db.json` banking requests are **never mutated** by editor actions.

---

## 4. Field-Level Editing & Provenance Preservation

1. **First Edit Preservation:** Before updating a field value, capture `field.originalProvenance` (`{ value, status, sourceType, sourceEntity, sourceId, sourceVersion, sourceField, sourceValue, verificationStatus, prefillMethod }`) permanently on the field record.
2. **Confirmed-Source Override Policy:** Editing a field whose `originalProvenance` (or current state) is `CONFIRMED_DOCUMENT` or `CONFIRMED_TRANSACTION` requires a non-empty `reason` (>= 3 characters), returning HTTP `400` if missing.
3. **Origin Transition:** Edited non-empty values transition current provenance to `sourceType: 'USER_ENTERED'`, `status: 'MANUALLY_ENTERED'`, while preserving `originalProvenance`, `candidates[]`, and appending to `editHistory[]` (`{ previousValue, newValue, actorUserId, actorName, actorRole, reason, timestamp, saveOperationId }`).
4. **Clearing Optional Fields:** Setting value to empty resets `value: null`, `status: 'MISSING'` while preserving `originalProvenance` and `editHistory[]`.

---

## 5. Template-Driven UI & Line-Item Editor

- **3-Panel Responsive Layout (`TradeDocumentEditorView.jsx`):**
  - **Left Panel:** Document sections derived dynamically from `templateVersion.supportedFields` groups + `layoutSections`, field completion nav, validation status counts, missing required indicators.
  - **Main Panel:** Template-driven field inputs (`string`, `multiline`, `date`, `currency_iso`, `country_iso2`, `incoterm`, `money`, `number`), editable & soft-deletable line-item table with row restore and `SYSTEM_CALCULATED` subtotals/grand total breakdown, plus explicit rounding & reconciliation indicators (never auto-adjusting user totals), and Preview tab (`Ready for PDF Generation` handoff state, without generating PDFs).
  - **Right Panel:** Active field's `originalProvenance` vs. current provenance, candidate evidence, validation warnings, per-field `editHistory[]`, draft snapshot version switcher, and two-version diff comparator.
- **Zero-Float-Drift Currency Precision:** All quantity × unitPrice and header discount/freight/insurance/tax sums run in `BigInt` (`1e4` scale), rounding to exact ISO 4217 minor units (`0` for `JPY`/`KRW`/`VND`/`CLP`, `3` for `KWD`/`BHD`/`OMR`/`JOD`/`TND`, `2` for `USD`/`INR`/`EUR`/`GBP`), explicitly reporting any rounding delta.

---

## 6. Deterministic Validation Strategy

`DocumentEditorService._evaluateValidation(draft, templateVersion, financialSummary)` validates:
- Missing required fields (`REQUIRED_FIELD_MISSING` -> `BLOCKED`)
- Field format/type validity via `DocumentFieldValidationService` (dates, ISO 4217 currency, bare `$` warning, HS 4–10 digits, Incoterms, negative/invalid amounts)
- Currency consistency across active line items vs. document `currency`
- Quantity/unit presence & line-item `qty × unitPrice` vs. explicit `lineTotal` reconciliation
- Document financial reconciliation (`calculatedGrandTotal` vs. declared `total_invoice_amount` / `total_amount` -> `BLOCKED` on mismatch)
- International origin vs. destination country check (`WARNING` if identical) & logical date order (`valid_until >= invoice_date`)
- Open source conflicts (`CONFLICTS_PENDING` -> `BLOCKED`)
- Unresolved source drift/critical discrepancy warnings

Output states: **`READY`** (0 blockers, 0 warnings), **`NEEDS_REVIEW`** (0 blockers, >=1 warnings), **`BLOCKED`** (>=1 blockers), plus mandatory PayOrbit non-legal disclaimer.

---

## 7. API Architecture (`/api/trade/prepared-documents`)

Extending `server/routes/preparedDocuments.js` cleanly:
- `GET /drafts/:id/editor` — Retrieve draft, pinned template schema, validation report, financial summary, version history, and audit trail.
- `PATCH /drafts/:id/fields` (`requireNonAuditor`) — Controlled single/multi-field edit with confirmed-source reason check, optimistic concurrency (`expectedVersionStamp`), immutable snapshot `v+1`, and validation recomputation.
- `POST /drafts/:id/line-items` (`requireNonAuditor`) — Add line item with exact `BigInt` calculation.
- `PATCH /drafts/:id/line-items/:lineItemId` (`requireNonAuditor`) — Update line item with exact `BigInt` recalculation & conflict-free reconciliation checks.
- `DELETE /drafts/:id/line-items/:lineItemId` & `POST /drafts/:id/line-items/:lineItemId/restore` (`requireNonAuditor`) — Soft delete and restore with audit trail.
- `POST /drafts/:id/save` (`requireNonAuditor`) — Batch save fields/line items with `saveOperationId`, optimistic concurrency (`409` on conflict), and immutable snapshot creation.
- `GET /drafts/:id/versions` & `GET /drafts/:id/versions/compare?from=X&to=Y` — Snapshot list & deterministic field/line/status diffing.
- `GET /drafts/:id/validation` — Deterministic validation & financial breakdown evaluation.

All mutations reject frontend-supplied `companyId`, provenance fields, calculated totals, or permission claims (`server` computes authoritatively).

---

## 8. RBAC & Testing Strategy

- **RBAC:** Customer writes own company drafts only (`403` cross-company); Bank Officer read-only for `bankId`-assigned companies (`403` write); Auditor read-only across permitted records (`403` write); Admin restricted to `/config` without unrestricted customer draft access (`403`).
- **Testing:** Dedicated `tests/phase6e_c_editor.test.js` covering all 18 checklist scenarios, full `npm test` regression, `phase6d_independent_audit_probe.mjs`, `npm run build`, and 4-role × Desktop (`1440×900`) & Mobile (`375×812`) browser verification.
