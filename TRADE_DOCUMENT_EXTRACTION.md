# PAYORBIT — DOCUMENT INTELLIGENCE & EXTRACTION ENGINE (PHASE 6B)

## 1. Processing Pipeline
`Upload → File Validation → Processing Queue (SQLite v8) → Digital PDF / OCR Adapter → Classification → Structured Field Extraction → Field Validation → User Review → User Confirmation`

## 2. Digital PDF vs OCR Capabilities
- **Digital PDF Text Extraction (`pdfTextAdapter.js`):** Pure Node.js (`node:zlib`) parser supporting uncompressed and `/FlateDecode` multi-page PDF streams, `/Pages` trees, literal/hex strings, `Tj`/`TJ` operators, and per-page line breaks (`sourcePage = 1..N`). Detects empty PDFs (`EMPTY_PDF`), broken streams (`CORRUPTED_PDF`), password-encrypted PDFs (`ENCRYPTED_PDF`), and image-only scanned PDFs (`isScannedLikely`).
- **OCR Adapter (`ocrAdapter.js`):** Provider-independent boundary. Zero paid OCR or paid AI APIs are enabled. Without an approved local OCR provider configured, scanned PDFs and image uploads (`JPG/JPEG/PNG/WEBP`) return **`OCR_REQUIRED — Manual review required`** and expose structured null-value manual entry templates without fabricating any field values.

## 3. Classification & Field Extraction Governance
- Supports **18 document types** across Import/Export (`Commercial Invoice`, `Proforma Invoice`, `Packing List`, `Purchase Order`, `Sales Contract`, `Bill of Lading`, `Air Waybill`, `Certificate of Origin`, `Shipping Bill`, `Bill of Entry`, `Insurance Certificate`, `Freight Invoice`) and Business/Financial (`IEC`, `GST`, `Udyam`, `Bank Advice`, `Remittance Advice`, `FIRC / e-FIRC`).
- Ambiguous or unrecognizable text strictly returns `UNKNOWN_DOCUMENT_TYPE`.
- **Field-Level Confidence & Non-Mutation:** Every field stores `extractedValue` (nullable, never modified), `confidenceScore`, `sourcePage`, `extractionMethod`, `reviewStatus` (`HIGH_CONFIDENCE`, `MEDIUM_CONFIDENCE`, `LOW_CONFIDENCE`, `NOT_EXTRACTED`, `USER_CONFIRMED`, `USER_CORRECTED`), `userCorrectedValue`, and normalized `validationStatus`.
- Confidence never constitutes bank or regulatory verification. Bank Officers can inspect authorized extraction records read-only and cannot alter customer-confirmed values.
