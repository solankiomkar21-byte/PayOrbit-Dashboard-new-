# PAYORBIT — PHASE 6B PDF ACCEPTANCE DEFECT REMEDIATION PLAN

**Baseline Audited:** [`PDF_INDEPENDENT_ACCEPTANCE_REPORT.md`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/PDF_INDEPENDENT_ACCEPTANCE_REPORT.md) & [`PDF_INDEPENDENT_BENCHMARK_RESULTS.json`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/PDF_INDEPENDENT_BENCHMARK_RESULTS.json)  
**Scope:** Remediate `DEF-01` through `DEF-10` only. **Do not begin Phase 6D or Phase 6E.**  
**Benchmark Integrity Rule:** [`tests/pdf_acceptance/`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/tests/pdf_acceptance/manifest.json) (22 fixtures & expected JSONs) remains **100% unmodified**. Separate defect regression tests will be added in `tests/pdf_defect_remediation.test.js`.

---

## Defect-by-Defect Architectural Remediation Mapping

### DEF-01 (`CRITICAL`): Rotated PDF Bounding Geometry & Page Rotation Handling (`F12`)
- **Root Cause:**
  1. In [`PdfTextExtractionService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/PdfTextExtractionService.js) (lines 160–194), `tx = Util.transform(viewport.transform, item.transform)` transforms the anchor point `(tx[4], tx[5])` accurately across rotations, **but** bounding-box `w` and `h` still assume unrotated `0°` axes (`topY = baselineY - fontSize * 0.85`, `width = item.width`, `height = fontSize`). At `90°`, `180°`, and `270°`, text advances along `+Y`, `-X`, and `-Y` respectively, causing mis-sized bounding boxes and negative/inverted X overlap checks in [`PdfReadingOrderService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/PdfReadingOrderService.js).
  2. Specifically in fixture `F12` Page 2 (`/Rotate 270`, `MediaBox [0 0 612 792]`), `renderPdf` positioned `'Total Invoice Amount: 4,850.00 GBP'` at `x = 500`, overflowing `width = 612` (`500 + ~170 > 612`), so PDF.js's standard CropBox/MediaBox culling physically clipped off-page glyphs after `'4,8'` identically on both visual `<canvas>` render and text extraction.
- **Affected Files:** `PdfTextExtractionService.js`, `PdfReadingOrderService.js`.
- **Correction:**
  - Compute exact axis-aligned bounding rectangles by transforming the unrotated text quad `(0, -0.2*h)` .. `(item.width, +0.85*h)` through normalized `tx` unit direction vectors (`ux = tx[0]/sx, uy = tx[1]/sx, vx = tx[2]/sy, vy = tx[3]/sy`), yielding accurate `{ x, y, width, height, xPct, yPct, wPct, hPct }` at `0°`, `90°`, `180°`, and `270°`.
  - Add rotation-aware reading-order diagnostics + emit an explicit MediaBox-clipping / rotated-text warning if text sits within `5pt` of MediaBox edges.
- **DB Implications:** None (`bbox_json` already stores arbitrary geometry).
- **Regression Risks:** Must not break existing `0°` `xPct/yPct` tolerances (`verifyBboxPointsToText`).
- **Acceptance Test:** Add 4 independent in-bounds rotation tests (`0°`, `90°`, `180°`, `270°`) in `tests/pdf_defect_remediation.test.js` verifying exact field values and exact bbox alignment; report `F12` off-MediaBox clipping honestly against rendered canvas.

### DEF-02 (`CRITICAL`): ISO 4217 Currency Support & Ambiguous `$` Safeguard (`F09`)
- **Root Cause:**
  1. `PdfTableExtractionService.js` (lines 70–75) only matched 10 currency codes (`USD|EUR|GBP|INR|AED|JPY|KWD|SGD|CNY|HKD`), missing `CAD`, `AUD`, `CHF`, `SAR`, `QAR`, `OMR`, `BHD`, `JOD`, `TND`, `MYR`, `THB`, `KRW`, etc.
  2. Bare `$` unconditionally mapped `sym === '$' ? 'USD'` even inside an explicit `Currency: SGD` or multi-currency document (`F09`).
- **Affected Files:** New shared ISO helper `server/trade/utils/iso4217.js` (extending existing `server/trade/utils/rateMath.js`), `PdfTableExtractionService.js`, `DocumentExtractionService.js`, `DocumentFieldValidationService.js`, `DocumentProcessingService.js`, `DocumentIntelligenceRepository.js`, `011_pdf_remediation_columns.js`.
- **Correction:**
  - Build a unified ISO 4217 lookup module wrapping `DEFAULT_CURRENCY_MINOR_UNITS` from `rateMath.js` and full ISO-4217 alphabetic codes + minor units (`0`, `2`, `3`).
  - Distinguish **explicit ISO codes** (`USD`, `SGD`, `CAD`, `AUD`, `NZD`, `HKD`) from **ambiguous currency symbols** (`$`, `¥`, `kr`, `Fr`).
  - Pass document-level `contextualCurrency` + `currencyEvidence` into table extraction:
    - If a cell has bare `$` and document context is unambiguous `USD`, resolve `USD` with confidence/evidence note `INFERRED_FROM_CONTEXT`.
    - If document context is another dollar currency (`SGD`, `CAD`, `AUD`, `HKD`, `NZD`) OR multiple dollar currencies exist in the same document, flag `AMBIGUOUS` (preserve raw `$`, emit `CURRENCY_AMBIGUITY` quality warning, set row & table status to `REQUIRES_MANUAL_REVIEW`, and escalate `qualityStatus` to `REQUIRES_MANUAL_REVIEW`).
- **DB Implications:** Migration `v11` adds `currency_evidence TEXT DEFAULT ''` and `currency_symbol TEXT DEFAULT ''` on `document_extracted_line_items`.
- **Regression Risks:** Existing single-currency `USD` invoices with `$50.00` must still cleanly validate when context is `USD`.
- **Acceptance Test:** Verify `F09` (`SGD` header + `$120` + `CAD 150`) flags `REQUIRES_MANUAL_REVIEW` with ambiguity warning and `CAD` preserved accurately; verify explicit `USD` + `$` resolves cleanly.

### DEF-03 (`HIGH`): Explicit SKU / Product Reference Extraction & Storage (`F01`, `F15`)
- **Root Cause:** `COLUMN_HEADER_DEFS` in `PdfTableExtractionService.js` had no `sku` column role, `document_extracted_line_items` in Migration `v10` had no `sku` column, and narrow `Sr` + `SKU` X-bands merged `Sr` and `SKU` tokens into `description`.
- **Affected Files:** `011_pdf_remediation_columns.js`, `PdfTableExtractionService.js`, `DocumentIntelligenceRepository.js`, `TradeDocumentIntelligenceView.jsx`.
- **Correction:**
  - Migration `v11` additively appends `sku TEXT DEFAULT ''` and `raw_row_text TEXT DEFAULT ''` to `document_extracted_line_items` (historical v10 rows stay `''`, zero destructive table rebuild).
  - Add `sku` column role matching `SKU`, `Item Code`, `Product Code`, `Part No`, `MPN`, `Ref`, `Catalog No`, `Style No`, appearing either before OR after `Description`.
  - Tighten `assignCellToColumn` horizontal interval partitioning using tight header X-spans with midpoint gutters (`Math.min(18, gap/2)`) so adjacent short columns (`Sr`, `SKU`, `Description`) never bleed into one another.
- **DB Implications:** Additive `ALTER TABLE document_extracted_line_items ADD COLUMN sku ...` in `v11`.
- **Regression Risks:** Invoices without a `SKU` column must keep `sku: ''` without grabbing description words.
- **Acceptance Test:** Verify `F01` (`30` rows, `SKU` before `Description`) & `F15` (`3` identical descriptions with `SKU-VLV-01..03`) + a SKU-after-Description fixture + no-SKU fixture.

### DEF-04 (`HIGH`): Currency-Aware Minor-Unit Formatting (`F16` JPY, `F17` KWD)
- **Root Cause:** `PdfTableExtractionService.js` (lines 79–81 and 288–292) hardcoded 2-decimal trimming (`replace(/0{1,2}$/, '').replace(/\.$/, '.00')` and `/ 100n`), corrupting zero-decimal `JPY` (`1450.00`) and truncating 3-decimal `KWD` (`1234.50`).
- **Affected Files:** `server/trade/utils/iso4217.js`, `PdfTableExtractionService.js`, `DocumentFieldValidationService.js`.
- **Correction:**
  - Format every scaled `1e4` BigInt monetary amount strictly using `getCurrencyMinorUnits(rowCurrency || docCurrency)`:
    - `0` minor units (`JPY`, `KRW`, `VND`): integer output (`1285`, `1450000`) when fractional part is zero; flag invalid decimal if non-zero minor digits exist on JPY.
    - `2` minor units (`USD`, `INR`, `EUR`, `GBP`, `SGD`, `CAD`, etc.): exact 2 decimals (`1285.75`, `5000.00`) unless exact value has 3–4 significant digits.
    - `3` minor units (`KWD`, `BHD`, `OMR`, `JOD`, `TND`): exact 3 decimals (`1285.750`, `12.345`, `1234.500`).
- **DB Implications:** None (`TEXT` columns in SQLite preserve exact formatted decimals).
- **Regression Risks:** Existing 2-decimal `USD`/`EUR` tests must keep exact `10.00` / `5000.00` formatting.
- **Acceptance Test:** Independent regression fixtures for `JPY: 1285`, `INR: 1285.75`, `USD: 1285.75`, `KWD: 1285.750` + benchmark `F16` and `F17`.

### DEF-05 (`HIGH`): Stacked Grid Label-Value Hierarchy & No Label-to-Label Matching (`F18`)
- **Root Cause:** In `PdfLayoutService.js`, `Pass 2` (`PDF_CELL_PAIR`) evaluated horizontal cell pairs unconditionally (`line.cells[c].text + ': ' + line.cells[c+1].text`), turning `"INVOICE NUMBER"` + `"INVOICE DATE"` into `"INVOICE NUMBER: INVOICE DATE"` and `"SELLER NAME"` + `"BUYER NAME"` into `"SELLER NAME: BUYER NAME"` before `Pass 3` (`PDF_STACKED_BOX`) ever ran!
- **Affected Files:** `PdfLayoutService.js`, `DocumentExtractionService.js`.
- **Correction:**
  - Add a deterministic `looksLikeFieldLabel(text)` classifier matching standalone header-strip tokens (`INVOICE NUMBER`, `INVOICE DATE`, `CURRENCY`, `SELLER NAME`, `BUYER NAME`, `PO NUMBER`, `SHIPPER`, `CONSIGNEE`, `TOTAL INVOICE AMOUNT`, uppercase short header tokens without numbers/dates/codes).
  - In `Pass 2`: NEVER pair `cells[c]` with `cells[c+1]` if `cells[c+1]` itself `looksLikeFieldLabel` and does not end with a colon + value!
  - In grids where Row `i` contains `>= 2` header-like cells without inline `: Value` payloads AND Row `i+1` sits `<= 32pt` vertically below with aligned column X intervals (`xCenter` inside header bounds), run `PDF_STACKED_BOX` with higher priority (`confidence: 91`) than prose fallback!
  - Support header labels without trailing colons inside stacked matching, while tightening header regexes so captured values cannot equal known label words.
- **DB Implications:** None.
- **Regression Risks:** Side-by-side `"Invoice Number:" | "INV-100"` horizontal key-value pairs must still match in Pass 2.
- **Acceptance Test:** Verify `F18` (`INVOICE NUMBER` / `INVOICE DATE` / `CURRENCY` / `SELLER NAME` / `BUYER NAME` / `TOTAL INVOICE AMOUNT`) extracts 100% accurately, plus label-label ambiguity fixture routes to `REQUIRES_MANUAL_REVIEW`.

### DEF-06 (`MEDIUM`): Summary Row Exclusion in Packing Lists & Multi-Column Tables (`F03`)
- **Root Cause:** `F03` footer summary `"Package Count: 6   Gross Weight: 588 kg   Net Weight: 542 kg"` matched 3 mapped columns (`package_count`, `gross_weight`, `net_weight`) and bypassed `STOP_TABLE_ROW_RX`.
- **Affected Files:** `PdfTableExtractionService.js`.
- **Correction:**
  - Detect summary/totals rows **pattern-structurally** as well as linguistically (supports key-value colon cells `Label: Value` across `>= 2` cells, `"Total"`, `"Package Count"`, `"Gross Weight"`, `"Net Weight"`, `"Subtotal"`, `"Summary"`, multilingual `"Gesamt"`, `"Montant"`, `"Brutto"`, `"Netto"`, `"Total Colis"`, `"Total Pkgs"`): when a row consists purely of `Label: Value` pairs or starts with total/summary markers while missing an item description/SKU, terminate active table cleanly and preserve those lines for scalar extraction!
- **DB Implications:** None.
- **Regression Risks:** Must never skip product descriptions containing words like `"Total Protection Gloves"` when numeric row columns exist without `:`.
- **Acceptance Test:** Verify `F03` extracts strictly `2` package rows while still extracting `package_count = 6`, `gross_weight = 588 kg`, `net_weight = 542 kg`.

### DEF-07 (`MEDIUM`): Full Financial Component Reconciliation (`F05`)
- **Root Cause:** `DocumentProcessingService.js` only reconciled `Subtotal + Freight + Insurance` against `Grand Total`, omitting `Discount` (`-500.00`), `Tax` / `IGST` / `VAT` (`+1,710.00`), `Duties`, and `Other Charges`.
- **Affected Files:** `011_pdf_remediation_columns.js`, `DocumentExtractionService.js`, `DocumentProcessingService.js`, `DocumentIntelligenceRepository.js`, `TradeDocumentIntelligenceView.jsx`.
- **Correction:**
  - Add optional extraction fields `discount` and `tax_amount` (or `tax_duties`) on `Commercial Invoice` / `Purchase Order` (`FIELD_SCHEMAS`), preserving negative/positive sign deterministically without modifying the Phase 5 Landed Cost engine (`tradeCostEngine.js`).
  - Implement explainable `reconcileInvoiceFinancials({ grossSubtotal, discount, freight, insurance, otherCharges, tax, duties, declaredTotal, currency })` saving `reconciliation` JSON (`status: RECONCILED | MISMATCH | UNRESOLVED`, exact component breakdown, netSubtotal, expectedGrandTotal, delta) on `document_extractions.reconciliation_json`.
  - When required components exist and reconcile cleanly within currency minor-unit tolerance (`<= 1` minor unit), mark `RECONCILED` (`F05` stays `Quality: GOOD`). When insufficient components exist, mark `UNRESOLVED` cleanly.
- **DB Implications:** Migration `v11` adds `reconciliation_json TEXT DEFAULT '{}'` and `quality_reasons_json TEXT NOT NULL DEFAULT '[]'` on `document_extractions`.
- **Regression Risks:** Invoices without discount/tax (plain `Subtotal == Total` or `Subtotal + Freight + Insurance == Total`) continue reconciling seamlessly.
- **Acceptance Test:** Verify `F05` computes `10000.00 - 500.00 + 1200.00 + 185.50 + 1710.00 = 12595.50` -> `RECONCILED` & `Quality: GOOD`.

### DEF-08 (`MEDIUM`): Deterministic Quality Escalation Rules (`F14`)
- **Root Cause:** In `DocumentProcessingService.js` + `PdfDocumentQualityService.js`, table validation & financial reconciliation ran after `assessPdfResult`, and only `if (qualityStatus === 'GOOD')` escalated `F14` to `REQUIRES_MANUAL_REVIEW`—leaving an inconsistent table stuck at `PARTIAL`.
- **Affected Files:** `PdfDocumentQualityService.js`, `DocumentProcessingService.js`.
- **Correction:**
  - Run quality assessment cleanly AFTER table validation, currency ambiguity detection, and financial reconciliation so all material findings feed a single deterministic escalation hierarchy:
    - `CORRUPTED_DOCUMENT` / `EMPTY_DOCUMENT` / `SCANNED_DOCUMENT` -> terminal structural states
    - `REQUIRES_MANUAL_REVIEW` -> whenever encrypted, **any line-item or table `MISMATCH`**, subtotal/grand-total `MISMATCH`, currency ambiguity (`F09`), or critical low-confidence conflicts exist!
    - `LOW_QUALITY` -> garbled glyphs >25% or majority image-only un-OCR'd pages
    - `PARTIAL` -> partial non-critical blank/truncated pages WITHOUT material financial conflicts
    - `GOOD` -> clean extraction AND zero mismatches/ambiguities
  - Persist structured `qualityReasons` array (`quality_reasons_json`) explaining exact status triggers.
- **DB Implications:** Additive `quality_reasons_json` column in `v11`.
- **Regression Risks:** Valid multi-page or rotated invoices without errors must remain `GOOD`.
- **Acceptance Test:** Verify `F14` consistently reports `REQUIRES_MANUAL_REVIEW` with clear mismatch reasons; `F02`/`F05` report `GOOD`.

### DEF-09 (`MEDIUM`): Responsive PDF Canvas Viewer & Line-Item Table Accessibility
- **Root Cause:**
  1. `PdfAnnotatedViewer.jsx` rendered `scale = zoom * 1.15` unconstrained (`704px` on a US Letter page), overflowing both the left grid card at `1440x900` (`final_step_57.png` clipped `...escription`) and mobile `375x812`.
  2. `TradeDocumentIntelligenceView.jsx` grid used `minmax(360px, 1fr)` (`360px` overflows `375px` viewports once outer card padding applies!), and its 8-column line-item table squeezed/clipped `Check` & `Locate` columns.
- **Affected Files:** `portals/trade/PdfAnnotatedViewer.jsx`, `portals/trade/TradeDocumentIntelligenceView.jsx`, `index.css`.
- **Correction:**
  - Measure container width cleanly via `ResizeObserver` in `PdfAnnotatedViewer.jsx`, computing `fitScale = containerWidth / unscaledPageWidth` so `100%` fits cleanly inside the card width with zero horizontal page/card overflow across `1440×900`, `1024×768`, `768×1024`, and `375×812`, while `125%` / `150%` scale intentionally with clean pan/scroll and percentage-aligned highlight overlays!
  - Fix two-panel grid `minmax(min(100%, 320px), 1fr)`, show `SKU` column when populated, keep key columns readable with clean horizontal scroll container + sticky `Locate`/`Check` legibility and compact mobile `<header>` padding on small screens.
- **Acceptance Test:** Browser inspection at `1440×900`, `1024×768`, `768×1024`, and `375×812` confirming zero canvas clipping at `100%`, exact highlight alignment across zoom levels, and accessible table actions.

### DEF-10 (`LOW`): Document Vault KPI/Actions Layout & Stale Toast Cleanup
- **Root Cause:**
  1. `TradeDocumentVaultView.jsx` (line 343) used `.kpi-grid` / `.kpi-card` / `.kpi-label` / `.kpi-value` / `.kpi-meta` which were missing from `index.css`, and the 7-column Vault table clipped `ACTIONS` (`Inspect`, `Extract`, `Download`) on `1440×900`.
  2. `TradeDocumentIntelligenceView.jsx` did not clear `successMsg` inside `loadIntelligence()` when switching documents, and showed `"Layout-aware processing completed..."` simultaneously with `OCR_REQUIRED` on `F10`.
- **Affected Files:** `index.css`, `portals/trade/TradeDocumentVaultView.jsx`, `portals/trade/TradeDocumentIntelligenceView.jsx`.
- **Correction:**
  - Define responsive `.kpi-grid` & `.kpi-card` classes in `index.css` (`grid-template-columns: repeat(auto-fit, minmax(190px, 1fr))`), compact Vault columns (`white-space: nowrap` on `Actions` buttons with responsive wrapping/min-width), and ensure mobile `<header>` stays compact cleanly.
  - Scope `successMsg` in `TradeDocumentIntelligenceView.jsx` (`{ text, docId }`) or clear it immediately upon `selectedDocId`/`selectedVersionId` change, omit the green success banner when `ocrRequired === true` or `qualityStatus === 'FAILED'`, and fix zoom button text (`{Math.round(z * 100)}%` with no extra space -> `"100%"`).
- **Acceptance Test:** Verify Vault KPIs and `Inspect`/`Extract`/`Download` buttons are completely unclipped across `1440×900`..`375×812`; verify switching documents clears stale alerts and scanned PDFs display only the honest `OCR_REQUIRED` notice.
