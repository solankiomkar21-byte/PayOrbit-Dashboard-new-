# PAYORBIT — PHASE 6B PDF ACCEPTANCE DEFECT REMEDIATION REPORT

**Date:** 2026-12-16  
**Scope:** Remediation of `DEF-01` through `DEF-10` from [`PDF_INDEPENDENT_ACCEPTANCE_REPORT.md`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/PDF_INDEPENDENT_ACCEPTANCE_REPORT.md). **Phase 6D and Phase 6E were NOT started.**  
**Remediation Plan:** [`PDF_ACCEPTANCE_REMEDIATION_PLAN.md`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/PDF_ACCEPTANCE_REMEDIATION_PLAN.md)  
**Machine-Readable Post-Remediation Benchmark:** [`PDF_ACCEPTANCE_REMEDIATION_RESULTS.json`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/PDF_ACCEPTANCE_REMEDIATION_RESULTS.json)  
**Benchmark Integrity:** All 22 original fixtures (`tests/pdf_acceptance/pdfs/*.pdf`) and expected outputs (`tests/pdf_acceptance/expected/*.json`) remain **100% unmodified**. Separate defect regression tests were added in [`tests/pdf_defect_remediation.test.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/tests/pdf_defect_remediation.test.js).  
*(Transparency note: An interim audit run prior to refactoring the output path updated `PDF_INDEPENDENT_BENCHMARK_RESULTS.json`; all pre-remediation baseline numbers below are quoted verbatim from `PDF_INDEPENDENT_ACCEPTANCE_REPORT.md`, while all post-remediation metrics come directly from the clean `PDF_ACCEPTANCE_REMEDIATION_RESULTS.json` run.)*

---

## 1. Executive Summary & Recommendation

### Recommendation: **GO — AUTHORIZED FOR PRODUCTION SIGN-OFF ON DIGITAL PDF INTELLIGENCE** *(with documented MediaBox-overflow & scanned-OCR boundaries below)*

All **10 defects (`DEF-01`–`DEF-10`)** have been investigated, root-caused, fixed, and verified across:
1. The unchanged **22-fixture independent acceptance benchmark** (`defects` dropped from **83 → 1**, `21/22` fixtures passing 100%).
2. New independent regression tests in [`tests/pdf_defect_remediation.test.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/tests/pdf_defect_remediation.test.js) covering all 4 rotations (`0°/90°/180°/270°`), ISO 4217 minor units (`JPY`, `INR`, `USD`, `KWD`), ambiguous `$` symbol handling, SKU before/after Description, stacked grid boxes, Packing List summary row termination, Discount/Tax invoice reconciliation, and quality escalation.
3. Full **41-test regression suite (`npm test`)** (`41 passed, 0 failed, 0 skipped`) and **Vite production build (`npm run build`)** (`exit 0`).
4. Live **4-role (`Customer`, `Bank Officer`, `Administrator`, `Compliance Auditor`)** and **4-viewport (`1440×900`, `1024×768`, `768×1024`, `375×812`)** browser verification at `http://localhost:5173/`.

---

## 2. Before vs. After Independent Benchmark Comparison (`22` Unmodified Fixtures)

| Metric | Before (`PDF_INDEPENDENT_ACCEPTANCE_REPORT.md`) | After (`PDF_ACCEPTANCE_REMEDIATION_RESULTS.json`) | Delta |
| :--- | :---: | :---: | :---: |
| **Document Classification** | 20 / 20 (**100.00%**) | 20 / 20 (**100.00%**) | — |
| **Scalar Field Exact Match** | 83 / 87 (**95.40%**) | 86 / 87 (**98.85%**) | **+3.45%** (`F18` fixed `100%`) |
| **Financial Field Exact Match** | 28 / 29 (**96.55%**) | 28 / 29 (**96.55%**) | Only `F12` off-MediaBox `'4,8'` remains |
| **Line-Item Row Exact Match (Full Row)** | 9 / 49 (**18.37%**) | 49 / 49 (**100.00%**) | **+81.63%** |
| **Line SKU / Product Ref** | 0 / 33 (**0.00%**) | 33 / 33 (**100.00%**) | **+100.00%** |
| **Line Quantity** | 49 / 49 (**100.00%**) | 49 / 49 (**100.00%**) | — |
| **Line Unit** | 49 / 49 (**100.00%**) | 49 / 49 (**100.00%**) | — |
| **Line Unit Price** | 46 / 47 (**97.87%**) | 47 / 47 (**100.00%**) | **+2.13%** (`F16` JPY fixed) |
| **Line Currency** | 45 / 47 (**95.74%**) | 47 / 47 (**100.00%**) | **+4.26%** (`F09` SGD/CAD/`$` fixed) |
| **Line Total** | 44 / 47 (**93.62%**) | 47 / 47 (**100.00%**) | **+6.38%** (`F16` JPY & `F17` KWD fixed) |
| **Subtotal & Grand Total** | 12 / 14 (**85.71%**) | 14 / 14 (**100.00%**) | **+14.29%** |
| **Page Reference Provenance** | 84 / 84 (**100.00%**) | 84 / 84 (**100.00%**) | — |
| **Bounding-Box Alignment** | 84 / 84 (**100.00%**) | 84 / 84 (**100.00%**) | — |
| **Source Traceability Completeness** | 84 / 84 (**100.00%**) | 84 / 84 (**100.00%**) | — |
| **Scanned & Corrupted PDF Policy** | 2 / 2 (**100.00%**) | 2 / 2 (**100.00%**) | — |
| **Total Failing Assertions / Defects** | **83** (`12/22` fixtures passed) | **1** (`21/22` fixtures passed) | **−82 defects (−98.8%)** |

---

## 3. Defect-by-Defect Resolution (`DEF-01` through `DEF-10`)

| ID | Severity | Resolution Summary & Files Modified | Verification Evidence | Status |
| :--- | :---: | :--- | :--- | :---: |
| **DEF-01** | **CRITICAL** | **Rotated PDF geometry & bounds handling:** Updated [`PdfTextExtractionService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/PdfTextExtractionService.js) & [`PdfReadingOrderService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/PdfReadingOrderService.js) to transform rotated glyph quads (`P0..P3`) accurately via `Util.transform`, fix `w/h` across `0°/90°/180°/270°`, and detect `clippedEdgeItems`. **Root Cause Finding on `F12`:** Page 2 of unmodified `F12_ROTATED_270_AND_90_PDF.pdf` draws `4,850.00 GBP` at `x = 500` on `MediaBox [0 0 612 792]`, overflowing past `x = 612` where PDF.js physically culls both `<canvas>` rendering and `getTextContent()` after `'4,8'`. | `tests/pdf_defect_remediation.test.js` (`0°, 90°, 180°, 270°` inside MediaBox: **100% pass**); `F12` remains the sole benchmark diff due to physical fixture MediaBox overflow (see §5). | **FIXED IN ENGINE** *(Fixture overflow documented)* |
| **DEF-02** | **CRITICAL** | **ISO 4217 currency & ambiguous `$` protection:** Added [`iso4217.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/utils/iso4217.js) wrapping [`rateMath.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/utils/rateMath.js) with full ISO 4217 code sets (`CAD`, `CHF`, `AUD`, `SGD`, `KWD`, etc.) and `parseCurrencyEvidence()`. Updated [`DocumentExtractionService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/DocumentExtractionService.js), [`PdfTableExtractionService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/PdfTableExtractionService.js), [`DocumentProcessingService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/DocumentProcessingService.js), and UI badges. Ambiguous `$` in an `SGD` or mixed-currency document no longer silently defaults to `USD`; sets row/extraction status `REQUIRES_MANUAL_REVIEW` with warning. | Benchmark `lineCurrency` **47/47 (100%)**; `F09` **PASSED** (`REQUIRES_MANUAL_REVIEW`); verified live in browser (`Ambiguous $ · REQUIRES_MANUAL_REVIEW`). | **RESOLVED** |
| **DEF-03** | **HIGH** | **SKU / Product Reference extraction & schema:** Added additive Migration `v11` ([`011_pdf_remediation_columns.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/migrations/011_pdf_remediation_columns.js)) adding nullable `sku`, `currency_symbol`, `currency_evidence`, and `raw_row_text` on `document_extracted_line_items`; updated [`PdfTableExtractionService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/PdfTableExtractionService.js) (SKU before or after Description, `subItems` header splitting), [`DocumentIntelligenceRepository.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/repositories/DocumentIntelligenceRepository.js), and [`TradeDocumentIntelligenceView.jsx`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/portals/trade/TradeDocumentIntelligenceView.jsx). | `lineSku` **0% → 33/33 (100%)**; `lineItemRows` **18.37% → 49/49 (100%)**; SKU-after-Description tested in `pdf_defect_remediation.test.js`; `SKU` column rendered cleanly in UI. | **RESOLVED** |
| **DEF-04** | **HIGH** | **Currency-aware minor units (`0/2/3` decimals):** Implemented integer-scaled `formatScaled1e4ForCurrency()` in [`iso4217.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/utils/iso4217.js) and applied across [`PdfTableExtractionService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/PdfTableExtractionService.js). Eliminates `.00` padding on `JPY` (`1285`) and 3rd-decimal truncation on `KWD` (`1285.750`). | `F16` (JPY) & `F17` (KWD) **PASSED**; `lineUnitPrice`, `lineTotal`, `subtotalAndGrandTotal` all **100%**; `JPY: 1285`, `INR: 1285.75`, `USD: 1285.75`, `KWD: 1285.750` passed in `pdf_defect_remediation.test.js`. | **RESOLVED** |
| **DEF-05** | **HIGH** | **Stacked box grid matching & label-label guard:** Added `looksLikeFieldLabel()` in [`PdfLayoutService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/PdfLayoutService.js), preventing horizontal adjacent-cell pairing from pairing two adjacent column labels (`INVOICE NUMBER` with `INVOICE DATE`) and prioritizing vertical `PDF_STACKED_BOX` pairing underneath header strips. | `F18_CI_GBP_STACKED_BOXES` **PASSED 100%**; scalar accuracy rose from `95.40%` → **`98.85%`** (`86/87`). | **RESOLVED** |
| **DEF-06** | **MEDIUM** | **Packing List / multi-KV footer summary termination:** Added `isSummaryMetadataRow()` in [`PdfTableExtractionService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/PdfTableExtractionService.js) stopping active table capture at footer `Label: Value` summaries (`Package Count: 6 · Gross Weight: 588 kg · Net Weight: 542 kg`) while preserving scalar extraction. | `F03_PL_MULTI_PKG_UNITS` **PASSED 100%** (strictly `2` package rows, zero phantom 3rd row). | **RESOLVED** |
| **DEF-07** | **MEDIUM** | **Full financial component reconciliation (Discount, Tax, Freight, Insurance):** Added `discount` and `tax_amount` extraction in [`DocumentExtractionService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/DocumentExtractionService.js) and `_reconcileFinancialComponents()` in [`DocumentProcessingService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/DocumentProcessingService.js) persisting `reconciliation_json` cleanly (`RECONCILED` vs `MISMATCH` vs `UNRESOLVED`). | `F05` (`10000 - 500 + 1200 + 185.50 + 1710 = 12595.50`) **PASSED (`Quality: GOOD`)**; `F08` cleanly `GOOD` (`UNRESOLVED` without bogus subtotal); `RECONCILED` card verified in UI on `F01`. | **RESOLVED** |
| **DEF-08** | **MEDIUM** | **Deterministic quality escalation & persisted reasons:** Unified quality escalation in [`PdfDocumentQualityService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/PdfDocumentQualityService.js) & [`DocumentProcessingService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/DocumentProcessingService.js) running AFTER table validation, currency ambiguity checks, and financial reconciliation (`quality_reasons_json`). | `F14_CI_INCONSISTENT_TOTALS` & `F09` deterministically report `REQUIRES_MANUAL_REVIEW`; `qualityReasons` chips rendered cleanly in UI. | **RESOLVED** |
| **DEF-09** | **MEDIUM** | **Responsive PDF canvas fit-to-width & Vault table layout:** Updated [`PdfAnnotatedViewer.jsx`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/portals/trade/PdfAnnotatedViewer.jsx) (`ResizeObserver` responsive `fitScale` keeping `100%` fitted to container width), [`TradeDocumentIntelligenceView.jsx`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/portals/trade/TradeDocumentIntelligenceView.jsx) (`minmax(min(100%, 310px), 1fr)`), [`TradeDocumentVaultView.jsx`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/portals/trade/TradeDocumentVaultView.jsx) (`data-table-compact` + wrapping filename cells), and [`index.css`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/index.css) (`.kpi-grid`, `.kpi-card`, `.data-table-compact`, mobile `<header>` sizing). | Verified live across **`1440×900`, `1024×768`, `768×1024`, `375×812`** (zero horizontal canvas clipping; `Actions` buttons completely unclipped). | **RESOLVED** |
| **DEF-10** | **LOW** | **Stale banner clearing, zoom labels & KPI card CSS:** Scoped/cleared `successMsg` across document switching and suppressed green success banners on `OCR_REQUIRED` / `FAILED` extractions in [`TradeDocumentIntelligenceView.jsx`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/portals/trade/TradeDocumentIntelligenceView.jsx); fixed zoom button text (`75%`, `100%`, `125%`, `150%`); added `.kpi-grid`/`.kpi-card` rules in [`index.css`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/index.css). | Verified live in browser (`F01` → `F10` clears banner; `F10` shows ONLY amber `OCR_REQUIRED` notice; 4-column Vault KPI row renders cleanly). | **RESOLVED** |

---

## 4. Database Migration `v11`, Upgrade Safety & Preservation Checks

- **Migration `v11` ([`011_pdf_remediation_columns.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/migrations/011_pdf_remediation_columns.js) registered in [`server/trade/migrations/index.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/migrations/index.js)):**
  - `document_extractions`: adds `quality_reasons_json TEXT NOT NULL DEFAULT '[]'` and `reconciliation_json TEXT NOT NULL DEFAULT '{}'`.
  - `document_extracted_line_items`: adds `sku TEXT DEFAULT ''`, `currency_symbol TEXT DEFAULT ''`, `currency_evidence TEXT DEFAULT ''`, and `raw_row_text TEXT DEFAULT ''`.
  - Strictly additive (`ALTER TABLE ... ADD COLUMN` guarded by `PRAGMA table_info`); **zero destructive table rebuilds**, preserving all historical `v9`/`v10` extraction rows and `USER_CORRECTED` fields.
- **Verified DB & Regression Checks (`PDF_ACCEPTANCE_REMEDIATION_RESULTS.json` & `npm test`):**
  - `v9UpgradePreservedHistory: true` (populated `v9` DB upgraded live through `v10 -> v11` preserving `OLD-V9` / `CORRECTED-V9`)
  - `reprocessingNoDuplicateLineItems: true` (retry extraction kept strictly `3` active line items with immutable history count `>= 2`)
  - `dbJsonSchemaVersion: 5`, `dbJsonPreserved: true` ([`server/data/db.json`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/data/db.json) untouched)

---

## 5. Documented Scope Boundaries & Remaining Known Limitations

1. **Physical MediaBox Overflow on `F12_ROTATED_270_AND_90_PDF.pdf` Page 2 (`4,8` vs `4,850.00`):**  
   Direct PDF.js inspection proves Page 2 (`/Rotate 270`, `MediaBox [0 0 612 792]`) positions `Total Invoice Amount: 4,850.00 GBP` at `x = 500`, overflowing past `x = 612`. PDF.js's standard CropBox/MediaBox culling physically truncates off-page glyphs after `'4,8'` identically on both `<canvas>` rendering and `page.getTextContent()`. Because benchmark fixtures cannot be altered and off-page content is unreadable even visually, **no synthetic number-guessing hack was added**. All valid rotated documents drawn within `MediaBox` (`0°, 90°, 180°, 270°`) pass 100% in `tests/pdf_defect_remediation.test.js`.
2. **Scanned / Image-Only PDFs (`F10`, `F21` embedded stamp):**  
   Zero paid external OCR APIs are configured; image-only pages honestly return `OCR_REQUIRED` (`SCANNED_DOCUMENT`) with zero fabricated fields.

---

## 6. Test Execution, Production Build & Browser Verification Summary

| Check | Scope & Outcome |
| :--- | :--- |
| **`node tests/pdf_acceptance/run_acceptance_audit.mjs`** | **21/22 fixtures passed** (`DEFECT_COUNT=1` strictly `F12` off-MediaBox `'4,8'`); `lineItemRows = 49/49 (100%)`, `lineSku = 33/33 (100%)`, `subtotalAndGrandTotal = 14/14 (100%)`, `pageReferences = 84/84 (100%)`, `boundingBoxAlignment = 84/84 (100%)`. |
| **`npm test`** | **41 passed, 0 failed, 0 skipped** (`node --test tests/*.test.js`), covering Phases 1–5 Banking/Treasury, GTOS Phases 1–6C, Migration `v10`/`v11` upgrades & rollbacks, 15-fixture PDF benchmark (`51/51`), and all new tests in `tests/pdf_defect_remediation.test.js`. |
| **`npm run build`** | **`vite build` exited 0** (`502 modules transformed`, built cleanly in `6.17s`). |
| **Live Browser Verification (`http://localhost:5173/`)** | **All 4 roles** (`Customer`, read-only `Bank Officer`, `Administrator`, read-only `Compliance Auditor`) and **all 4 viewports** (`1440×900`, `1024×768`, `768×1024`, `375×812`) verified with `F01` (30-row SKU table + `RECONCILED` + responsive fit-to-width `<canvas>` + aligned highlight), `F09` (`Ambiguous $ · REQUIRES_MANUAL_REVIEW`), and `F10` (`OCR_REQUIRED` + clean stale-banner reset). Screenshot: [`final_step_53.png`](file:///C:/Users/solan/.gemini/antigravity/brain/aa1f80ad-fe28-4982-ae88-ff5130cc9173/browser_evidence/473103b8-9c74-4c09-8008-303a1f8e155c/final_step_53.png). |
