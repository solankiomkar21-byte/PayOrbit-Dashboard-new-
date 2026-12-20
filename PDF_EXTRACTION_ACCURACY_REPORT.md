# PAYORBIT — PDF EXTRACTION ACCURACY REPORT (PHASE 6B REMEDIATION)

**Measurement Date:** 2026-12-16  
**Test Dataset:** [`tests/pdf_extraction_accuracy.test.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/tests/pdf_extraction_accuracy.test.js) — **15 Synthetic Positioned PDF Fixtures** evaluated end-to-end through authenticated upload + queue processing (`?wait=true`) + SQLite retrieval against independently defined ground-truth expectations.  
**Important Note on Methodology:** Accuracy percentages below are computed strictly from the 15-fixture synthetic benchmark run (`ACCURACY_METRICS` output). They must not be generalized as universal accuracy over arbitrary real-world un-sampled scans or malformed external PDFs.

---

## 1. Quantitative Accuracy Summary

| Dimension | Exact Matches / Correct | Total Evaluated | Measured Accuracy |
| :--- | :---: | :---: | :---: |
| **Document Classification** *(F01–F09, F11–F15; F10 scanned excluded as intentional `OCR_REQUIRED`)* | 14 | 14 | **100.0%** |
| **Scalar Field Extraction** *(Invoice/PO/PL/BL/COO identifiers, parties, dates, origin/dest, HS, incoterms)* | 51 | 51 | **100.0%** |
| **Table Line-Item Extraction** *(Multi-row table cells, row-to-column binding & row math `Qty × Price`)* | 2 | 2 | **100.0%** |
| **Financial Field Accuracy** *(Currency, quantities, unit prices, line totals, freight, insurance, grand totals, EU & negative decimals)* | 21 | 21 | **100.0%** |
| **Page Reference Provenance Accuracy** *(Exact `sourcePage` verification across single- & multi-page docs)* | 51 | 51 | **100.0%** |
| **OCR Accuracy** | N/A | N/A | **0 OCR claims — honest `OCR_REQUIRED` on F10** |

---

## 2. Per-Fixture Benchmark Matrix (F01–F15)

| Fixture ID | Scenario Tested | Quality Status | Observed Outcome |
| :--- | :--- | :--- | :--- |
| `F01_SIMPLE_INVOICE` | Single-page Commercial Invoice + `bbox` provenance | `GOOD` | Passed (`INV-F01-1001`, USD, 200 × 12.5 = 2500, `bbox` present) |
| `F02_MULTIPAGE_INVOICE` | 2-page Commercial Invoice | `GOOD` | Passed (`INV-F02-2002` p.1, `Port of Loading` & `8400` p.2) |
| `F03_MULTI_ROW_TABLE_INVOICE` | Invoice with 2-row product table (`500 PCS @ 10 USD`, `300 PCS @ 15 USD`) | `GOOD` | Passed (`2/2` rows `MATCH`, subtotal `9500.00`, zero column swap) |
| `F04_TWO_COLUMN_LAYOUT` | Left Seller/Invoice block (`x=50`) & Right Buyer/Date block (`x=330`) at equal Y | `GOOD` | Passed (`Apex Global Apparel` & `Munich Fashion KG` isolated cleanly) |
| `F05_FREIGHT_AND_INSURANCE` | Table subtotal `4,000` + Freight `450` + Insurance `50` = `4,500` | `GOOD` | Passed (subtotal & grand total reconciled) |
| `F06_PACKING_LIST_PACKAGES` | Packing List with package/weight table + dimensions | `GOOD` | Passed (`PL-F06-901`, `16` packages summed, `350 kg`, dimensions) |
| `F07_BILL_OF_LADING` | Ocean B/L with Vessel, Container No., Loading & Discharge ports | `GOOD` | Passed (`BL-MAEU-884422`, `MV NORDIC STAR V.24`, `MSKU9044120`) |
| `F08_CERTIFICATE_OF_ORIGIN` | Certificate of Origin + Issuing Authority + Ref Invoice | `GOOD` | Passed (`COO-FIEO-2026-55`, `India`, `62052000`, `INV-F03-TABLE`) |
| `F09_ROTATED_90_PDF` | `/Rotate 90` page geometry transformation | `GOOD` | Passed (viewport rotated transform + rotation warning emitted) |
| `F10_SCANNED_IMAGE_ONLY_PDF` | Image-only PDF (`DeviceGray` XObject, zero digital text) | `SCANNED_DOCUMENT` | Passed (`ocrRequired = true`, zero fabricated fields) |
| `F11_MIXED_TEXT_AND_IMAGE_PDF` | Embedded image banner alongside digital invoice text | `GOOD` | Passed (fields extracted + mixed text/image warning emitted) |
| `F12_CUSTOM_FONT_TOUNICODE_HEX_PDF` | Custom `/TrueType` font with `/ToUnicode` CMap & hex strings | `GOOD` | Passed (`INV-F12-CMAP`, `EUR`, `3300`) |
| `F13_COMPRESSED_FLATE_MULTIPAGE` | `/FlateDecode` compressed 2-page Purchase Order | `GOOD` | Passed (`PO-F13-COMP` p.1, `7200` p.2) |
| `F14_REPEATED_HEADER_FOOTER` | Top/bottom repeated headers (`Invoice Number: INV-HEADER-BAIT`) & footers | `GOOD` | Passed (filtered 2 repeated header/footer patterns; extracted `INV-F14-BODY-REAL`) |
| `F15_NEGATIVE_AND_EU_FORMATTING` | EU comma decimals (`1.250,50 EUR`) & negative line item (`-250.00`) | `GOOD` | Passed (`1250.5` EUR; `-250` flagged `WARNING` instead of erroring) |

---

## 3. Failed Cases & Known Limitations

1. **Failed Benchmark Fixtures:** `0` out of `15` failed in the test run (`failedFixtures: []`).
2. **Scanned PDFs & Raster Images Without Local OCR Provider:** F10 confirmed that PayOrbit does not fabricate text or call cloud OCR APIs; when no local `ocrProviderFn` is injected, scanned documents stay in `OCR_REQUIRED` (`SCANNED_DOCUMENT`) with manual entry forms.
3. **Synthetic vs Complex Real-World Variety:** Multi-page tables spanning 3+ pages, heavily skewed scanned images, borderless nested multi-tier tables where header cells stack across 2 lines (e.g., `"Unit"` above `"Price"`), and right-to-left scripts have not yet been benchmarked against external scanned corpora and remain candidate future enhancements.
4. **Full Regression & Build Verification:** All `38` tests in `npm test` (Phases 1–5 Treasury/Banking, GTOS Phases 1–6C, Migration `v10`, and 15-fixture PDF benchmark) passed with `0` failures and `0` skipped, while `server/data/db.json` (`schemaVersion: 5`) remains untouched.
