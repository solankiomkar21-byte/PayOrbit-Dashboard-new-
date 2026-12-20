# PAYORBIT — PHASE 4 SCHEMES, SOURCES & INTEGRATION LIMITATIONS

**Phase 4 Scope:** Government Schemes, Deterministic Eligibility Engine & Unified "Apply Through PayOrbit"

---

## 1. Authoritative Reference Sources & Licensing

| Scheme Category | Scheme | Authority | Portal URL | Provenance / Licensing | Integration Mode |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Export Incentive | **RoDTEP** | DGFT / CBIC (India) | `https://www.dgft.gov.in/` | `CURATED_DEMO_REFERENCE` (Public GoI policy reference) | `ASSISTED_PORTAL` (ICEGATE Shipping Bill + DGFT e-Scrip; DSC required) |
| Export Incentive | **Duty Drawback (DBK)** | Dept. of Revenue / CBIC | `https://www.icegate.gov.in/` | `CURATED_DEMO_REFERENCE` | `ASSISTED_PORTAL` (ICEGATE EDI Shipping Bill) |
| Import Duty Exemption | **Advance Authorisation** | DGFT (India) | `https://www.dgft.gov.in/` | `CURATED_DEMO_REFERENCE` | `ASSISTED_PORTAL` (DGFT ANF-4A; DSC/OTP required) |
| Import Capital Goods | **EPCG** | DGFT (India) | `https://www.dgft.gov.in/` | `CURATED_DEMO_REFERENCE` | `ASSISTED_PORTAL` (DGFT ANF-5A; DSC/OTP required) |
| MSME Export Promotion | **MSME IC / CBFTE Scheme** | Ministry of MSME | `https://my.msme.gov.in/` | `CURATED_DEMO_REFERENCE` | `ASSISTED_PORTAL` (MyMSME / IC portal via approved association/EPC) |
| State-Level Export | **State MSME Quality & Trade Fair Assistance** | State Industries Directorate | `https://www.dgft.gov.in/` | `CURATED_DEMO_REFERENCE` (Illustrative State Policy Model) | `MANUAL_OFFLINE` (District Industries Centre physical/regional filing) |
| Foreign Buyer Program | **Germany Clean-Tech Buyer Financing** | KfW / BMWK Reference | `https://data.europa.eu/` | `CURATED_DEMO_REFERENCE` (EU Open Data Ref) | `MANUAL_OFFLINE` (Overseas buyer-only in Germany) |
| Historical Fixture | **SEIS (Discontinued FY19–20)** | Legacy DGFT FTP | `https://www.dgft.gov.in/` | `EXPIRED` fixture (`effective_until: 2020-03-31`) | Inactive / Disabled |

---

## 2. Known Data Coverage & Integration Limitations

1. **No Public Unauthenticated Government Filing APIs:** India's `DGFT`, `ICEGATE`, and `MyMSME` filing systems enforce entity-level registration, Digital Signatures (DSC), and Aadhaar/OTP authentication. PayOrbit **does not** bypass authentication, scrape portals, or store DSC/portal passwords; instead, PayOrbit executes `ASSISTED_PORTAL` / `MANUAL_OFFLINE` preparation and captures explicit **`USER_REPORTED`** submission acknowledgements.
2. **Appendix 4R & All-Industry Drawback Rate Tables:** Subheading-level RoDTEP and Drawback percentage schedules vary dynamically by 8-digit `ITC-HS` code and cap notification. Where a verified statutory rate table has not been imported, PayOrbit **withholds benefit estimation** rather than guessing rates, unless the user explicitly inputs a verified percentage rate.
3. **Rule Verification Status:** Curated reference rules emit `REQUIRES_MANUAL_VERIFICATION`, `POTENTIALLY_ELIGIBLE_MISSING_INFO`, `INSUFFICIENT_DATA`, or `NOT_ELIGIBLE` cleanly with source links and non-guarantee disclaimers.
