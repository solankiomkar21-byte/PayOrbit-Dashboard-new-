# PAYORBIT — PHASE 3 DATA SOURCE & LICENSING DOCUMENTATION

**Phase 3 Scope:** HS Code Intelligence, Global Tariff Engine & Trade Agreement Governance

---

## 1. Authoritative & Official Data Sources Evaluated

| Authority / Source | Endpoint / Retrieval Channel | Legal & Licensing Constraints | Cost & Commercial Policy | PayOrbit Implementation Status |
| :--- | :--- | :--- | :--- | :--- |
| **USITC (United States International Trade Commission)** | `https://hts.usitc.gov/reststop/api/details/sectionJSON` & `htsnoJSON/{hts_code}` | **Public Domain US Federal Data.** No Swagger/OpenAPI guarantee; automated heavy hammering can rate-limit. US tariffs only. | **Free** ($0 subscription). | Implemented explicit admin-triggered sync adapter (`server/trade/adapters/usitcHtsAdapter.js`) + provenance `OFFICIAL_PUBLIC_IMPORT`. |
| **DGFT / CBIC / ICEGATE (India)** | Public web lookup (`dgft.gov.in`, `icegate.gov.in`); Open APIs require entity registration & DSC. | Bulk portal scraping violates terms & IT Act / Customs rules. | **Public lookup free; Entity API onboarding gated.** | Curated non-live `CURATED_DEMO_REFERENCE` subset (`SRC-DEMO-DGFT`, `SRC-DEMO-CBIC`) explicitly flagged **`UNVERIFIED / DEMO`** until licensed/entity API onboarding. |
| **European Commission TARIC / CN** | `https://data.europa.eu/` & CIRCABC monthly/daily XML & Excel packages | **EU Open Data legal notice** (attribution required; complex XML ETL). Commercial REST wrappers (e.g., TariffNumber) charge beyond ~500 req/mo free tier. | **Official XML/Excel Free; Commercial wrappers paid.** | Curated reference EU duty + German VAT schedule (`SRC-DEMO-EUTARIC`, `UNVERIFIED / DEMO`); ready for batch EU XML parser ingestion. |
| **World Trade Organization (WTO)** | `https://apiportal.wto.org/` (Timeseries & MFN/Bound Tariffs REST JSON/CSV) | Requires free registered developer API key. | **100% Free.** | Curated WTO/CEPA benchmark subset (`SRC-DEMO-WTO`); compatible with `ingestTariffBundle`. |
| **World Customs Organization (WCO) & ITC MacMap** | WCO Trade Tools / ITC MAT | **Proprietary / Institutional Licenses Required.** Scraping prohibited; commercial redistribution barred without paid license. | **Paid / Restricted.** | Explicitly excluded from scraping or unauthorized bundling. |

---

## 2. Mandatory Governance Metadata Enforced Per Tariff Record
Every schedule returned by `/api/trade/intelligence/tariffs/lookup` carries:
- `sourceName`, `authority`, `sourceUrl`, `license`
- `nationalCode`, `nomenclature`, `components` (`duty_type`, `displayRate`, `rate_scaled`, `calculation_base`, `applicable`, `condition_note`)
- `effectiveFrom`, `effectiveUntil`, `effectiveWindow` (`WITHIN_EFFECTIVE_WINDOW` / `EXPIRED_FOR_DATE` / `NOT_YET_EFFECTIVE`)
- `retrievalTimestamp`, `verificationTimestamp`, `provenance`, `computedStatus` (`UNVERIFIED`, `EXPIRED`, `CURRENT`, `OUTDATED`, etc.), and `isLiveVerifiedGovernment` boolean.

---

## 3. Integer Tariff Rate Precision (`server/trade/utils/rateMath.js`)
Ad-valorem duty percentages are parsed and stored in scaled integers (`1% = 10000` micro-percent units, e.g., `7.50% -> 75000`, `18.00% -> 180000`) to eliminate binary floating-point rounding drift during component validation and aggregation.
