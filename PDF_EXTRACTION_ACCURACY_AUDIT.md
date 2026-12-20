# PAYORBIT — PDF EXTRACTION ACCURACY AUDIT (PHASE 6B REMEDIATION)

**Audit Scope:** Existing Phase 6B PDF & Document Intelligence pipeline before any remediation edits.  
**Target Environment:** Node.js v24.14.1, React 18, Vite 6, SQLite (`trade_intel.sqlite` Schema v9).  
**Inspected Files:**
- [`server/trade/adapters/document/pdfTextAdapter.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/adapters/document/pdfTextAdapter.js)
- [`server/trade/adapters/document/ocrAdapter.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/adapters/document/ocrAdapter.js)
- [`server/trade/services/document/DocumentClassificationService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/DocumentClassificationService.js)
- [`server/trade/services/document/DocumentExtractionService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/DocumentExtractionService.js)
- [`server/trade/services/document/DocumentFieldValidationService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/DocumentFieldValidationService.js)
- [`server/trade/services/document/DocumentProcessingService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/DocumentProcessingService.js)
- [`server/trade/services/document/DocumentProcessingQueue.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/DocumentProcessingQueue.js)
- [`server/trade/repositories/DocumentIntelligenceRepository.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/repositories/DocumentIntelligenceRepository.js)
- [`server/trade/migrations/008_document_intelligence_extraction.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/migrations/008_document_intelligence_extraction.js)
- [`portals/trade/TradeDocumentIntelligenceView.jsx`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/portals/trade/TradeDocumentIntelligenceView.jsx)
- [`tests/phase6_documents_compliance.test.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/tests/phase6_documents_compliance.test.js)

---

## 1. Executive Audit Verdict

**CRITICAL DEFICIENCY IN REAL-WORLD PDF ACCURACY.**  
Although all 3 existing Phase 6B automated tests pass against synthetic single-column PDF buffers (`buildMultiPagePdfBuffer`), inspection proves the current extractor (`extractPdfTextByPage` + `DocumentExtractionService.extractFields`) is **unreliable on real-world trade PDFs**:

1. It parses PDF content streams via custom regex/token scans (`parsePdfObjects` + `extractTextFromContentStream`) instead of a compliant PDF renderer/parser, discarding geometry (`x`, `y`, `width`, `height`, `transform`, rotation matrices, font metrics, `/ToUnicode` CMap tables, Form XObjects, and Object Streams `/ObjStm`).
2. It collapses an entire page into one newline-joined string and runs **global first-match regular expressions** across flattened text. Multi-column forms, multi-row tables, headers/footers, negative currency/adjustment numbers, and rotated pages systematically misread or swap columns (`Quantity` vs `Unit Price` vs `Line Total`).

---

## 2. Detailed 12-Point Root-Cause Findings

### (1) Reading Order Errors
- **Root Cause (`pdfTextAdapter.js:68-211`):** `extractTextFromContentStream()` iterates `BT ... ET` blocks strictly in content-stream byte order and ignores PDF coordinate operators (`cm`, `Tm`, `Td`, `TD`, `T*`). Many PDF generators (ERP exports, wkhtmltopdf, Chrome Print, ReportLab, PDFKit) emit footers, watermarks, sidebar panels, right-hand summary boxes, or labels out of visual order.
- **Impact:** Buyer column text merges with Seller column text; table cells drawn column-by-column instead of row-by-row scramble row alignment (`Qty` concatenated with unrelated `Amount`).

### (2) Missing Text (CMap, Form XObjects, Object Streams, Font Encodings)
- **Root Cause (`pdfTextAdapter.js:41-55, 216-274, 389-417`):**
  - `decodePdfHexString()` assumes raw Latin-1 or UTF-16BE BOM — it **does not resolve `/ToUnicode` CMap glyph tables**, causing subset/CID fonts (common in Excel/SAP/DGFT/customs PDFs) to decode as garbage characters or blank output.
  - `collectPageIdsFromTree()` and `/Contents` scanning ignore **Form XObjects (`/Subtype /Form`)**, where headers, seller blocks, and embedded invoice stamps frequently reside, and ignores **Cross-Reference / Object Streams (`/ObjStm`, `/XRef`)** introduced in PDF 1.5+.
  - Only `/FlateDecode` (`/Fl`) is handled; `/ASCII85Decode`, `/ASCIIHexDecode`, `/LZWDecode` or filter arrays fail or remain unreadable.

### (3) Incorrect Line Grouping
- **Root Cause (`pdfTextAdapter.js:206-208`):** Every `Td`, `TD`, `T*`, and `Tm` flushes a new line (`flushLine()`). Inline styled spans on the same horizontal baseline (e.g., bold `"Invoice No:"` at `x=50, y=720` followed by `Tm` positioning `"INV-100"` at `x=140, y=720`) are split onto two separate lines (`"Invoice No:\nINV-100"`), breaking single-line `[:\-]\s*([^\n]+)` regexes in `DocumentExtractionService.js`.

### (4) Incorrect Column Grouping
- **Root Cause:** No geometric X/Y clustering exists anywhere in `pdfTextAdapter.js` or `DocumentExtractionService.js`. A two-column layout containing `Seller: Apex Exports` on the left and `Buyer: EuroTextil GmbH` on the right at identical Y coordinates gets flattened either onto separate random lines or joined into one string `"Seller: Apex Exports Buyer: EuroTextil GmbH"`, causing `seller_name` to swallow `"Apex Exports Buyer: EuroTextil GmbH"`.

### (5) Table Extraction Failures
- **Root Cause (`DocumentExtractionService.js:7-144`):** `Commercial Invoice`, `Packing List`, and `Purchase Order` schemas extract only **scalar single fields** (`product_description`, `quantity`, `unit`, `unit_price`, `line_item_amount`). There is **zero line-item array extraction** (`Array<LineItem>`) and zero table column/row detection.
- **Impact:** Multi-item invoices lose rows 2..N; worse, if row 1 is `"Cotton Shirts | 62052000 | 500 PCS | 10.00 | 5000.00"` without explicit `"Quantity:"` / `"Unit Price:"` labels, scalars fail extraction (`NOT_EXTRACTED`) or bind to the wrong number (e.g., HS code or serial number).

### (6) Currency & Decimal Parsing Errors
- **Root Cause (`DocumentExtractionService.js:17,22-27` & `DocumentFieldValidationService.js:112-122`):**
  - Numbers with space separators, currency symbols (`$5,000.00`, `€ 4,500`, `₹`), trailing currencies (`5,000 USD`, `10.00 EUR`), or EU comma decimals (`1.250,50`) fail or drop signs/decimals.
  - `DocumentFieldValidationService` regex `/^\d+(?:\.\d+)?$/` rejects **negative adjustments/discounts/credit notes** (`-250.00` or `(250.00)`) cleanly flagging them invalid or stripping `-` signs during naive regex capture.

### (7) Invoice Number Extraction Errors
- **Root Cause (`DocumentExtractionService.js:9`):** Pattern `/(?:commercial\s+)?invoice\s*(?:no|number|#)\s*[:\-]?\s*([A-Z0-9\-\/]+)/i` matches substrings inside `"Commercial Invoice No. is printed on page 2"` (`is`!) or stops before/captures wrong nearby tokens when labels and values sit in stacked table boxes (label above value). Repeating page headers (`Invoice Ref: ...`) can also override or shadow the primary identifier.

### (8) Product Description Truncation & Multi-Line Wrapping
- **Root Cause (`DocumentExtractionService.js:20,40,86`):** Pattern `([^\n]{3,160})` truncates wrapped multi-line descriptions at the first newline (breaking after line 1 of a wrapped table cell or at 160 chars).

### (9) Incorrect Quantity & Unit Extraction
- **Root Cause:** Already evidenced during Phase 6C testing (`Unit Price: 24.50` matched `Unit` when strict colon wasn't enforced, and `quantity` / `unit` in tabular invoices like `"500 PCS"` or split across columns cannot be correlated without horizontal X/Y proximity). Package counts vs unit quantities also confuse regexes without table-header awareness.

### (10) Incorrect Page References & Coordinate Absence
- **Root Cause (`pdfTextAdapter.js:420-448` & `008_document_intelligence_extraction.js:76-78`):**
  - Only `source_page` (integer) and `source_reference` (80-char text snippet) exist; **zero bounding-box coordinates (`x`, `y`, `width`, `height`, normalized ratios)** are stored or returned.
  - In `TradeDocumentIntelligenceView.jsx:326-330`, preview uses a raw `<iframe src={previewUrl} />`, making click-to-highlight, page jumping to an exact field box, and zoom controls impossible.

### (11) Header/Footer Contamination
- **Root Cause:** Repeated headers/footers across pages (e.g., `"Page 1 of 3 · Apex Global Exports Pvt. Ltd. · Invoice #INV-100 · Confidential"`) are treated identically to body text on every page. If page 2 repeats a header/footer containing `"Invoice"` or a company name/date, global matching can misattribute `sourcePage` or pollute descriptions.

### (12) Multi-Page Document Continuity & Quality Assessment Gaps
- **Root Cause (`pdfTextAdapter.js:467-484` & `DocumentProcessingService.js:200-320`):**
  - Page quality is reduced to booleans (`isCorrupted`, `isScannedLikely`, `isEmpty`) — no quality taxonomy (`GOOD`, `PARTIAL`, `LOW_QUALITY`, `SCANNED_DOCUMENT`, `EMPTY_DOCUMENT`, `CORRUPTED_DOCUMENT`, `REQUIRES_MANUAL_REVIEW`), no page rotation detection (`/Rotate 90/180/270`), and no mixed text + image warning.
  - Multi-page tables spanning Page 1 → Page 2 are not stitched together across repeated table headers.
  - `pdfTextAdapter.js` loads the whole file synchronously (`fs.readFileSync(resolvedPath)`) without checking file size / page count safety caps before parsing.

---

## 3. Dependency & Licensing Evaluation

Evaluated against existing [`package.json`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/package.json) (`express`, `cors`, `react`, `react-dom`, `recharts`, `vite`, `@vitejs/plugin-react`, `concurrently`):

| Package | Version | License | Node 24 Support | Paid API / Cloud Dependency | Recommendation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`pdfjs-dist`** (Mozilla PDF.js) | `6.5.438` (latest on npm; to be pinned if installed) | **Apache-2.0** | Explicit (`>=22.13.0 \|\| >=24`) | **None** — 100% local, zero external calls | **RECOMMEND INSTALLING** as primary digital PDF text, geometry, transform, rotation, font, and frontend canvas viewer engine. |
| **`tesseract.js`** | `7.0.0` | **Apache-2.0** | Yes (WASM) | Downloads `eng.traineddata` from CDN by default unless local traineddata is bundled; requires PDF→PNG rasterizer (e.g. `@napi-rs/canvas` native binary) for scanned PDFs. | Keep `ocrAdapter.js` provider-independent (`OCR_REQUIRED` honest fallback) unless offline local traineddata + pure/local rasterizer are explicitly configured; avoid runtime CDN fetches of model data in air-gapped/confidential mode. |

---

## 4. Target Architecture & Migration Plan

1. **Install `pdfjs-dist`** (Apache-2.0, local offline processing; no external CDN font/CMap leaks in backend).
2. **Modular Backend Engine under `server/trade/services/document/`:**
   - `PdfDocumentQualityService.js`: Assesses selectable text, scanned/image-only pages, mixed text+images, rotation angles (`90/180/270`), empty pages, encryption, corruption, and emits quality statuses (`GOOD`, `PARTIAL`, `LOW_QUALITY`, `SCANNED_DOCUMENT`, `EMPTY_DOCUMENT`, `CORRUPTED_DOCUMENT`, `REQUIRES_MANUAL_REVIEW`).
   - `PdfTextExtractionService.js`: Extracts PDF.js text items with geometry (`x`, `y`, `width`, `height`, `dir`, `fontName`, `transform`), page dimensions, rotation, and image/graphic ops — with `pdfTextAdapter.js` retained strictly as an emergency fallback if PDF.js flags non-standard test fixtures without `/Resources` or malformed XRef where recoverable.
   - `PdfLayoutService.js` + `PdfReadingOrderService.js`: Detects headers/footers repeating across pages, clusters items into visual lines by Y-proximity and columns by X-gap segmentation, detects two-column vs single-column blocks, and builds sorted reading order + key-value pairs (same-line + stacked label-above-value).
   - `PdfTableExtractionService.js`: Detects table header rows (multi-column numeric/keyword alignment), maps column X-ranges across pages, extracts structured line-item arrays (`description`, `hsCode`, `quantity`, `unit`, `unitPrice`, `lineTotal`, `currency`, `packageCount`, `grossWeight`, `netWeight`, `page`, `bbox`), and validates row & invoice totals (`Qty × Unit Price`, `Sum of Line Totals + Freight + Insurance vs Grand Total`).
   - Upgrade `DocumentExtractionService.js`, `DocumentFieldValidationService.js`, `DocumentProcessingService.js`, `DocumentIntelligenceRepository.js` to capture `bbox` coordinates, extraction `method`, structured `line_items`, quality status/warnings, and safety limits (max pages/file bytes).
3. **Database Migration `v10` (`010_pdf_layout_and_line_items.js`):** Non-destructive `ALTER` / new normalized tables (`document_extracted_line_items`, plus quality/layout/bbox metadata columns) preserving 100% of existing Phase 6A/6B/6C extraction history and user corrections.
4. **Two-Panel Frontend Upgrade (`TradeDocumentIntelligenceView.jsx`):** PDF.js page canvas renderer with page controls, zoom, bounding-box overlays, click-field-to-jump-and-highlight, line-item table viewer + reconciliation status, quality & warning badges, and preserved human review workflow.
