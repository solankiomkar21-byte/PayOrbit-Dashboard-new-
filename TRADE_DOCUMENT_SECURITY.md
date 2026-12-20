# PAYORBIT — TRADE DOCUMENT SECURITY SPECIFICATION (PHASE 6A)

## 1. Storage & Path Isolation
- Uploaded trade binaries reside strictly outside any public web root at `<dataDir>/secure_trade_vault/<companyId>/<uuid><ext>`.
- PayOrbit never exposes `storage_key` or filesystem paths in API JSON responses.
- Original client filenames are never used as disk paths and undergo traversal rejection (`..`, `/`, `\`) plus character sanitization (`sanitizeFilename`).
- `TradeDocumentStorage.resolveAuthorizedPath()` verifies normalized path containment (`resolved.startsWith(vaultDir + path.sep)`) before serving via `res.sendFile()` with `X-Content-Type-Options: nosniff` and `Cache-Control: private, no-store`.

## 2. Upload Validation & Duplicate Protection
- Supported formats: **PDF**, **JPG/JPEG**, **PNG**, **WEBP** (max `10 MB` per file).
- Enforces file-extension + declared MIME parity + binary magic-byte inspection (`%PDF-` + structure check, `FF D8 FF`, PNG 8-byte signature, `RIFF....WEBP`).
- Every version computes a cryptographic `SHA-256` hash (`sha256_hash`):
  - Duplicate active company files trigger `409 Conflict` unless explicitly overridden.
  - Uploading identical content as a replacement version on the same document is rejected (`409`).

## 3. Role-Based Access Control Matrix (Server-Side)
| Action | Customer | Bank Officer | Admin | Compliance Auditor |
| :--- | :--- | :--- | :--- | :--- |
| Upload / Replace Own Docs | Yes (Own company) | Denied (`403`) | Yes (Logged) | Denied (`403`) |
| View / Preview / Download | Own company only | Authorized bank companies only (`403` cross-bank) | Platform-wide | Platform-wide (Read-Only) |
| Edit Metadata / Archive | Own company only | Denied (`403`) | Yes (Logged) | Denied (`403`) |
| Status Transitions | Non-bank (`VERIFIED_BY_USER`, `PENDING_REVIEW`, `REQUIRES_CORRECTION`) | Bank review (`VERIFIED_BY_BANK`, `REQUIRES_CORRECTION`, `REJECTED`) | Yes | Denied (`403`) |

## 4. Known Storage Limitations (Prototype)
- At-rest disk encryption relies on underlying host OS filesystem/volume encryption (e.g., BitLocker / LUKS) in this prototype; application-layer envelope AES-GCM key management is not enabled without an external KMS.
