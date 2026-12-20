# PAYORBIT — TRADE DOCUMENT ARCHITECTURE (PHASE 6A)

**Storage Engine:** SQLite `trade_intel.sqlite` (Schema `v7`) + isolated local vault directory `<dataDir>/secure_trade_vault`  
**Preservation:** Banking workflows and `server/data/db.json` (`schemaVersion: 5`) remain completely untouched.

## 1. Layered Architecture
1. **Transport / API (`server/routes/tradeDocuments.js`):**
   - Mounted at `/api/trade/documents`.
   - Enforces `requireAuth` on all routes and `requireNonAuditor` on all mutations (`POST`, `PATCH`).
   - Supports multipart/form-data single & multi-file upload as well as base64 JSON uploads.
2. **Application & RBAC Service (`server/trade/services/TradeDocumentVaultService.js`):**
   - Resolves authorized company IDs strictly from authenticated session context (`TradeFoundationService.resolveAllowedCompanyIds(req.user)`).
   - Enforces standardized Categories A–D (`IDENTITY_BUSINESS`, `IMPORT`, `EXPORT`, `BANKING_FINANCIAL`) and 10 non-auto-verifying statuses (`UPLOADED` initial state).
   - Records every upload, replacement, preview, download, edit, review, and archive event into `document_audit_events`.
3. **Repository (`server/trade/repositories/TradeDocumentRepository.js`):**
   - Executes parameterized SQLite queries and atomic transactions (`BEGIN IMMEDIATE ... COMMIT`).
   - Sanitizes output DTOs (`sanitizeDocumentRow`, `sanitizeVersionRow`) so internal `storage_key` paths never leave the server.
4. **Secure Binary Storage (`server/trade/services/TradeDocumentStorage.js`):**
   - Validates size caps (`10 MB`), extension/MIME parity, magic bytes (`PDF`, `JPG/JPEG`, `PNG`, `WEBP`), and basic PDF structural integrity before writing immutable UUID-keyed files (`{companyId}/{uuid}{ext}`).
5. **UI (`portals/trade/TradeDocumentVaultView.jsx`):**
   - Integrated into Customer (Importer & Exporter), Bank Officer, Admin, and Compliance Auditor (read-only) portals with real SQLite KPI counts, drag-and-drop multi-file uploader, search/filters/pagination, inline Blob preview modal, immutable version history, and audit log viewer.
