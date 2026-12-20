# PAYORBIT — TRADE DOCUMENT DATA MODEL (MIGRATION `v7`)

Introduced by `server/trade/migrations/007_trade_document_vault.js` inside `trade_intel.sqlite`.

## Tables

1. **`trade_documents`** (Primary company-scoped vault record)
   - `id` (`TDOC-*`), `company_id` (FK -> `company_trade_profiles`), `document_title`, `document_type`, `category` (`IDENTITY_BUSINESS | IMPORT | EXPORT | BANKING_FINANCIAL`), `description`, `tags_json`, `trade_direction` (`IMPORT | EXPORT | BOTH`), `document_number`, `issuing_authority`, `country_iso2`, `issue_date`, `expiry_date`, `status` (10 standardized states defaulting to `UPLOADED`), `current_version_number`, `latest_version_id`, `related_product_id`, `related_order_id`, `related_shipment_id`, `linked_request_id`, `is_archived`, `archived_at`, `archived_by`, `created_by`, `created_at`, `updated_at`.
2. **`trade_document_versions`** (Immutable append-only versions)
   - `id` (`TVER-*`), `document_id` (FK -> `trade_documents`), `company_id`, `version_number` (`UNIQUE(document_id, version_number)`), `storage_key` (internal only), `original_filename`, `mime_type`, `file_size`, `sha256_hash`, `is_latest`, `change_note`, `uploaded_by`, `uploaded_by_name`, `uploaded_at`.
3. **`trade_document_links`** (Transaction / Entity linking)
   - `id`, `document_id` (FK -> `trade_documents`), `company_id`, `entity_type`, `entity_id`, `created_by`, `created_at` (`UNIQUE(document_id, entity_type, entity_id)`).
4. **`document_audit_events`** (Append-only audit log)
   - `id` (`DAUD-*`), `company_id`, `document_id`, `version_id`, `linked_entity_id`, `actor_user_id`, `actor_role`, `actor_name`, `action`, `previous_state`, `new_state`, `metadata_json`, `created_at`.
