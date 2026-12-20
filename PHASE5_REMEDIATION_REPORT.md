# PAYORBIT — PHASE 5 DEFECT REMEDIATION REPORT

**Date:** 2026-12-16  
**Scope:** Authorized remediation of `C-01`, `H-01`, `H-02`, `H-03`, and `M-01`–`M-04` identified in `PHASE5_FINAL_AUDIT.md`.  
**Constraint Compliance:** Existing banking functionality and `db.json` (`schemaVersion: 5`) preserved; no paid APIs activated; no fabricated tariff or freight data introduced; Phase 6 has NOT started.

---

## 1. Defects Remediated, Root Causes, Fixes & Before/After Examples

### `C-01` (Critical) — Currency Minor-Unit Handling (`JPY`, `KWD`, `USD`, `INR`)
- **Original Defect:** `JPY -> INR` Landed Cost inflated `productValue` (`1,000,000 JPY @ 0.5800`) 100x to `INR 58,000,000.00` while converting freight (`100,000 JPY`) to `INR 58,000.00`; Export `breakEvenSellingCurrencyMinor` lacked minor-unit scaling; 3-decimal currencies (`KWD`) were unsupported and UI hard-coded `2` decimal places. Manual bank quote overrides also failed on uncached currency pairs during external FX outages.
- **Root Cause:** `TradeCostService._parseMinor` delegated to `parseMoneyToMinor` (which assumed `2` decimal places unconditionally), `convertAmount` applied `10^(toMinor - fromMinor)` (`100x` again), `conv()` in `TradeCostService.js` used JS floating-point math without `minor_units` adjustment, and `invertMinorWithFxMicro` did not exist.
- **Fix Implemented:**
  - Added currency-aware `DEFAULT_CURRENCY_MINOR_UNITS`, `getDefaultMinorUnits()`, `parseAmountToMinorUnits(value, minorUnits)`, `formatMinorUnitsForCurrency()`, and exact BigInt `invertMinorWithFxMicro(costMinor, fxMicro, costMinorUnits, sellMinorUnits)` in `server/trade/utils/rateMath.js`.
  - Seeded `KWD` (`minor_units = 3`) in `FxIntelligenceService.ensureCurrencySeeded()` and exposed `KWD` in `TradeCostCalculatorsView.jsx` and `LiveFxPanel.jsx` with currency-aware formatting (`0` decimals `JPY`, `3` decimals `KWD`, `2` decimals standard).
  - Updated `FxIntelligenceService.getReferenceRate` & `convertAmount` so user-supplied `bankRateOverride` still succeeds cleanly even if live Frankfurter v2 is unreachable for an uncached pair.
- **Before / After Example (`JPY -> INR`, `1,000,000 JPY` product + `100,000 JPY` freight @ `0.5800`, `JP -> IN` HS `844839`):**
  - **Before:** `invoiceValueDest = INR 58,000,000.00` (`5,800,000,000` paise), `freight = INR 58,000.00` (`5,800,000` paise) — 100x overvaluation & intra-invoice mismatch.
  - **After:** `invoiceValueDest = INR 580,000.00` (`58,000,000` paise), `freight = INR 58,000.00` (`5,800,000` paise), `CIF = INR 638,000.00`, `BCD 7.5% = INR 47,850.00`, `SWS 10% = INR 4,785.00`, `IGST 18% = INR 124,314.30`, `Gross Landed = INR 814,949.30` (`81,494,930` paise).
- **Additional Verified Currency Pairs:**
  - `KWD -> INR`: `1,000.500 KWD + 50.250 KWD freight @ 280.00` -> `CIF = INR 294,210.00` -> `Gross Landed = INR 375,809.15` (`37,580,915` paise).
  - `INR -> KWD`: `1,000.000 KWD @ 280.00` sale, `INR 210,000.00` cost -> `Break-Even = KWD 750.000` (`750,000` fils).
  - `INR -> JPY`: `1,000,000 JPY @ 0.5800` sale, `INR 435,000.00` cost -> `Break-Even = JPY 750,000` (`750,000` yen).

### `H-01` (High) — Market Comparison Metadata & Incoterm Fidelity
- **Original Defect:** `compareMarkets()` dropped FX provenance/observation dates, tariff `effectiveFrom` and `sourceUrl`, and insurance assumptions; forced `incoterm = 'FOB'` when freight was supplied; formatted freight via `/ 100`; UI omitted tariff validity dates and source names.
- **Root Cause:** Incomplete field projection in `TradeCostService.compareMarkets` and hardcoded table formatting in `TradeCostCalculatorsView.jsx`.
- **Fix Implemented:** Attaches `fxInfo` (`baseCurrency`, `quoteCurrency`, `rateFormatted`, `rateType`, `provider`, `sourceUrl`, `observationDate`, `freshnessStatus`), tariff `sourceName`, `sourceUrl`, `effectiveFrom`, `effectiveUntil`, explicit `insuranceStatus` disclosures, converted local-currency buyer landed equivalents (`estimatedBuyerLandedDestMinor`), respects selected `incoterm`, uses currency-aware `formatMinorUnitsForCurrency`, and renders all metadata columns cleanly in the UI.
- **Before / After (`IN -> DE` HS `620520`, `CIF`, `USD 20,000` + Freight `USD 1,450`):**
  - **Before:** Forced `incoterm = FOB`, computed `USD 28,588.56`, no FX provider/observation date, no `effectiveFrom` or insurance assumption shown.
  - **After:** Preserves `CIF` (no double-counted freight/insurance in CIF), computes `USD 26,656.00` (`≈ EUR 24,801.54`), and displays `Frankfurter v2 (Blended Official Sources) · Obs 2026-12-16`, `EU_CN_TARIC · European Commission TARIC / CN Reference Subset (DEMO)`, `Valid: 2026-01-01 → 2026-12-31`, and `Insurance quote not supplied (assumed zero; policy depends on Incoterm)`.

### `H-02` (High) — Scheme Adjustment Governance & Calculation Base
- **Original Defect:** Scheme percentage was multiplied against invoice value (`invDestMinor`) rather than customs duties, and the Import Landed Cost UI omitted `eligibilityStatus`, provenance `source`, formula, and eligibility limitations.
- **Root Cause:** `TradeCostService.runImportLandedCost` pre-computed `(invDestMinor * sScaled) / 1e6` before calling the engine, and `TradeCostCalculatorsView.jsx` omitted governance metadata.
- **Fix Implemented:** Moved scheme percentage calculation into `calculateImportLandedCost` (`tradeCostEngine.js`) strictly against `eligibleDutyBaseMinor = nonRecoverableDutiesMinor` (BCD + SWS + trade measures), attaching `source: 'User-Entered Assumption (Not Government-Approved)'`, `verificationStatus: 'REQUIRES_MANUAL_VERIFICATION'`, `isGovernmentApproved: false`, `formula`, `assumptions`, and `eligibilityLimitations`, and rendered all of them in both Import Landed Cost and Export Profitability UI cards (plus fixed the Landed Cost footer label to show `bankQuote?.rateFormatted` when a manual bank quote is active).
- **Before / After (`USD 10,000 @ 85.00 FOB`, `BCD+SWS = INR 76,786.88`, User Exemption `7.50%`):**
  - **Before:** `7.50% × INR 850,000.00 (Invoice) = INR 63,750.00` saved, with status and limitations hidden in UI.
  - **After:** `7.50% × Eligible Non-Recoverable Customs Duties (INR 76,786.88) = INR 5,759.02` saved (`Adjusted Scenario: INR 1,195,134.50`), explicitly badged `REQUIRES_MANUAL_VERIFICATION` and `"User-Entered Assumption (Not Government-Approved)"`.

### `H-03` (High) — Historical FX Provider Cache Collision
- **Original Defect:** Historical `fx_rate_history` queries ignored `provider`, returning a cached Blended observation when `&provider=ecb` was requested for the same date.
- **Root Cause:** `FxIntelligenceService.getReferenceRate` SQL predicate omitted `AND provider = ?`.
- **Fix Implemented:** Added `resolveProviderDisplayName(provider)` filter (`AND provider = ?`) in the historical cache query so Blended and ECB observations coexist independently under `(base, quote, provider, rate_date)`.
- **Verified Live Output (`USD/INR`, `date=2026-12-10`):** Blended returned `92.54` (`Frankfurter v2 (Blended Official Sources)`), immediately followed by `&provider=ecb` returning `92.78` (`Frankfurter v2 (ECB)`).

### `M-01`, `M-02`, `M-03`, `M-04` (Medium)
- **`M-01` (ADD/CVD/Safeguard Flag Guardrail):** Removed `|| comp.rate_scaled > 0` in `tradeCostEngine.js`; conditional trade measures now apply strictly when `includeConditionalTradeMeasures === true`.
- **`M-02` (`DDP` Duty Non-Double-Counting):** When `termRules.sellerPaysDestDuty === true` (`DDP`), destination BCD/SWS/IGST are excluded from buyer customs charges (`totalCustomsDutiesMinor = 0`), logged as seller-covered under DDP (`85,000,000 + 1,200,000 = INR 862,000.00`).
- **`M-03` (Upstream `422` / `404` Error Classification):** `frankfurterFxAdapter.js` classifies HTTP `400/422` as `400` (`isClientValidationError`) and `404` as `404` (`isNotFoundError`); `FxIntelligenceService.js` rethrows validation/not-found errors instead of masking them as `503` network outages.
- **`M-04` (Half-Up FX Rounding, Specific-Duty Currency Check, Bulk FX Route):** `parseFxRateToMicro` now rounds half-up at the 6th decimal (`0.0084656 -> 8466`); `SPECIFIC_PER_UNIT` skips incompatible duty currencies with an explicit warning; `fetchFrankfurterV2MultiRates` is wired via `FxIntelligenceService.getBulkRates()` + `GET /api/trade/fx/rates`.

---

## 2. Files Modified
- [`server/trade/utils/rateMath.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/utils/rateMath.js)
- [`server/trade/adapters/frankfurterFxAdapter.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/adapters/frankfurterFxAdapter.js)
- [`server/trade/services/FxIntelligenceService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/FxIntelligenceService.js)
- [`server/routes/tradeFx.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/routes/tradeFx.js)
- [`server/trade/engines/tradeCostEngine.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/engines/tradeCostEngine.js)
- [`server/trade/services/TradeCostService.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/server/trade/services/TradeCostService.js)
- [`portals/trade/TradeCostCalculatorsView.jsx`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/portals/trade/TradeCostCalculatorsView.jsx)
- [`portals/trade/LiveFxPanel.jsx`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/portals/trade/LiveFxPanel.jsx)
- [`tests/phase5_cost_fx.test.js`](file:///c:/Users/solan/Downloads/PayOrbit-Dashboard-main/PayOrbit-Dashboard-main/tests/phase5_cost_fx.test.js)

---

## 3. Automated Tests, Build, Security & Browser Verification

- **Complete Test Suite (`npm test`):** **27/27 passing (`0` fail, `0` skipped, `3720.48ms`, exit `0`)** — includes 2 new comprehensive remediation test blocks (`Phase 5 Remediation C-01` and `Phase 5 Remediation H-01, H-02, H-03 & M-01..M-04`).
- **Production Build (`npm run build`):** **`✓ 496 modules transformed`, `✓ built in 3.51s`, `BUILD_EXIT=0`**.
- **Audit Probes & Security Re-Verification:** Verified `JPY`, `KWD`, `DDP`, `H-02`, cross-company `403`, Bank Officer cross-bank `403` & save `403`, Auditor read-only (`saveSnapshot` -> `403`, `PUT` -> `403`), snapshot immutability (`PUT`/`PATCH` -> `403`), and untouched `server/data/db.json` (`schemaVersion: 5`, `7` requests, `8` transactions).
- **Live Browser Verification (All 4 Roles + Phase 5 Views):**
  - Verified **Customer** (`demo.exporter@payorbit.test`) across `Import Landed Cost` (`JPY -> INR = INR 814,949.30` and `USD -> INR` with `REQUIRES_MANUAL_VERIFICATION` scheme card saving `INR 5,759.02`), `Export Profitability` (`INR 543,400.00` net contribution, buyer duty separated), `Market Comparison` (`CIF`, FX + Tariff Validity + Insurance + `GB UNAVAILABLE` + `US EXPIRED`), `Saved Scenarios`, and `Live FX Intelligence` (`USD/INR`, `ECB` historical `2026-12-10 = 92.7800`, `USD/KWD` 3-decimal `KWD 31.159`).
  - Verified **Bank Officer** (`demo.officer@payorbit.test`), **Administrator** (`demo.admin@payorbit.test`), and **Compliance Auditor** (`demo.auditor@payorbit.test`, `Read-Only Access`) dashboards with **0 uncaught console/page errors** and **0 unexpected API errors**.
  - Host-Verified Market Comparison Screenshot: [final_step_96.png](file:///C:/Users/solan/.gemini/antigravity/brain/aa1f80ad-fe28-4982-ae88-ff5130cc9173/browser_evidence/5073985d-601a-41ac-93c9-300dd4cded06/final_step_96.png)

---

## 4. Remaining Limitations
- Tariff schedules in `trade_intel.sqlite` remain `CURATED_DEMO_REFERENCE` datasets (not binding government rulings); `GB 620520` intentionally shows `TARIFF_DATA_UNAVAILABLE` and `US 620520` intentionally shows `EXPIRED`.
- Specific-rate duties (`SPECIFIC_PER_UNIT`) denominated in a different currency from the chosen calculation currency are safely excluded with an explicit compatibility warning rather than auto-converted without unit verification.
- RBI pre-2018 reference archive and post-2018 FBIL benchmarks have no unauthenticated public JSON API and remain manual/link-verified references.

---

## 5. Final GO / NO-GO Recommendation for Phase 6

### Recommendation: **GO for Phase 6**

All Critical (`C-01`), High (`H-01`, `H-02`, `H-03`), and Medium (`M-01`–`M-04`) defects from `PHASE5_FINAL_AUDIT.md` have been remediated, independently verified by hand and automated fixtures (`27/27` passing), built cleanly (`3.51s`), and confirmed across all four roles in the browser while preserving `db.json` (`schemaVersion: 5`) and existing banking modules. **Stopped cleanly after remediation and verification — awaiting your explicit approval to begin Phase 6.**
