# PAYORBIT — PHASE 5 COST ENGINE, MARKET COMPARISON & LIVE FX DOCUMENTATION

**Phase 5 Scope:** Import Landed Cost, Export Cost & Profitability, Market Comparison, Immutable Snapshots & Frankfurter v2 FX Integration

---

## 1. Foreign Exchange Sources & Rate Governance

| Source | Endpoint / Reference | Rate Types Supported | Cost & Licensing | Fallback / Limitations |
| :--- | :--- | :--- | :--- | :--- |
| **Frankfurter API v2** | `https://api.frankfurter.dev/v2/rate/{base}/{quote}`, `/v2/rates`, `/v2/providers/ecb/rate/...` | `AGGREGATED_REFERENCE_RATE`, `CENTRAL_BANK_REFERENCE_RATE`, `HISTORICAL_RATE` | **100% Free Open-Source Public API.** Zero API key required; server-side TTL caching (`60m`) prevents polling abuse. | Not an executable bank forex quote. On outage/timeout, PayOrbit serves last SQLite cached rate stamped **`OUTDATED`** with original `observationDate`, or prompts manual entry if uncached (`503`). |
| **RBI Archive & FBIL Benchmark (INR)** | `https://www.rbi.org.in/scripts/ReferenceRateArchive.aspx` & `https://www.fbil.org.in/` | Official Reference Disclosure | Free web archive/tables (No public real-time JSON API). RBI transferred active INR benchmark computation to **FBIL** effective **July 10, 2018**. | Surfaced inline inside PayOrbit FX Intelligence as official INR benchmark provenance links. |
| **User Bank Quote Override** | Inline Calculator Input (`bankRateOverride`) | `BANK_QUOTED_RATE` | Zero cost. | Displayed separately from Reference Rate; persisted inside immutable snapshots (`fx_rate_type`). |

---

## 2. Deterministic Calculation Formulas (`CALC_VERSION: 1.0.0`)

### A. Import Landed Cost (`tradeCostEngine.js`)
- **Customs Valuation (No Incoterm Double-Counting):**
  - `EXW / FOB / FCA`: `CIF = Invoice + Freight + Insurance + Includable Additions`
  - `CFR / CPT`: `CIF = Invoice + Insurance + Includable Additions` *(Freight NOT double-counted)*
  - `CIF / CIP / DDP`: `CIF = Invoice + Includable Additions` *(Freight & Insurance NOT double-counted)*
  - `United States (US)`: Dutiable value stays FOB-basis when international freight & insurance are itemized.
- **India Customs Tax Sequence (Integer Minor Units):**
  - `BCD = round_half_up(CIF × bcdRate)`
  - `SWS = round_half_up(BCD × swsRate)` *(Applied strictly on BCD)*
  - `IGST = round_half_up((CIF + BCD + SWS + ApplicableTradeMeasures) × igstRate)` *(Potentially recoverable ITC separated from economic cost)*
  - `Gross Landed Cost = Invoice + Buyer-Paid Freight/Ins + Total Customs Duties + Port Clearance + Other Expenses`
  - `Net Economic Cost = Gross Landed Cost - Recoverable IGST/VAT`

### B. Export Cost & Profitability (`tradeCostEngine.js`)
- `Total Transaction Cost = Manufacturing + Packaging + Inland + Docs + Bank Fees + Origin Other + (Freight if CFR/CIF/DDP) + (Ins if CIF/DDP) + (Dest Duty ONLY if DDP)`
- Buyer-side destination import duties are displayed separately and excluded from exporter margin under `EXW`/`FOB`/`CFR`/`CIF`.
- Potential RoDTEP / Drawback incentives are computed ONLY when explicitly verified and presented as a separate Adjusted Scenario.
