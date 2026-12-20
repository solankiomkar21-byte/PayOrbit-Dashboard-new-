# PAYORBIT — PDF LAYOUT & TABLE EXTRACTION ENGINE ARCHITECTURE

**Engine Version:** Phase 6B PDF Intelligence Remediation  
**Primary PDF Runtime:** Mozilla PDF.js (`pdfjs-dist@6.5.438`, License: `Apache-2.0`, Node 24+ native ESM compatible)  
**Database Schema:** SQLite `trade_intel.sqlite` Migration `v10` (`010_pdf_layout_and_line_items.js`)

---

## 1. Engine Components

| Service / Adapter | File | Responsibility |
| :--- | :--- | :--- |
| **PDF Text & Geometry Extractor** | [`PdfTextExtractionService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/PdfTextExtractionService.js) | Runs `pdfjs-dist/legacy/build/pdf.mjs` locally with local `standard_fonts/` & `cmaps/`. Transforms PDF coordinates through rotation-aware page viewports (`Util.transform(vp.transform, item.transform)`), collects image operator counts, enforces `15 MB` & `100 page` limits, handles password encryption & broken streams safely, and calls `pdfTextAdapter.js` strictly as an emergency fallback. |
| **Reading-Order & Multi-Column Service** | [`PdfReadingOrderService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/PdfReadingOrderService.js) | Strips PDF.js synthetic wide whitespace spacers, clusters items into horizontal lines while splitting back-to-left carriage resets/overlaps, separates gutter cells (`gap > max(14pt, 1.35×fontSize)`), filters multi-page repeated headers/footers (top/bottom `13%`), and reconstructs `SINGLE_COLUMN` vs `TWO_COLUMN` (`LEFT` then `RIGHT`) reading blocks. |
| **Document Layout Service** | [`PdfLayoutService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/PdfLayoutService.js) | Produces page dimensions/layout summaries and executes 4-tier layout-aware field resolution: (1) isolated reading-order blocks, (2) same-row adjacent cell pairs, (3) stacked box label-above-value pairs, and (4) header-stripped ordered text, preserving exact `pageNumber` & percentage bounding boxes (`xPct, yPct, wPct, hPct`). |
| **Table & Line-Item Extractor** | [`PdfTableExtractionService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/PdfTableExtractionService.js) | Identifies table header rows (`>= 3` column headers such as Description, HS Code, Qty, Unit, Unit Price, Total, Packages, Gross/Net Wt), binds cells via header X-intervals across multi-page continuations, stitches wrapped multi-line descriptions, splits compound cells (`500 PCS`, `10.00 USD`), and validates row & subtotal math with `BigInt` (`1e-4` scale). |
| **Document Quality Assessor** | [`PdfDocumentQualityService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/PdfDocumentQualityService.js) | Classifies documents into `GOOD`, `PARTIAL`, `LOW_QUALITY`, `SCANNED_DOCUMENT`, `EMPTY_DOCUMENT`, `CORRUPTED_DOCUMENT`, or `REQUIRES_MANUAL_REVIEW` while emitting rotation, mixed text+image, blank-page, custom-glyph, and table-mismatch warnings. |
| **Field Extractor & Validator** | [`DocumentExtractionService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/DocumentExtractionService.js) & [`DocumentFieldValidationService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/document/DocumentFieldValidationService.js) | Combines layout matches with deterministic single/multi-row table backfills without fabricating unavailable values, normalizes US & European decimals (`1.250,50`), negative credit adjustments (`-250.00` flagged `WARNING`), and currency symbols. |

---

## 2. Database Schema Extensions (`Migration v10`)

- **`document_extractions` additions:** `quality_status`, `quality_warnings_json`, `layout_summary_json`, `tables_json`.
- **`document_extracted_fields` additions:** `bbox_json` (page + pixel + percentage box provenance), `raw_value` (original un-normalized token).
- **`document_extracted_line_items` table:** Normalized row store (`line_number`, `description`, `hs_code`, `quantity`, `unit`, `unit_price`, `line_total`, `currency`, `package_count`, `gross_weight`, `net_weight`, `dimensions`, `confidence_score`, `source_page`, `bbox_json`, `validation_status`, `validation_note`).

All existing Phase 6A/6B/6C extraction runs and user corrections remain preserved across the upgrade, and `migration010.down(db)` cleanly restores `v9`.

---

## 3. Dependencies, Offline Security & Licensing

- **Added:** `pdfjs-dist@6.5.438` (`Apache-2.0`, exact pinned in [`package.json`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/package.json)). Runs 100% locally in both Node 24 (`useWorkerFetch: false`, `isEvalSupported: false`, local `standard_fonts`/`cmaps`) and Vite 6 frontend (`pdf.worker.min.mjs?url`). Zero paid APIs and zero outbound network transmission of confidential trade PDFs.
- **OCR Policy (`ocrAdapter.js`):** Evaluated `tesseract.js@7.0.0` (`Apache-2.0`); not auto-bundled with external CDN model fetches to prevent unexpected network calls or native canvas addon build issues on Windows. Image-only / scanned PDFs continue returning `OCR_REQUIRED — Manual review required` (`SCANNED_DOCUMENT`) honestly without fabricated text.
- **Confidentiality & Limits:** Maximum PDF payload `15 MB`, `100` pages per job, processing timeout guard via `DocumentProcessingQueue`, and raw extracted text is never written to server logs.
