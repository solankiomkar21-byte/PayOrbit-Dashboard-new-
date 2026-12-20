# PAYORBIT — PHASE 5 FINAL INDEPENDENT AUDIT REPORT

**Audit Date:** 2026-12-16  
**Scope:** Independent verification of Phase 5 (Frankfurter v2 FX Intelligence, Import Landed Cost Calculator, Export Profitability Calculator, Scheme Adjustment Governance, Market Comparison Engine, Security/RBAC, and Legacy Regression) prior to Phase 6.  
**Audit Posture:** Read-only code inspection, live external API probing, independent integer arithmetic verification, isolated HTTP integration probes, and regression suite execution. No application code was modified during this audit.

---

## 1. Tests & Verification Performed

| Verification Area | Method & Target | Outcome |
| :--- | :--- | :--- |
| **Live Frankfurter API v2 Endpoints** | Direct HTTP `fetch` + `frankfurterFxAdapter.js` calls against `https://api.frankfurter.dev/v2/rate/USD/INR`, `/v2/rates?base=INR&quotes=USD,EUR,GBP,AED,JPY,CNY`, `/v2/providers/ecb/rate/USD/INR`, weekend query (`?date=2026-12-12`), and invalid currency (`USD/XYZ`) | **Partial Pass** (v2 parsing & weekend handling work; invalid currency returns misleading `503`; multi-rate helper unused; 7-decimal truncation observed) |
| **FX Outage, Stale Cache & Provider Collision** | Isolated `createApp()` + mocked `fetchFn` outage & TTL expiry tests + sequential Blended vs `&provider=ecb` historical lookup for `2026-12-10` | **Partial Fail** (Stale cache `OUTDATED` & uncached `503` pass; historical `provider=ecb` collides with cached Blended row) |
| **Import Landed Cost Math & Incoterms** | Isolated HTTP API & engine probes across `FOB`, `CFR`, `CIF`, `DDP`, multi-country (`IN`, `DE`, `AE`, `US`), `JPY -> INR` 0-decimal conversion, and conditional `ANTI_DUMPING_DUTY` | **Partial Fail** (Standard 2-decimal `IN`/`DE`/`AE`/`US` FOB/CFR/CIF exact to 1 minor unit; **CRITICAL 100x bug on `JPY`**, `DDP` duty double-count, and ADD flag leak found) |
| **Export Cost & Profitability Math** | Isolated HTTP API probes across `FOB`, `CIF`, `DDP` (`IN -> DE`, HS `620520`, `USD -> INR`), checking net contribution, margins, break-even selling price, buyer duty isolation & incentive separation | **Pass with Minor Note** (All `USD -> INR` math exact; break-even inverse lacks minor-unit delta scaling if `sellingCurrency = JPY`) |
| **Scheme Adjustment Governance** | Code inspection of `TradeCostService.js` + `TradeCostCalculatorsView.jsx` & HTTP snapshot inspection | **Partial Fail** (Backend tracks `eligibilityStatus` & limitation `note` separately from baseline, but Landed Cost UI omits `eligibilityStatus`, `note`, and explicit source label) |
| **Market Comparison Engine** | Isolated HTTP `POST /api/trade/costs/market-compare` (`IN -> US, AE, DE, GB`, HS `620520`) & UI inspection | **Fail on Metadata Completeness** (Missing/expired states work honestly without inventing data, but FX metadata, tariff `effectiveFrom`/`sourceUrl`, and insurance assumptions are absent) |
| **Security, 4-Role RBAC & Snapshot Immutability** | Live probes across `customer` (`comp-1`, `comp-2`), `bank_officer` (`bank-1`, `bank-2`), `auditor`, `admin`, unauthenticated callers, `PUT`/`PATCH` mutation attempts, and CSV export | **Pass** |
| **Full Automated Test Suite & Vite Build** | Executed `npm test` and `npm run build` | **Pass** (`25/25` tests passing in `2853.68ms`; Vite production build `496` modules in `3.72s`) |
| **Legacy Banking & `db.json` Preservation** | Verified `server/data/db.json` structure and Phase 1–5 regression suite | **Pass** (`schemaVersion: 5`, all legacy entities intact) |

---

## 2. Independently Verified Calculations

All non-JPY 2-decimal fixtures below were checked independently by hand in integer minor units (paise/cents) against live API outputs:

### A. Import Landed Cost — India (`JP -> IN`, HS `844839`, Qty `10`, USD `10,000.00` + Freight USD `800.00` + Insurance USD `150.00` + Port INR `12,000.00`, Manual Bank FX `85.00`)
Formula verified: `BCD = 7.50% of CIF`, `SWS = 10.00% of BCD`, `IGST = 18.00% of (CIF + BCD + SWS)`.

| Incoterm | Independent CIF (Paise) | Engine CIF | BCD (`7.5%`) | SWS (`10%` of BCD) | IGST (`18%` of CIF+BCD+SWS) | Gross Landed (Incl. Out-of-Pocket Fr/Ins + Port) | Net Economic (Ex-Recoverable IGST) | Match? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`FOB`** | `(10000+800+150)*85*100 = 93,075,000` | `93,075,000` | `6,980,625` | `698,063` (half-up `.25 -> 698,063`) | `18,135,664` (`100,753,688 * 0.18`) | `120,089,352` (`INR 1,200,893.52`) | `101,953,688` (`INR 1,019,536.88`) | **EXACT** |
| **`CFR`** | `(10000+150)*85*100 = 86,275,000` *(Freight NOT doubled)* | `86,275,000` | `6,470,625` | `647,063` | `16,810,684` (`93,392,688 * 0.18`) | `111,403,372` (`INR 1,114,033.72`) | `94,592,688` (`INR 945,926.88`) | **EXACT** |
| **`CIF`** | `10000*85*100 = 85,000,000` *(Fr & Ins NOT doubled)* | `85,000,000` | `6,375,000` | `637,500` | `16,562,250` (`92,012,500 * 0.18`) | `109,774,750` (`INR 1,097,747.50`) | `93,212,500` (`INR 932,125.00`) | **EXACT** |
| **`DDP`** | `85,000,000` | `85,000,000` | `6,375,000` *(Defect)* | `637,500` *(Defect)* | `16,562,250` *(Defect)* | `109,774,750` *(Double-counts seller duty)* | `93,212,500` | **DEFECT** (See Sec. 6) |

### B. Multi-Country Duty & Valuation Rules (`FOB`)
1. **Germany (`IN -> DE`, HS `620520`, EUR `20,000.00` + Fr `1,450.00` + Ins `50.00` + Port `200.00`):**
   - `CIF = 21,500.00 EUR` (`2,150,000`) -> `EU Duty (12%) = 2,580.00` (`258,000`) -> `VAT (19% of 24,080.00) = 4,575.20` (`457,520`) -> `Gross = 28,855.20` (`2,885,520`), `Net Economic (Ex-VAT) = 24,280.00` (`2,428,000`). **EXACT.**
2. **UAE (`IN -> AE`, HS `620520`, USD `20,000.00` + Fr `850.00`):**
   - `CIF = 20,850.00 USD` (`2,085,000`) -> `GCC MFN (5%) = 1,042.50` (`104,250`) -> `UAE VAT (5% of 21,892.50) = 1,094.63` (`109,463`, half-up `.625`) -> `Gross = 22,987.13` (`2,298,713`), `Net Economic = 21,892.50` (`2,189,250`). **EXACT.**
3. **United States (`IN -> US`, HS `854231`, USD `10,000.00` + Fr `1,200.00` + Ins `100.00` + Port `250.00`):**
   - `US Dutiable Value = 10,000.00 USD` (`1,000,000` — itemized international freight & insurance properly excluded from US Customs Value), `BCD (0%) = 0`, `Gross Landed = 11,550.00 USD` (`1,155,000`). **EXACT.**

### C. Export Cost & Profitability (`IN -> DE`, HS `620520`, Selling USD `15,000.00` @ FX `85.00` = `INR 1,275,000.00`, Product+Origin Cost = `INR 836,000.00`, Freight `65,000`, Ins `12,000`, User Incentive `2.10%` = `INR 26,775.00`)
- **`FOB`:** Total Cost = `836,000.00 INR` (`freight & ins & buyer duties excluded`), Net Contribution = `439,000.00 INR` (`34.43%`), Break-Even = `836,000 / 85 = USD 9,835.29` (`983,529 cents`), Buyer Duty = `INR 449,945.60` (`44,994,560 paise`, computed separately). Separate Incentive = `INR 26,775.00` (`2,677,500 paise`). **EXACT.**
- **`CIF`:** Adds Seller Freight (`65,000`) + Insurance (`12,000`) -> Total Cost = `913,000.00 INR`, Net Contribution = `362,000.00 INR` (`28.39%`), Break-Even = `USD 10,741.18` (`1,074,118 cents`). Buyer Duty (`INR 424,320.00`) stays excluded. **EXACT.**
- **`DDP`:** Includes Buyer Destination Duty (`INR 424,320.00`) in Exporter Cost -> Total Cost = `1,337,320.00 INR`, Net Contribution = `-62,320.00 INR` (`-4.89%`), Break-Even = `USD 15,733.18` (`1,573,318 cents`). **EXACT.**

---

## 3. Failed or Incomplete Checks

1. **Zero-Decimal Currency (`JPY -> INR`) Landed Cost — FAILED (`CRITICAL`):**
   - **Input:** `1,000,000 JPY` product + `100,000 JPY` freight @ `0.5800 INR/JPY` (`FOB`, `JP -> IN`).
   - **Expected:** `invoiceValueDest = INR 580,000.00` (`58,000,000` paise), `freight = INR 58,000.00` (`5,800,000` paise), `CIF = INR 638,000.00` (`63,800,000` paise).
   - **Observed (`AUDIT_JPY_LANDED`):** `invoiceValueMinor = 5,800,000,000` (**`INR 58,000,000.00` — 100x inflated!**), `freightOutOfPocketMinor = 5,800,000` (`INR 58,000.00`), `customsAssessableValueMinor = 5,805,800,000`.
   - **Root Cause:** `TradeCostService._parseMinor` delegates to `parseMoneyToMinor` in `server/validators.js`, which unconditionally multiplies integer strings by `100` (assuming 2 decimal places even for 0-decimal `JPY`). `FxIntelligenceService.convertAmount` then reads `currencies.minor_units = 0` for `JPY` and scales `amountMinor` by `10^(2-0) = 100` a second time, producing a **100x inflation** on `productValue` (and `sellingPrice` in Export Profitability), while `conv(freightMinor)` in `TradeCostService.js:103-106` skips `minor_units` conversion altogether.
2. **Historical FX Provider Cache Collision — FAILED (`HIGH`):**
   - Querying `/api/trade/fx/rate?base=USD&quote=INR&date=2026-12-10` followed by `&provider=ecb` on the same date returns the cached `Frankfurter v2 (Blended Official Sources)` observation (`92.54`, `isCached: true`) instead of fetching ECB (`92.00` series). Root cause: `FxIntelligenceService.js:132-137` omits `provider` from the `SELECT ... FROM fx_rate_history` lookup predicate.
3. **Unsupported Currency Error Classification — INCOMPLETE (`MEDIUM`):**
   - Live Frankfurter v2 returns `HTTP 422 {"status":422,"message":"invalid currency: XYZ"}` for `USD/XYZ`. `frankfurterFxAdapter.js:69` maps `422 -> 502`, and `FxIntelligenceService.js:308` catches all errors and returns `HTTP 503` stating `"external Frankfurter v2 unreachable"`, obscuring an invalid/unsupported currency code as a network outage.
4. **Conditional Trade Measures (`ADD / CVD / Safeguard`) Guardrail — FAILED (`MEDIUM`):**
   - Calling `calculateImportLandedCost` with `includeConditionalTradeMeasures: false` and a seeded/imported `ANTI_DUMPING_DUTY` component having `is_applicable: 1` and `rate_scaled: 200000` (`20%`) **still applied `ADD` (`200,000` minor units)** because `tradeCostEngine.js:116` uses `(!isTradeMeasure || includeConditionalTradeMeasures || comp.rate_scaled > 0)`.
5. **Market Comparison Metadata Completeness — INCOMPLETE (`HIGH`):**
   - `compareMarkets()` (`TradeCostService.js:347-441`) does not record or resolve **FX source / observation date / rate type** on market rows, omits tariff **`effectiveFrom`** and **`sourceUrl`**, omits **insurance assumptions**, forces `incoterm = 'FOB'` whenever `freight` is supplied even if `CIF` was requested (`line 396`), and divides `freightMinor / 100` (`line 417`) assuming 2 minor units. In addition, `TradeCostCalculatorsView.jsx` does not render `sourceName` or `effectiveUntil` inside the Market Comparison table.
6. **Scheme Adjustment UI Provenance Display — INCOMPLETE (`HIGH`):**
   - In the Import Landed Cost UI (`TradeCostCalculatorsView.jsx:388-396`), `schemeScenario` renders only `schemeName`, `potentialDutySavedMinor`, and `adjustedScenarioGrossMinor`, omitting `eligibilityStatus` (`REQUIRES_MANUAL_VERIFICATION`), assumptions/eligibility limitations (`note`), and explicit `source` (`User-Entered Exemption %`). Also `TradeCostService.js:128` computes `schemeBenefitSavedPct` against invoice value (`invDestMinor`) rather than duty base/total duties without stating that basis in the UI.

---

## 4. Data-Source Limitations

1. **Frankfurter v2 Reference Rates (`https://api.frankfurter.dev/v2`):**
   - Verified live schemas: `/v2/rate/USD/INR` -> `{"date":"2026-12-16","base":"USD","quote":"INR","rate":91.96}`; `/v2/rates?base=INR&quotes=USD,EUR,GBP,AED,JPY,CNY` -> array of flat `{date, base, quote, rate}` objects including `AED` (`0.039936`) and `CNY` (`0.072786`); `/v2/providers/ecb/rate/USD/INR` -> `2026-12-15` ECB feed (`92.0`).
   - Weekend behavior verified: `/v2/rate/USD/INR?date=2026-12-12` returns `2026-12-12` (`92.44`) on blended feed, whereas `/v2/providers/ecb/rate/USD/INR?date=2026-12-12` rolls back to Friday `2026-12-11` (`92.43`); `/v2/providers/ecb/rate/INR/AED` returns `404 not found` because ECB does not publish `AED`.
   - Rates remain strictly non-executable central-bank / aggregated reference rates, properly distinguished from `retrievalTimestamp` and user-entered `BANK_QUOTED_RATE` (`fxInfo.disclaimer` and `LiveFxPanel.jsx` UI).
   - Multi-currency endpoint helper `fetchFrankfurterV2MultiRates` exists in `frankfurterFxAdapter.js` but is unused by `FxIntelligenceService.js`.
   - `parseFxRateToMicro` (`rateMath.js:24`) truncates rates beyond 6 decimals (e.g., `INR/GBP = 0.0084653` -> `8465` micro-units) instead of rounding half-up.
2. **RBI Archive & FBIL Reference:**
   - RBI (`https://www.rbi.org.in/scripts/ReferenceRateArchive.aspx`) ceased daily reference-rate publishing after July 2018; FBIL (`https://www.fbil.org.in/`) administers active INR benchmarks without an unauthenticated public JSON API. Both constraints are accurately disclosed.
3. **Tariff Schedules & Freight Quotes:**
   - All tariff schedules in `trade_intel.sqlite` remain `CURATED_DEMO_REFERENCE` (`isLiveVerifiedGovernment: false`). `US 620520` is intentionally expired (`2025-12-31`, `TARIFF_OUTSIDE_EFFECTIVE_DATE`), and `GB 620520` has no tariff schedule (`TARIFF_DATA_UNAVAILABLE`). No freight rates are fabricated.

---

## 5. Security & Regression Findings

1. **Cross-Company Isolation (`PASS`):** `demo.exporter2@payorbit.test` (`comp-2`) received `403` attempting calculations or listing snapshots for `comp-1`, `0` results on `/snapshots/compare?ids=<comp-1-id>`, and `404` on CSV export for `comp-1`.
2. **Bank Officer Scoping (`PASS`):** `demo.officer@payorbit.test` (`bank-1`, serving `comp-1`) can read `comp-1` calculation metrics (`200`) but is strictly blocked (`403`) from saving snapshots (`saveSnapshot: true`). `demo.officer2@payorbit.test` (`bank-2`, serving `comp-2`) received `403` on both `comp-1` and `comp-3`.
3. **Compliance Auditor Read-Only (`PASS`):** `auditor` (`demo.auditor@payorbit.test`) has platform-wide read visibility (`200` on stateless calculations and `GET /snapshots`) and is blocked (`403`) on `saveSnapshot: true` and all `PUT`/`PATCH` snapshot routes.
4. **Admin & Snapshot Immutability (`PASS`):** `PUT` and `PATCH` on `/api/trade/costs/snapshots/:id` return `403 IMMUTABLE_CALCULATION_SNAPSHOT` for all roles (`customer`, `auditor`, `admin`). Snapshot CSV export runs through `toCsv` formula-injection neutralization.
5. **Regression & Legacy DB (`PASS`):** `npm test` ran **25/25 passing** (`0` fail, `0` skipped, `2853.68ms`); `npm run build` compiled **496 modules** cleanly (`3.72s`); `server/data/db.json` remains unchanged at `schemaVersion: 5` (`9` users, `3` companies, `2` banks, `7` requests, `8` transactions, `3` payouts, `3` virtualAccounts, `2` riskFlags), and existing `/api/fx/rates` stays intact.

---

## 6. Consolidated Critical & Non-Critical Issues

### Critical Issues
1. **`C-01` — 100x Overvaluation Bug for Zero-Decimal Currencies (`JPY`)** (`TradeCostService.js:39-48, 96-106`, `tradeCostEngine.js:331-332`): `parseMoneyToMinor` hardcodes `* 100` for decimal parsing while `FxIntelligenceService.convertAmount` applies `10^(toMinorUnits - fromMinorUnits)` (`* 100` again for `JPY -> INR`), and `conv()` / `breakEvenSellingCurrencyMinor` omit minor-unit scaling entirely.

### High Issues
2. **`H-01` — Market Comparison Lacks FX, Tariff Start/Source URL, and Insurance Metadata** (`TradeCostService.js:347-441`, `TradeCostCalculatorsView.jsx:579-624`): Missing per-market FX provenance/observation date, `effectiveFrom`, `sourceUrl`, and insurance assumptions; overwrites requested `incoterm` to `'FOB'` when freight is given.
3. **`H-02` — Scheme Scenario UI Hides Eligibility Status, Source & Limitations** (`TradeCostCalculatorsView.jsx:388-396`, `TradeCostService.js:124-130`): Landed Cost UI hides `eligibilityStatus: REQUIRES_MANUAL_VERIFICATION`, limitation `note`, and explicit user-entered source label; `schemeBenefitSavedPct` applies against invoice value rather than customs duty without clear formula disclosure.
4. **`H-03` — FX Historical Provider Collision (`provider=ecb` returns cached Blended row)** (`FxIntelligenceService.js:132-137`): `fx_rate_history` lookup ignores `provider`, serving blended rates when `ecb` is explicitly requested for the same date.

### Medium / Non-Critical Issues
5. **`M-01` — Conditional ADD/CVD/Safeguard Flag Bypass** (`tradeCostEngine.js:116`): `|| comp.rate_scaled > 0` activates conditional trade measures even when `includeConditionalTradeMeasures` is `false`.
6. **`M-02` — `DDP` Import Landed Cost Duty Double-Counting** (`tradeCostEngine.js:61-100, 188-200`): `DDP` skips freight/insurance in CIF but still adds destination BCD+SWS+IGST onto the buyer's landed total despite `sellerPaysDestDuty: true`.
7. **`M-03` — Unsupported Currency Error Misclassified as `503`** (`frankfurterFxAdapter.js:69`, `FxIntelligenceService.js:308`): Upstream `HTTP 422` (`invalid currency`) propagates as `HTTP 503` `"external Frankfurter v2 unreachable"`.
8. **`M-04` — Minor Calculation & Precision Gaps**: `SPECIFIC_PER_UNIT` (`tradeCostEngine.js:151`) has no currency check; `parseFxRateToMicro` (`rateMath.js:24`) truncates past 6 decimals instead of rounding; `fetchFrankfurterV2MultiRates` is unused; `Market Comparison` (`TradeCostService.js:417`) and `Export Profitability` UI (`TradeCostCalculatorsView.jsx:504,511`) hardcode 2-decimal formatting (`minorUnits = 2`).

---

## 7. Final GO / NO-GO Recommendation for Phase 6

### Recommendation: **NO-GO for Phase 6 until Critical (`C-01`) and High (`H-01`, `H-02`, `H-03`) Defects Are Remediated**

**Rationale:**  
While Phase 5's architecture, RBAC isolation, snapshot immutability, Frankfurter v2 live integration, non-`JPY` 2-decimal landed cost/export math, and Phases 1–5 regression stability are solid (`25/25` tests passing), allowing a **100x currency calculation defect on `JPY` (`C-01`)** or **incomplete market/scheme governance attribution (`H-01`, `H-02`)** and **FX provider cache collision (`H-03`)** into Phase 6 Trade Operations (Purchase Orders, Invoices, Trade Finance) would propagate wrong financial totals into downstream operational records.

**Recommended Next Step:** Approve a focused Phase 5 remediation patch addressing `C-01`, `H-01`, `H-02`, `H-03`, and `M-01`/`M-02`/`M-03`, re-run `npm test` + `npm run build` + `JPY` / `Market Compare` / `ECB` verification, and then proceed cleanly to Phase 6.
