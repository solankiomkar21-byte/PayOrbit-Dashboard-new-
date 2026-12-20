# PAYORBIT — DATA SOURCE STRATEGY & GOVERNANCE (PHASE 0)

**Purpose:** Define realistic, lawful, maintainable external data integration and freshness governance for PayOrbit GTOS without fabricating live APIs or scraping restricted government systems.

---

## 1. Source Adapter Pattern & Governance Rules

All external feeds must implement a common `TradeDataSourceAdapter` contract in `server/adapters/`:
- `fetchSnapshot(params)` -> Normalized staging payload + raw checksum.
- `validateSchema(payload)` -> Reject malformed feeds before overwriting current verified records.
- `syncMetadata` -> Persisted to `data_sources` & `data_import_jobs` (`sourceName`, `authority`, `licenseType`, `accessMode`, `lastSuccessfulSync`, `lastFailedSync`, `effectiveFrom`, `effectiveUntil`, `verificationStatus`).

### Mandatory Data Freshness States
Every tariff line, scheme, regulation, FTA rule, and FX rate carries a lifecycle state:
`CURRENT` | `SCHEDULED` | `EXPIRING_SOON` | `EXPIRED` | `SUPERSEDED` | `UNVERIFIED` | `OUTDATED` | `UNAVAILABLE`.
- **Rule:** If a tariff or scheme record is `EXPIRED` or `OUTDATED`, calculations must **surface an explicit staleness banner**, display `lastVerifiedDate`, and prevent silent presentation as live statutory truth.

---

## 2. Official & Commercial Data Source Assessment Matrix

| Domain | Source / Provider | Access Method & Availability | Licensing & Legal Constraints | Cost Classification | PayOrbit Prototype / MVP Strategy |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **India HS & Trade Policy** | **DGFT (ITC-HS / FTP / Schemes)** | Public web lookup portal (`dgft.gov.in`); secure e-Platform APIs (IEC/EODC/authorizations) require registered entity, OTP/DSC. | Public GoI policy text (NDSAP framework); bulk scraping violates portal terms. | **Public web search free; Entity API onboarding gated** | Curate structured verified demo/reference subset with citation URLs & `lastVerified` date; support admin CSV/JSON import of official DGFT notifications. |
| **India Customs & Tariffs** | **CBIC / ICEGATE** | Public tariff notifications & routine Customs FX schedules; ICEGATE JSON Open APIs (`BE_CACHE01`, `SB_CACHE01`, SCMTR) require entity registration & DSC. | Restricted to registered IEC holders/customs brokers for transactional filings; unauthorized automation prohibited under IT Act / Customs rules. | **Portal free; ICEGATE entity integration gated** | Use CBIC notification-referenced sample tariff schedules (`UNVERIFIED_PROTOTYPE` / `CURATED_SAMPLE` tags clearly shown) until entity onboarding or commercial tariff wrapper is licensed. |
| **India KYC / GSTIN / IEC Verification** | **GSTN / DGFT via Aggregators (Surepass, Perfios, GSTZen, Signzy, IDfy)** | Commercial REST APIs wrapping official entity checks. | Authorized KYC API contracts required; no scraping. | **Paid / Metered:** Free sandbox trial (10–75 credits); ~₹0.60–₹1.50/GSTIN lookup; ~₹1.00–₹3.00/IEC lookup. | **Optional Production Connector** behind adapter toggle; offline syntax/checksum + Admin manual verification in MVP. |
| **US Tariffs** | **USITC Harmonized Tariff Schedule (HTS)** | Official open downloads in **CSV, XLSX, JSON** (`hts.usitc.gov`); **DataWeb API** requires free Login.gov token. | Public domain US federal data; free programmatic use for DataWeb. | **Free (Official files & DataWeb)** | **Primary Recommended Free Live Tariff Source** for US destination calculations via scheduled USITC JSON/CSV ingestion job. |
| **EU Tariffs** | **European Commission TARIC / CIRCABC** | Monthly full extracts + daily delta files (XML/Excel) on `data.europa.eu` / CIRCABC; commercial REST wrappers (`TariffNumber`, `HS Ping`). | EU Open Data legal notice permits reuse with attribution; raw XML parsing is complex. | **Official XML/Excel Free; Commercial REST wrappers Freemium (~500 req/mo free, paid tiers above)** | Ingest official EU TARIC/CN open extract snapshots into `trade_intel.sqlite` asynchronously rather than paying per-lookup API fees early. |
| **Multilateral Tariffs & Trade Flows** | **WTO API Portal & UN Comtrade+** | **WTO Developer Portal (`apiportal.wto.org`)**: JSON/CSV Timeseries & MFN/Bound tariff API. **UN Comtrade+**: Public preview (500 rows) + free registered tier (500 calls/day, 100k rows/req). | Free registered API key required for WTO & Comtrade standard tiers; attribution required. | **Free (WTO 100% free; Comtrade free tier up to 500 calls/day; Paid enterprise bulk plans)** | **Recommended Phase 3/4 Integration** for global 6-digit MFN tariff benchmarks and market demand indicators. |
| **Legacy Harmonized Tariffs** | **World Bank WITS (UNCTAD TRAINS)** | SDMX / REST XML/JSON API. | Open World Bank data terms for core series; UNCTAD/WTO dataset terms vary. | **Free API (subject to data provider terms)** | Secondary reference adapter for historical MFN/preferential 6-digit comparisons. |
| **Core HS Nomenclature Text** | **World Customs Organization (WCO)** | WCO Trade Tools portal. | **Proprietary WCO IP.** Bulk commercial redistribution of full WCO text & explanatory notes requires paid license. | **Paid / Commercial License** | **Do not redistribute WCO proprietary notes.** Store national public domain schedules (USITC, EU CN, public national descriptions) + concise PayOrbit internal metadata. |
| **Market Access & NTM Benchmarks** | **ITC Trade Map & MacMap** | Web tools (free for developing countries/academic fair use); bulk APIs (`MAT Data Products`) require institutional license. | Scraping strictly prohibited; commercial API requires agreement. | **Paid / Institutional Agreement** | Do not scrape. Show deep links to ITC MacMap for manual officer verification where national open tariff API is absent. |
| **Live FX Intelligence** | **Frankfurter API (ECB), ExchangeRate-API, Open Exchange Rates** | REST JSON APIs. (Note: **RBI** publishes daily INR reference rates via static tables/press releases without a public high-SLA JSON API). | Frankfurter is free/open-source (no key, fair use, daily ECB updates); commercial APIs require key & paid SLA for real-time/multi-base. | **Frankfurter Free; Open Exchange Rates ~$12–$97/mo; ExchangeRate-API ~$15–$100+/mo** | **Recommended Dual Strategy:** Server-side cached **Frankfurter (ECB)** adapter (hourly/daily TTL in SQLite `fx_rates` + `fx_rate_history`) with automatic fallback to `INDICATIVE / DEMO RATES` and explicit source/timestamp badges (`ECB via Frankfurter` vs `SIMULATED FALLBACK`). |
| **Sanctions & AML Screening** | **OFAC SDN / OpenSanctions** | Official US **OFAC** lists are free public-domain XML/CSV downloads; **OpenSanctions** provides unified JSON/entity graph (`Yente`). | OFAC is public domain; OpenSanctions is CC-BY-NC for non-commercial only — **commercial fintech use requires paid credits/bulk license**. | **OFAC Direct Free; OpenSanctions Paid for commercial compliance** | Ingest official public OFAC XML/CSV for free demo/screening baseline; pluggable `OpenSanctionsAdapter` if commercial license is procured. |
| **Container / Shipment Tracking** | **ShipsGo / Maersk API** | Carrier/aggregator webhooks & REST APIs. | Commercial developer terms; per-container charges. | **Paid:** ShipsGo 1 credit/container + ~$500 infra fee at >2,000 shipments/yr (free/low tiers under 100/yr); Maersk EDI/API enterprise terms. | Implement manual + webhook-ready Shipment Milestone Tracker in MVP; defer paid carrier APIs behind optional adapter config. |
| **OCR & Generative AI (Optional)** | **Local OCR (`tesseract`/PDF parser) + Optional LLM API** | Local CLI/library vs. metered LLM tokens. | Customer uploaded PII/invoice protection; explicit opt-in required. | **Local OCR Free; LLM APIs Paid per token** | Keep all core calculators 100% deterministic (`\$0` AI token cost). Optional opt-in extraction fallback only. |

---

## 3. Caching, Rate-Limiting & Graceful Degradation Rules

1. **Zero UI-Render External Calls:** React components only call PayOrbit backend `/api/trade/*` and `/api/fx/*` endpoints. Backend reads cached SQLite tables and triggers background/TTL refresh.
2. **Stale-While-Revalidate:** If an external FX or USITC/WTO fetch fails or hits a rate limit, serve the latest cached record stamped with `rateStatus: 'OUTDATED'` or `'SIMULATED_FALLBACK'` and exact `fetchedAt` timestamp—never fail silent or fabricate live freshness.
3. **Immutable Calculation Snapshots:** Once a user saves a Landed Cost calculation or attaches it to a `PO-REQ-*` banking request, store all input assumptions, FX rate, tariff lines, and effective dates inside `trade_calculations` so later tariff updates never retroactively alter past deal economics.
