# PAYORBIT — PHASE 6E-B DATA MAPPING & PREFILL SPECIFICATION
## Prefilled Document Preparation & Source Data Intelligence

**Status:** Pre-Implementation Specification (Phase 6E-B)  
**Database Target:** `server/data/trade_intel.sqlite` (Additive Migration `v14`, preserving `db.json` at `schemaVersion: 5`)  
**Scope:** Deterministic data prefill, field-level provenance, explicit conflict detection/resolution, and immutable prepared-document snapshots across all 8 Phase 6E-A templates.

---

## 1. Authoritative Source Inventory (Inspected Repository Entities)

| Source Code (`sourceType`) | Underlying Entity (`sourceEntity`) | Records / Fields Verified | Verification / Trust Tier |
| :--- | :--- | :--- | :--- |
| `CONFIRMED_DOCUMENT` | `document_confirmations` + `trade_documents` (`workflow_status = 'CONFIRMED'`) | Immutable confirmation snapshot (`extraction_snapshot_json`: `fields[]`, `lineItems[]`, `classificationConfirmed`), linked `versionId`, `confirmedAt` | **CONFIRMED** (human-reviewed & locked in Phase 6D; never silently overwritten) |
| `CONFIRMED_TRANSACTION` | `trade_orders`, `db_json_request` (`db.json` read-only via `getJsonState().requests`), `trade_document_groups` (`status = 'ACTIVE'`), `company_trade_profiles` (`verification_status` / onboarding profiles), `shipments`, `banks` | `order_ref`, `direction`, `counterparty_name`, `counterparty_country`, `incoterm`, `currency`, `total_minor` / `amountMinor`, `invoiceNumber`, `invoiceDate`, `purposeCode`, `expectedPaymentDate`, `bankId` -> `displayName`, company `legal_name`, `iec_number`, `tax_id_value`, `country_iso2`, `origin_port`, `destination_port`, `transport_mode` | **CONFIRMED** when backed by verified company/order/request/profile records (or tagged `UNVERIFIED_DEMO` / `CONFIRMED_ORDER` transparently per entity) |
| `UNCONFIRMED_EXTRACTION` | `document_extractions` + `document_extracted_fields` + `document_extracted_line_items` (where parent doc `workflow_status != 'CONFIRMED'`), `products` (`classification_status IN ('DRAFT', 'UNVERIFIED_SUGGESTION')`) | `effectiveValue` (`userCorrectedValue ?? extractedValue`), `rawValue`, `sourcePage`, `bbox`, `extractionMethod`, `reviewStatus`, `suggested_hs_code` | **UNCONFIRMED** (explicitly surfaced as unconfirmed / pending review; NEVER disguised as `CONFIRMED`) |
| `SYSTEM_CALCULATED` | Deterministic server math using `BigInt` integer-scaled arithmetic (`iso4217.js`, `DocumentPrefillEngine`) & transaction group metadata | Goods `subtotal`, `total_invoice_amount` / `total_amount` derived strictly from line items (`qty × unitPrice`), `package_count`, `gross_weight`, `net_weight` summed from items, `attached_documents_summary`, `missing_documents_summary`, `validation_warnings_summary`, today's ISO `YYYY-MM-DD` dates, deterministic reference IDs (`summary_reference`, `letter_reference`, `checklist_reference`) | **SYSTEM_CALCULATED** (includes explicit formula & constituent line/source references) |
| `USER_ENTERED` | Explicit conflict resolution selection (`POST /drafts/:id/resolve-conflict`) or user-provided draft field input | User-chosen resolution value + audit reason | **USER_ENTERED** (or **RESOLVED_CONFLICT** preserving full rejected candidates history) |

---

## 2. Transaction Resolution Model (Company & Role Scoped)

Customers select an eligible transaction from their **own company** (`resolveAllowedCompanyIds(user)`):

1. **Trade Document Groups (`GROUP:<groupId>`, entity `trade_document_groups`):** Connects a transaction workflow (`workflow_code`, `trade_direction`), optional `linked_order_id`, `linked_request_id`, `linked_shipment_id`, member Vault documents (`document_confirmations` + `document_extractions`), and latest `document_validation_runs`.
2. **Trade Orders (`ORDER:<orderId>`, entity `trade_orders`):** Connects `order_ref`, `direction`, `counterparty_name`, `counterparty_country`, `incoterm`, `currency`, `total_minor`, `calculation_id`, linked `shipments`, and matching `trade_document_groups` / Vault docs.
3. **Demo Banking Requests (`REQUEST:<requestId>`, entity `db_json_request` read-only from `db.json`):** Connects `id` (`PO-REQ-...`), `direction` (`export`/`import`), `bankId` (`banks[].displayName`), `counterpartyName`, `country`, `currency`, `amountMinor`, `invoiceNumber`, `invoiceDate`, `expectedPaymentDate`, `purposeCode`, and any Vault documents with `linked_request_id = request.id`.

**Cross-Company & Direction Safeguards:**
- Every lookup checks ownership against `resolveAllowedCompanyIds(user)` BEFORE loading child profiles, products, or documents (`403` on cross-company ID tampering).
- Buyer vs. Seller role mapping adapts strictly to `tradeDirection`:
  - **`EXPORT`**: Company (`company_trade_profiles` + `exporter_profiles`) = Seller / Exporter / Shipper (`seller_name`, `exporter_name`, `exporter_iec`, `seller_tax_id`, `origin_country`); Transaction Counterparty = Buyer / Importer / Consignee (`buyer_name`, `importer_name`, `destination_country`).
  - **`IMPORT`**: Company (`company_trade_profiles` + `importer_profiles`) = Buyer / Importer / Consignee (`buyer_name`, `importer_name`, `importer_iec`, `destination_country`); Transaction Counterparty / Product `supplier_name` = Seller / Supplier (`seller_name`, `supplier_name`, `origin_country`).

---

## 3. Source Priority, Conflict Detection & Conflict Resolution Rules

### Priority & Disagreement Evaluation
Instead of silently picking the newest or first field, `DocumentPrefillService` collects **every candidate observation** across all linked sources:
1. Confirmed Document snapshots (`document_confirmations` for each confirmed doc in transaction scope, preserving doc ID, version number, confirmed timestamp, and snapshot field).
2. Confirmed / Structured Transaction & Profile records (`trade_orders`, `db_json_request`, `company_trade_profiles`, `importer_profiles`, `exporter_profiles`, `shipments`, `banks`).
3. Unconfirmed Vault extractions (`document_extractions` + `products` with `UNVERIFIED_SUGGESTION`).
4. System-calculated aggregates (`line_items_table` math, Vault group completeness, validation run summary).

### Conflict Detection Triggers
A field enters `status = 'CONFLICTING'` whenever:
- **Case A (Multiple Confirmed/Transaction Sources Disagree):** E.g., `PO-REQ-1001` (`invoiceNumber = "INV-1001"`) disagrees with a Confirmed Commercial Invoice snapshot (`invoice_number = "INV-1001-REV"`), OR two confirmed/extracted documents on the same transaction hold materially different normalized values for `currency`, `incoterm`, `total_invoice_amount`, `buyer_name`, `hs_code`, `port_of_loading`, or `port_of_discharge`.
- **Case B (Confirmed Source vs. Active Unconfirmed Extraction Disagreement):** An active unconfirmed document extraction (`REVIEW_REQUIRED` / `EXTRACTION_COMPLETED`) contradicts a confirmed transaction or confirmed document value (material mismatch after normalization via `CrossDocNormalizationService` / ISO 4217 minor-unit comparison).

### Conflict Resolution Rules
1. Never silently overwrite one candidate with another.
2. When conflicting candidates exist, set `field.status = 'CONFLICTING'`, populate `value = null` (or flag explicitly unresolved until user selects), store `candidates: [...]` (each with `candidateId`, `value`, `sourceType`, `sourceEntity`, `sourceId`, `sourceVersion`, `sourceLabel`, `verificationStatus`, `explanation`), and count the field under **`conflictingCount`**.
3. An authorized Customer owner resolves a conflict via `POST /api/trade/prepared-documents/:draftId/resolve-conflict` by choosing a specific `candidateId` OR entering an explicit `manualValue` + mandatory `reason`, recording an immutable audit entry in `prepared_document_audit` and updating the draft's `conflicts_json` (`status: 'RESOLVED'`, `selectedCandidateId`, `resolvedBy`, `resolvedAt`, `reason`) without mutating any underlying Vault document or trade order.

---

## 4. Field-by-Field Mapping Across All 8 Phase 6E-A Templates

### Shared Provenance Output Structure
Every populated or inspected field yields:
```json
{
  "fieldKey": "buyer_name",
  "label": "Buyer / Importer Name",
  "group": "PARTIES",
  "required": true,
  "value": "Northstar Cloud Inc.",
  "status": "CONFIRMED | UNCONFIRMED | CONFLICTING | MISSING | MANUALLY_ENTERED | SYSTEM_CALCULATED",
  "sourceType": "CONFIRMED_TRANSACTION | CONFIRMED_DOCUMENT | UNCONFIRMED_EXTRACTION | USER_ENTERED | SYSTEM_CALCULATED | NONE",
  "sourceEntity": "db_json_request | document_confirmations | company_trade_profiles | ...",
  "sourceId": "PO-REQ-1001",
  "sourceVersion": 1,
  "sourceField": "counterpartyName",
  "sourceValue": "Northstar Cloud Inc.",
  "verificationStatus": "CONFIRMED | UNCONFIRMED | CONFLICTING | MISSING | USER_ENTERED | CALCULATED",
  "prefillMethod": "DIRECT_MAPPING | ROLE_AWARE_MAPPING | LINE_ITEM_AGGREGATION | DATE_TODAY | CONFLICT_RESOLUTION | NONE",
  "warnings": [],
  "candidates": []
}
```

### Complete Supported Field Mapping Matrix (All 8 Seeded Templates)

| Template(s) | Field Key | Authoritative Source Entity & Field(s) | Transformation / Rule | Missing-Data Behavior |
| :--- | :--- | :--- | :--- | :--- |
| `TPL-CI`, `TPL-PI` | `invoice_number` | 1) `document_confirmations` (`Commercial/Proforma Invoice` `fields[invoice_number]`)<br>2) `db_json_request.invoiceNumber`<br>3) `document_extractions` (`invoice_number`) | Trimmed string comparison (`normalizeRef`). Conflict if confirmed/request values differ. | `status: 'MISSING'`, `value: null` (never invent fake invoice no.) |
| `TPL-CI`, `TPL-PI` | `invoice_date` | 1) Confirmed doc `invoice_date`<br>2) `db_json_request.invoiceDate`<br>3) Unconfirmed extraction `invoice_date` | Normalized to `YYYY-MM-DD` where parseable; original preserved in `sourceValue`. | `MISSING` (no fabricated issue date) |
| `TPL-CI`, `TPL-PI`, `TPL-PO` | `valid_until` / `expected_delivery_date` | 1) Confirmed doc (`valid_until` / `expected_delivery_date`)<br>2) `trade_orders.expected_ship_date` / `db_json_request.expectedPaymentDate` | Format `YYYY-MM-DD`. | Optional -> `MISSING` cleanly |
| `TPL-CI`, `TPL-PI` | `seller_name` | **EXPORT:** `company_trade_profiles.legal_name`<br>**IMPORT:** Confirmed doc `seller_name`, `trade_orders.counterparty_name`, `db_json_request.counterpartyName`, `products[0].supplier_name` | Role-aware mapping by `tradeDirection`. | `MISSING` if counterparty unknown on Import |
| `TPL-CI`, `TPL-PI`, `TPL-PO` | `seller_address` | **EXPORT:** Confirmed doc `seller_address` + `exporter_profiles.country_of_registration` (if address absent, only confirmed/extracted address used — country alone is not street address!)<br>**IMPORT:** Confirmed/extracted doc `seller_address` | Keep raw multiline address; never fabricate street lines. | `MISSING` unless document/profile supplies address |
| `TPL-CI` | `seller_tax_id` | **EXPORT:** `company_trade_profiles.iec_number` & `tax_id_value` (IEC + GSTIN) | Formatted `"IEC <iec> / <tax_id_type> <tax_id>"`. | `MISSING` if both empty |
| `TPL-CI`, `TPL-PI`, `TPL-EOS` | `buyer_name` | **EXPORT:** Confirmed doc `buyer_name`, `trade_orders.counterparty_name`, `db_json_request.counterpartyName`<br>**IMPORT:** `company_trade_profiles.legal_name` | Role-aware mapping by `tradeDirection`. | `MISSING` if no counterparty recorded |
| `TPL-CI`, `TPL-PI`, `TPL-PO` | `buyer_address` | **EXPORT:** Confirmed/extracted doc `buyer_address`<br>**IMPORT:** Confirmed doc `buyer_address` | Preserve multiline address without fabrication. | `MISSING` unless present in doc/counterparty |
| `TPL-CI`, `TPL-PI`, `TPL-IOS` | `origin_country` | Confirmed/extracted doc `origin_country`; fallback `EXPORT -> company_trade_profiles.country_iso2`; `IMPORT -> products[0].origin_iso2 / counterparty_country / db_json_request.country` | Normalize to ISO-2 uppercase via country lookup. | `MISSING` if indeterminate |
| `TPL-CI`, `TPL-PI`, `TPL-EOS` | `destination_country` | Confirmed/extracted doc `destination_country`; fallback `EXPORT -> counterparty_country / db_json_request.country`; `IMPORT -> company_trade_profiles.country_iso2` | Normalize to ISO-2 uppercase. | `MISSING` if absent |
| All Pricing/Summary (`TPL-CI`, `TPL-PI`, `TPL-PO`, `TPL-EOS`, `TPL-IOS`, `TPL-BCL`) | `currency` | 1) Confirmed doc `currency`<br>2) `trade_orders.currency` / `db_json_request.currency` / `products[0].currency`<br>3) Unconfirmed extraction `currency` (checked for ambiguity warnings) | Validate ISO-4217 3-letter code. Reject/flag `$`-only ambiguous strings as `UNCONFIRMED` / `CONFLICTING`. | `MISSING` |
| `TPL-CI`, `TPL-PI`, `TPL-PO`, `TPL-EOS`, `TPL-IOS` | `incoterm` | Confirmed/extracted doc `incoterm`; fallback `trade_orders.incoterm` | Validated against 11 ICC Incoterms (`EXW..DDP`). | `MISSING` (never default silently) |
| `TPL-CI`, `TPL-PI`, `TPL-PO` | `payment_terms` | Confirmed/extracted doc `payment_terms` | Direct string mapping. | `MISSING` |
| `TPL-CI` | `subtotal` | 1) Line-items `SYSTEM_CALCULATED` exact `BigInt` sum (`sum(qty × unitPrice)` scaled 1e4)<br>2) Confirmed/extracted `subtotal` | Checked for parity against line items; conflicts flagged if doc subtotal != line sum. | `MISSING` if no line items and no doc subtotal |
| `TPL-CI` | `discount`, `freight`, `insurance`, `other_charges`, `tax_amount` | Confirmed/extracted document fields (`discount`, `freight`, `insurance`, `tax_amount`) & matching `trade_calculations` freight/insurance snapshot if linked | Formatted per target ISO-4217 minor digits via `formatScaled1e4ForCurrency`. | `MISSING` cleanly (`other_charges` / `discount` never defaulted silently to `"0"` unless present in source) |
| `TPL-CI`, `TPL-PI`, `TPL-PO`, `TPL-EOS`, `TPL-IOS`, `TPL-BCL` | `total_invoice_amount`, `total_amount` | 1) Confirmed doc `total_invoice_amount` / `total_amount`<br>2) `trade_orders.total_minor` / `db_json_request.amountMinor`<br>3) Line-item `SYSTEM_CALCULATED` net total (`subtotal - discount + freight + insurance + tax`) | Integer-scaled BigInt comparison; flags conflict if Order/Request total differs from Confirmed Invoice total. | `MISSING` |
| `TPL-CI`, `TPL-PL` | `port_of_loading`, `port_of_discharge` | Confirmed/extracted doc (`port_of_loading` / `port_of_discharge`) + `shipments` (`origin_port` / `destination_port`) | Direct string mapping; conflicts surfaced if BL vs CI ports disagree. | `MISSING` |
| `TPL-PL` | `packing_list_number` | Confirmed/extracted `Packing List` (`packing_list_number`) | Trimmed string. | `MISSING` |
| `TPL-PL` | `related_invoice_number` | Confirmed `Commercial Invoice` `invoice_number` or Packing List `related_invoice_number` or `db_json_request.invoiceNumber` | Cross-verified string match. | `MISSING` |
| `TPL-PL` | `issue_date`, `summary_date`, `letter_date`, `checklist_date`, `po_date` | Confirmed/extracted doc date (`issue_date` / `po_date`); for summary/letter/checklist generated dates -> `SYSTEM_CALCULATED` UTC `YYYY-MM-DD` (`DATE_TODAY`) | Summary/Letter/Checklist always record current prep date cleanly as `SYSTEM_CALCULATED`. | Doc dates: `MISSING` if absent; System prep dates: `DATE_TODAY` |
| `TPL-PL`, `TPL-EOS`, `TPL-BCL`, `TPL-DSC` | `exporter_name`, `importer_name`, `company_name`, `applicant_name` | `company_trade_profiles.legal_name` (when acting role matches) OR `counterpartyName` (for opposing party) | Role-aware mapping; Company IEC mapped to `exporter_iec` / `importer_iec` / `applicant_iec`. | `MISSING` if counterparty/IEC absent |
| `TPL-PL` | `package_count`, `gross_weight`, `net_weight`, `marks_and_numbers` | Confirmed/extracted `Packing List` / `Bill of Lading` fields; `package_count` / weights may aggregate from line items (`SYSTEM_CALCULATED`) if item weights/packages exist | Weight units preserved (`KG`, `MT`, `LB`). | `MISSING` |
| `TPL-PO` | `po_number` | Confirmed/extracted `Purchase Order` `po_number` or `trade_orders.order_ref` (when `order_type = 'PURCHASE_ORDER'`) | Trimmed string. | `MISSING` |
| `TPL-EOS`, `TPL-IOS` | `summary_reference`, `linked_invoice_number`, `linked_po_number`, `validation_status_note` | `summary_reference` (`SYSTEM_CALCULATED` from `order_ref`/`group_id`/`request.id`); `linked_invoice_number` / `linked_po_number` from Vault docs; `validation_status_note` from latest `document_validation_runs` | Concatenated status + open discrepancy counts from actual validation run. | `MISSING` if no validation run or linked ref |
| `TPL-BCL` | `letter_reference`, `bank_name`, `request_category`, `purpose_statement`, `enclosed_documents_summary` | `letter_reference` (`SYSTEM_CALCULATED` ref); `bank_name` from `db.json` `banks[request.bankId].displayName` (**explicitly DEMO**); `request_category` from `request.requestType`; `purpose_statement` from `request.description` / `purposeCode`; `enclosed_documents_summary` (`SYSTEM_CALCULATED` list of Vault doc titles + versions) | Strictly tags demo bank names cleanly; empty `purposeStatement` stays `MISSING` for user review. | `MISSING` |
| `TPL-DSC` | `checklist_reference`, `trade_direction`, `workflow_code`, `attached_documents_summary`, `missing_documents_summary`, `validation_warnings_summary`, `preparer_declaration` | `trade_document_groups` (`workflow_code`, `trade_direction`, members, missing expected docs computed via `DocumentWorkflowService`) + latest `document_validation_runs` warnings | Deterministic enumeration of exact document versions (`v1`, `v2`). `preparer_declaration` left `MISSING` for human sign-off. | `MISSING` |

### Product & Line-Item Rows (`lineItems[]`)
For templates supporting line items (`TPL-CI`, `TPL-PI`, `TPL-PL`, `TPL-PO`, `TPL-EOS`, `TPL-IOS`), `DocumentPrefillService` also constructs normalized line-item drafts with item-level provenance:
- **Priority 1 (`CONFIRMED_DOCUMENT`):** Confirmed Invoice/PO line items from `document_confirmations.extractionSnapshot.lineItems`.
- **Priority 2 (`UNCONFIRMED_EXTRACTION`):** Latest unconfirmed Invoice/PO/PL extraction `lineItems` (marked `verificationStatus: 'UNCONFIRMED'`).
- **Priority 3 (`CONFIRMED_TRANSACTION` / `UNCONFIRMED_PRODUCT`):** Registered `products` matching the company & direction (`sku`, `description`/`name`, `confirmed_hs_code` -> `CONFIRMED` or `suggested_hs_code` -> `UNCONFIRMED`, `origin_iso2`, `currency`, `unit_value_minor`). **Quantity** stays `null` / requires user entry if absent (never fabricated!).

---

## 5. Snapshot Immutability & Persistence Boundary (`Migration v14`)

- **Draft Snapshots (`prepared_documents` & `prepared_document_versions` & `prepared_document_audit`):**
  - Saving a prepared draft writes an immutable snapshot of:
    - `template_id` + `template_version_id` + `template_version_number`
    - `transaction_ref`, `transaction_type`, `trade_direction`, `group_id`
    - `source_snapshot_json`: exact source document IDs, version IDs, and order/request snapshots read at prefill time
    - `fields_json`: complete per-field provenance array + values
    - `line_items_json`: populated line items with provenance
    - `conflicts_json`: detected & resolved conflict states
    - `completion_summary_json`: exact counts (`totalFields`, `requiredFields`, `optionalFields`, `confirmedCount`, `unconfirmedCount`, `conflictingCount`, `missingCount`, `manualCount`, `calculatedCount`)
  - **Isolation Guarantee:** Updating, re-extracting, or adding a new version of a Vault document later **NEVER mutates an existing saved draft snapshot** (`prepared_documents`). Source freshness/drift can be inspected, while historical drafts remain intact for auditability.
