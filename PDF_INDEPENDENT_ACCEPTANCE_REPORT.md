# PAYORBIT — PHASE 6B INDEPENDENT PDF EXTRACTION ACCEPTANCE AUDIT REPORT

**Audit Date:** 2026-12-16  
**Audited System:** PayOrbit GTOS Phase 6B PDF Intelligence Engine (`pdfjs-dist@6.5.438`, `PdfTextExtractionService`, `PdfReadingOrderService`, `PdfLayoutService`, `PdfTableExtractionService`, `PdfDocumentQualityService`, `DocumentExtractionService`, `DocumentFieldValidationService`, SQLite Schema `v10`, `PdfAnnotatedViewer.jsx`, `TradeDocumentIntelligenceView.jsx`)  
**Scope:** Independent Acceptance Audit ONLY — Phase 6D & 6E not started; no extraction code or acceptance thresholds modified to inflate results.  
**Machine-Readable Results:** [`PDF_INDEPENDENT_BENCHMARK_RESULTS.json`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/PDF_INDEPENDENT_BENCHMARK_RESULTS.json)

---

## 1. Executive Verdict & Final Acceptance Recommendation

### Verdict: **CONDITIONAL HOLD / REMEDIATION REQUIRED BEFORE PRODUCTION SIGN-OFF**

The upgrade from custom stream parsing to Mozilla PDF.js (`pdfjs-dist@6.5.438`) provides **strong foundational accuracy** on digital single- and multi-page text geometry, classification (`20/20 = 100%`), page references (`84/84 = 100%`), bounding-box alignment (`84/84 = 100%`), scanned/corrupted safety (`2/2 = 100%`), line-item quantities (`49/49 = 100%`), and database backward compatibility.

However, the independent 22-fixture stress test and UI audit uncovered **real critical/high-severity defects** on realistic trade edge cases that block unconditional production acceptance without remediation:
- **Critical financial truncation on `/Rotate 270` (`F12`):** `4,850.00 GBP` extracted as `'4,8'` (`4.8`)!
- **Critical ambiguous currency assumption (`F09`):** `$1,200.00` inside an `SGD`-header invoice silently labeled `USD`, missing `CAD` entirely, and falsely marked `Quality: GOOD`.
- **High minor-unit precision bugs (`F16`, `F17`):** `JPY` padded with `.00`, while 3-decimal `KWD` (`1,234.500` / `1,285.750`) truncated trailing zero to `1234.50` / `1285.75`.
- **Zero SKU extraction (`0/33 = 0%`) & description contamination (`F01`, `F15`):** `lineItemRows` exact-match dropped to **`18.37%` (`9/49`)** because SKU columns are neither recognized nor stored in Schema `v10`, bleeding SKU/Sr text into `description`.
- **Stacked label-grid pairing collision (`F18`):** Adjacent horizontal label cells matched each other (`"INVOICE NUMBER"` → `"INVOICE"`, `"SELLER NAME"` → `"BUYER NAME"`) before vertical box lookup.

Do **not** claim production-grade real-world extraction accuracy based solely on Phase 6B synthetic remediation results; realistic layout diversity requires targeted remediation first.

---

## 2. Independent Dataset & Expected-Output Methodology

- **Dataset ([`PDF_INDEPENDENT_TEST_FIXTURES.md`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/PDF_INDEPENDENT_TEST_FIXTURES.md)):** `22` independent synthetic PDF documents covering Commercial Invoices (`14`), Packing Lists (`1`), Purchase Orders (`2`), Bills of Lading (`1`), Certificates of Origin (`2`), plus Scanned (`1`) and Corrupted (`1`) fixtures.
- **Note on Realism Boundary:** Because no external confidential production bank PDFs or paid OCR engines are permitted in this environment, fixtures are standalone synthetic PDF 1.4 binaries built with varied coordinates, `/Rotate 90`/`270`, `/FlateDecode`, `/Times-Roman`, `/Courier-Bold`, `/WinAnsiEncoding`, `/DeviceGray` raster images, right-aligned tables, 30-row tables, multi-page repeated headers, EU comma decimals, Indian `12,50,000` numbers, `JPY`/`KWD`/`SGD`/`CAD`/`INR`/`EUR`/`GBP`/`USD`, and deliberate math errors.
- **Methodology:** Ground-truth JSON expectations (`tests/pdf_acceptance/expected/F01..F22.json`) were authored strictly from generator inputs. Evaluation executed end-to-end via authenticated `POST /api/trade/documents` + `POST /process?wait=true` + SQLite retrieval + independent PDF.js text-geometry bbox checks (`verifyBboxPointsToText`).

---

## 3. Quantitative Per-Metric Accuracy (`PDF_INDEPENDENT_BENCHMARK_RESULTS.json`)

| Metric | Numerator | Denominator | Percentage | Audit Notes |
| :--- | :---: | :---: | :---: | :--- |
| **Document Classification** | **20** | **20** | **100.00%** | Accurate across Invoices, POs, Packing Lists, B/Ls, Certificates of Origin (`F10`/`F11` excluded as scanned/corrupted). |
| **Scalar Field Exact Match** | **83** | **87** | **95.40%** | 4 misses: `F12.total_invoice_amount` (`4,8`) + 3 fields in `F18` stacked boxes. |
| **Financial Field Exact Match** | **28** | **29** | **96.55%** | 1 critical failure: `F12.total_invoice_amount` (`4,8` vs `4850`). |
| **Line-Item Row Exact Match (Full Row)** | **9** | **49** | **18.37%** | Driven by `F01` (30 rows) + `F15` (3 rows) missing SKU schema + `F09`/`F16`/`F17` currency/decimal defects (`12/22` fixtures passed 100%). |
| **Line SKU / Product Ref** | **0** | **33** | **0.00%** | No `sku` column in `PdfTableExtractionService` or `document_extracted_line_items`. |
| **Line Quantity** | **49** | **49** | **100.00%** | Exact across 30-item table, multi-page table, right-aligned table, and mixed units. |
| **Line Unit** | **49** | **49** | **100.00%** | Exact (`PCS`, `BOX`, `NOS`, `KGS`, `BAG`, `KG`). |
| **Line Unit Price** | **46** | **47** | **97.87%** | 1 formatting drift on `F16` zero-decimal `JPY` (`1450.00` vs `1450`). |
| **Line Currency** | **45** | **47** | **95.74%** | 2 failures on `F09` (`$` assumed `'USD'` under `SGD`; `'CAD'` dropped). |
| **Line Total** | **44** | **47** | **93.62%** | 3 formatting/precision drifts: `F16` (`1450000.00` vs `1450000`) & `F17` `KWD` (`1234.50` / `51.25` truncated 3rd decimal). |
| **Subtotal & Grand Total** | **12** | **14** | **85.71%** | `F16` `JPY` subtotal `.00` padding; `F17` `KWD` subtotal `1285.75` vs `1285.750`. |
| **Page Reference Provenance** | **84** | **84** | **100.00%** | Exact page numbers across Pages 1, 2, and 3. |
| **Bounding-Box Alignment** | **84** | **84** | **100.00%** | Every extracted `bbox` verified geometrically against PDF.js item coordinates on target page. |
| **Source Traceability Completeness** | **84** | **84** | **100.00%** | `rawValue`, `normalizedValue`, `sourcePage`, `extractionMethod`, `confidenceScore`, `reviewStatus`, `bbox` all populated. |
| **Scanned & Corrupted PDF Policy** | **2** | **2** | **100.00%** | `F10` -> `OCR_REQUIRED` + `SCANNED_DOCUMENT` + null fields; `F11` -> `FAILED` + `CORRUPTED_DOCUMENT`. |

---

## 4. Multi-Page Table & Financial Validation Results

### Multi-Page Table Validation (`F01`, `F02`, `F03`, `F04`, `F14`, `F15`)
- **Passed:** `F01` extracted all `30` product rows cleanly across Pages 1–2 without row drops or duplication; `F02` stitched Page 1 (rows 1–2) + Page 2 (row 3) cleanly while stripping Page 2's repeated header row; `F04` kept all multi-line wrapped descriptions (`3` lines and `2` lines) merged into single products without creating split phantom rows; `F07` stripped repeated top/bottom headers & footers across `3` pages cleanly; `F13` left missing optional fields strictly `null`.
- **Failed:**
  1. `F03` (`Packing List`): Bottom summary line `Package Count: 6   Gross Weight: 588 kg   Net Weight: 542 kg` matched 3 table columns and was appended as an unwanted **3rd product row**.
  2. `F01` & `F15`: Missing `sku` column caused `SKU` tokens (`SKU-IND-001`, `SKU-VLV-01`) to bleed into `description`.

### Financial & Currency Validation (`USD`, `EUR`, `GBP`, `INR`, `JPY`, `KWD`, `SGD`, `CAD`)
- **Passed:** `F08` Indian lakhs (`12,50,000.00`), European comma decimals (`1.250,75` -> `1250.75`), and accounting negative `(1500.00)` -> `-1500` normalized accurately; `F14` flagged row arithmetic mismatch (`500 × 12 != 6500`) as `MISMATCH`.
- **Failed:** `F12` (`/Rotate 270` amount truncation `'4,8'`), `F09` (currency symbol ambiguity & `CAD` omission), `F16`/`F17` (hardcoded 2-decimal output formatting breaking `JPY` 0-decimal and `KWD` 3-decimal representations), `F05` (discount `-500.00` + export tax `1,710.00` not included in subtotal-vs-grand-total formula, triggering false `REQUIRES_MANUAL_REVIEW`).

---

## 5. Database Upgrade, Reprocessing & Regression Safety

All **Section 7** database and regression safety checks **PASSED**:
1. **Complete Regression Suite (`npm test`):** **`38` passed, `0` failed, `0` skipped** (Phases 1–5 Banking/Treasury, GTOS Phases 1–6C, Migration `v10`, and Phase 6B 15-fixture benchmark).
2. **Populated Phase 6B `v9` → `v10` Upgrade (`dbChecks.v9UpgradePreservedHistory: true`):** Upgrading a live `v9` database containing historical extractions and `USER_CORRECTED` fields preserved all prior values (`extractedValue: 'OLD-V9'`, `userCorrectedValue: 'CORRECTED-V9'`).
3. **Reprocessing Duplication Guard (`dbChecks.reprocessingNoDuplicateLineItems: true`):** Re-running `POST /extraction/retry` on `F02` produced a new immutable extraction history record (`3` rows -> `3` rows) without duplicating rows inside the active extraction.
4. **Preservation & RBAC:** `server/data/db.json` remains intact at **`schemaVersion: 5`**; Bank Officer (`#nav-offDocIntel`) and Compliance Auditor (`#nav-audDocIntel`) remain strictly read-only across both backend APIs and live browser views.

---

## 6. Live 4-Role Desktop & Mobile UI Acceptance Audit

Verified live on `http://localhost:5173/` (`0` console errors, `0` HTTP errors `>= 400`) across Customer Exporter, Bank Officer, Platform Admin, and Compliance Auditor using `F02` (multi-page), `F10` (scanned `OCR_REQUIRED`), and `F14` (mismatch + manual correction):

- **Verified Working UI Capabilities:**
  - Multi-page PDF.js `<canvas>` rendering (`Page 1 / 2` selector, `Next`/`Prev` navigation).
  - Auto-jumping from Page 1 to Page 2 on `Locate p.2` (`Total Invoice Amount`) with aligned `[data-testid="pdf-region-highlight"]` over `Total Invoice Amount: 7,000.00 EUR` (see screenshot evidence [`final_step_57.png`](file:///C:/Users/solan/.gemini/antigravity/brain/aa1f80ad-fe28-4982-ae88-ff5130cc9173/browser_evidence/e86d05dc-d450-48a9-a2ad-ca054f5de044/final_step_57.png)).
  - Zoom scaling (`75%`, `100%`, `125%`, `150%`) keeps highlight overlays aligned proportionally (`140px` → `186.7px` → `233.4px`).
  - Honest `OCR_REQUIRED` UX on `F10` (null extracted fields + manual `Enter Value` preserving `(Original extracted: none)`).
  - Read-only enforcement verified visually for Bank Officer and Compliance Auditor; admin visibility confirmed.
- **UI Defects Observed:**
  1. At `1440x900` split grid and `375x812` mobile, the fixed `704px` PDF.js canvas overflows/clips horizontally inside its pane (`final_step_57.png` shows clipped `...escription` on Page 2 left edge and requires horizontal scrolling in the right-hand line-item table hiding `Check` & `Locate` columns).
  2. Success toast banner (`"Layout-aware processing completed..."`) persists across switching documents (`F02` → `F10` / `F14`) and displays simultaneously beside the amber `OCR_REQUIRED` alert on `F10`.
  3. On Document Vault (`#nav-tradeDocVault`) at `1440x900`, table `ACTIONS` column clips at the right edge and 4 KPI summary cards appear unstyled/stacked.
  4. On Mobile (`375x812`), wrapped navbar controls consume `304.2px` vertical height (`37.5%` of screen height).

---

## 7. Severity-Ranked Defect Register

| ID | Severity | Component | Defect Summary & Evidence |
| :--- | :---: | :--- | :--- |
| **DEF-01** | **CRITICAL** | `PdfTextExtractionService` / `PdfReadingOrderService` (`/Rotate 270`) | **`F12` (`4,850.00 GBP` → `'4,8'`):** Rotated 270° page text transformation/width handling split `4,850.00` mid-number, corrupting extracted invoice value from `4850` to `4.8`. |
| **DEF-02** | **CRITICAL** | `PdfTableExtractionService` (`splitMoneyCurrency`) | **`F09` (`$1,200.00` + `CAD`):** Bare `$` inside an `SGD` invoice unconditionally normalized to `USD`; `CAD` was omitted from regex whitelist (`10` currencies), hiding multi-currency conflict and leaving `Quality: GOOD`. |
| **DEF-03** | **HIGH** | `PdfTableExtractionService` + Migration `v10` schema | **`F01`, `F15` (`0/33` SKU accuracy, `9/49` exact row match):** No `sku` column in table header mapping or `document_extracted_line_items`; SKU tokens bleed into `description` (`'1 SKU-IND-001 Industrial Valve...'`). |
| **DEF-04** | **HIGH** | `PdfTableExtractionService` (minor units) | **`F16` (`JPY`), `F17` (`KWD`):** Hardcoded 2-decimal formatting forces `.00` on zero-decimal `JPY` and truncates 3-minor-unit `KWD` totals (`1285.750` → `1285.75`). |
| **DEF-05** | **HIGH** | `PdfLayoutService` (`findFieldMatch` ordering) | **`F18` (stacked label boxes):** Horizontal adjacent-cell pairing (`Pass 2`) pairs `"INVOICE NUMBER"` with `"INVOICE DATE"` and `"SELLER NAME"` with `"BUYER NAME"` across the top header row before vertical box matching (`Pass 3`). |
| **DEF-06** | **MEDIUM** | `PdfTableExtractionService` (`STOP_TABLE_ROW_RX`) | **`F03` (`Packing List`):** Footer summary line `Package Count: 6 · Gross Weight: 588 kg · Net Weight: 542 kg` extracted as phantom 3rd line item. |
| **DEF-07** | **MEDIUM** | `DocumentProcessingService` (invoice reconciliation) | **`F05` (`Discount` + `Tax`):** Subtotal reconciliation only sums `Subtotal + Freight + Insurance`, ignoring `Discount (-500.00)` and `Export IGST Tax (1,710.00)`, causing false `REQUIRES_MANUAL_REVIEW`. |
| **DEF-08** | **MEDIUM** | `PdfDocumentQualityService` vs `DocumentProcessingService` | **`F14`:** Table arithmetic mismatch stayed `PARTIAL` instead of escalating consistently to `REQUIRES_MANUAL_REVIEW` unless a secondary grand-total check ran first. |
| **DEF-09** | **MEDIUM** | `PdfAnnotatedViewer.jsx` & `TradeDocumentIntelligenceView.jsx` | Fixed `704px` canvas & wide table clip/scroll horizontally at `1440x900` split grid (`final_step_57.png`) and `375x812` mobile; `#nav-tradeDocVault` right-side `ACTIONS` column clipped at `1440x900`. |
| **DEF-10** | **LOW** | `TradeDocumentIntelligenceView.jsx` | Stale green success toast persists when switching documents and alongside `OCR_REQUIRED` alert; mobile header wraps to `304.2px` height; zoom button accessible names contain space (`"100 %"`). |

---

## 8. Final Recommendation & Remediation Path

**Status:** **HOLD PRODUCTION ACCEPTANCE** until **DEF-01 through DEF-07** (all Critical, High, and core Table/Financial Medium defects) and **DEF-09** (responsive PDF canvas container sizing) are remediated and re-benchmarked against the unchanged `22`-fixture independent suite (`tests/pdf_acceptance/`):

1. Fix rotated text bounding-box width transformation in `PdfTextExtractionService` (`DEF-01` — use transformed `tx` X/Y extent rather than unrotated `item.width` on `90°`/`270°` pages).
2. Remove silent `$ -> USD` inference (`DEF-02`) — preserve `$` ambiguity when invoice currency != `USD` and support full ISO currency list (`CAD`, `CHF`, `AUD`, etc.), surfacing explicit `REQUIRES_MANUAL_REVIEW` when mixed currencies conflict.
3. Add `sku` column support to `PdfTableExtractionService` and Migration `v11` (`document_extracted_line_items`), and tighten `Sr` vs `Description` X-gutter separation (`DEF-03`).
4. Apply currency-aware minor-unit precision (`0` for `JPY`, `3` for `KWD`/`BHD`/`OMR`, `2` for others) in `PdfTableExtractionService` (`DEF-04`).
5. Skip Pass 2 adjacent cell pairing when both horizontal cells look like standalone header labels (`DEF-05`), expand `STOP_TABLE_ROW_RX` for Packing List summary rows (`DEF-06`), and include `discount` and `tax` fields in invoice subtotal reconciliation (`DEF-07`).
6. Size PDF.js canvas responsively to container width at `100%` zoom (`fit-to-width` scale option) and clear alert banners on document change (`DEF-09`, `DEF-10`).

**Phase 6D and Phase 6E remain paused awaiting your authorization.**
