# PayOrbit — Hallmark Initial UI/UX Audit (`Stages A–D`)

**Date:** 2026-12-20  
**Hallmark Skill:** `.agents/skills/hallmark/` (`v2.0.0`)  
**Audit Scope:** App scope (`--scope app --genre modern-minimal`) across existing PayOrbit UI stylesheets, shell chrome, portals, and shared components.  
**Status:** **STOPPED AT STAGE D** — No UI files have been modified. Awaiting user approval before Stage E redesign.

---

## 1. Stage A — Skill & Dependency Inspection

- **Skill files verified:**
  - `.agents/skills/hallmark/SKILL.md` (`v2.0.0`, 154 lines)
  - `.agents/skills/hallmark/references/redesign.md` (88 lines)
  - `.agents/skills/hallmark/scripts/`: `sloplint.mjs` (`231,740` bytes), `sloplint-render.mjs` (`99,965` bytes), `theme.mjs`, `capture.mjs`, `refcheck.mjs`, `photos.json`, `install.mjs`, `lint-hook.mjs`, `install-hook.mjs`, `imagegen.mjs`, `picture.mjs`.
- **Supported verbs (per `SKILL.md` & `references/redesign.md`):**
  - New build: `use hallmark to build ...`
  - Existing page redesign: `/hallmark redesign <path>` (depths: `full`, `restyle`, `polish`)
  - Audit only: `/hallmark audit <path>`
- **Environment & Browser-Rendering Check:**
  - **Node.js:** `v24.14.1` (meets Node `18+` requirement for static checks).
  - **`puppeteer-core`:** **MISSING** (both local and global).
  - **Chrome executable:** **FOUND** at `C:\Program Files\Google\Chrome\Application\chrome.exe`.
  - **Limitation:** Because `puppeteer-core` is not installed, **`sloplint.mjs --render` was NOT executed** and no rendered Hallmark screenshots were generated in this audit. All findings below come from the **static** `sloplint.mjs` pass. No packages were installed automatically.

---

## 2. Stage B — Initial Static Hallmark Audit

### Command Executed
```powershell
node ../.agents/skills/hallmark/scripts/sloplint.mjs index.css App.jsx Sidebar.jsx Navbar.jsx Dashboard.jsx Transactions.jsx Settings.jsx portals components --scope app --genre modern-minimal
```

### Scorecard Summary

| Tier | Total Count |
| --- | ---: |
| **FAIL (Floor)** | **213** |
| **REFLEX** | **6** |
| **WARN** | **50** |

### FAIL Breakdown by Gate
| Gate | Count | Meaning / Impact |
| --- | ---: | --- |
| **48** | **169** | Hardcoded colour literals (`#073B36`, `#B91C1C`, `#F8FBFA`, `#E3ECE8`, `#FFFFFF`, `rgba(...)`, etc.) and `font-family` literal outside `:root` tokens (breaks theming consistency & dark-mode parity). |
| **19** | **14** | Em/en dashes (`—` / `–`) inside visible UI copy strings. |
| **63** | **11** | Middle-dot-joined meta strings (`·`) or arrows glued to button labels (`→`), increasing scan clutter. |
| **54** | **4** | Eyebrow labels sitting immediately above headings (`CreateRequestWizard.jsx`, `OfficerBankingWorkspaceView.jsx`, `SchemesView.jsx`, `TradeBankingRequestsView.jsx`). |
| **67** | **4** | Tracked uppercase labels at 11–12px (`.sidebar-section-title`, `.data-table th`, `.kpi-label`, and `DEMO MODE` badge in `Navbar.jsx`). |
| **4** | **4** | Nested card-in-card containment in `TradeDocumentValidationView.jsx` (`kpi-card` inside `.card`). |
| **10a** | **4** | `transition: all` on `.currency-toggle-btn`, `.step-item`, `.btn` and `width` transition on `.sidebar` (`index.css`). |
| **20** | **1** | Missing Hallmark stamp comment on line 1 of `index.css`. |
| **27** | **1** | Animations/transitions in `index.css` without a `prefers-reduced-motion: reduce` fallback. |
| **33** | **1** | `<canvas>` in `PdfAnnotatedViewer.jsx:266` missing `aria-label` or `aria-hidden`. |

### REFLEX & WARN Highlights
- **REFLEX `24b` (5):** Off-4px padding/gap values in `index.css` (`.sidebar-link-badge`, `.currency-toggle-group`, `.currency-toggle-btn`, `.badge`).
- **REFLEX `26b` (1):** No `:active` press state defined globally in `index.css`.
- **WARN `40` (5):** Contrast ratio `2.97:1 < 4.5:1` on white text over accent green `#20A982` (`.currency-toggle-btn.active`, `.step-item.active .step-num`, `.step-item.done .step-num`, `.btn-primary`, `.btn-accent`).
- **WARN `41` (3):** Dark-theme `.card`, `.kpi-card`, `.loading-card` surfaces do not explicitly swap text color in the same rule.
- **WARN `49` (17):** Long clickable button labels without `white-space: nowrap` (can wrap awkwardly on compact widths).
- **WARN `F2` (19):** Three-period `...` ellipses instead of typographic `…`.
- **WARN `29` (1):** Glassmorphism `backdrop-filter: blur` on `.sidebar-mobile-backdrop.open`.

### Worst-Affected Existing Files (FAIL counts)
| File | FAILs | Primary Issues |
| --- | ---: | --- |
| `index.css` | 49 | Gate 48 literals, 10a (`transition: all`/`width`), 20 stamp, 27 reduced motion, 67 uppercase labels, WARN 40 contrast |
| `portals/trade/TradeBankingRequestsView.jsx` | 38 | Gate 48 inline hex literals, 54 eyebrow, 19 dash |
| `portals/trade/OfficerBankingWorkspaceView.jsx` | 22 | Gate 48 inline hex literals, 54 eyebrow, 19 dash |
| `portals/trade/TradeDocumentEditorView.jsx` | 22 | Gate 48 inline literals, 63 middle-dot meta |
| `portals/trade/TradeDocumentPreparationView.jsx` | 15 | Gate 48 inline literals, 19 dash |
| `portals/trade/TradeDocumentWorkflowView.jsx` | 15 | Gate 48 literals, 63 arrows & middle-dot strings, 19 dash |
| `portals/trade/TradeDocumentIntelligenceView.jsx` | 8 | Gate 48 literals, 19 dash |
| `portals/trade/TradeDocumentValidationView.jsx` | 8 | Gate 4 nested `kpi-card`, 48 literals, 19 dash |
| `portals/trade/PdfAnnotatedViewer.jsx` | 8 | Gate 33 `<canvas>` accessibility, 48 literals |
| `Sidebar.jsx` | 6 | Gate 48 literals |
| `Navbar.jsx` | 4 | Gate 67 `DEMO MODE`, 48 literals |
| `portals/trade/SchemesView.jsx` | 3 | Gate 54 eyebrow, 63 arrow label, 19 dash |
| `portals/trade/TradeDocumentVaultView.jsx` | 3 | Gate 63 middle-dot string |
| `portals/trade/TradeCostCalculatorsView.jsx` | 2 | Gate 63 middle-dot string, 19 dash |
| `portals/customer/CreateRequestWizard.jsx` | 2 | Gate 54 eyebrow, 19 dash |
| `Dashboard.jsx`, `Transactions.jsx`, `CustomerOverview.jsx`, `HsIntelligenceView.jsx`, `TariffLookupView.jsx`, `TradeOnboardingWizard.jsx`, `TradeTemplateLibraryView.jsx`, `LiveFxPanel.jsx` | 1 each | Gate 63 / 19 |

*(26 additional audited files reported `0` static FAILs, including `Admin*`, `Auditor*`, `OfficerCustomers`, `OfficerRequestDetail`, `CustomerDocuments`, `CustomerRequestDetail`, `TradeProductsManager`, `TradeWorkspaceDashboard`, `components/*`.)*

---

## 3. Stage C — Combined UX & Role-Based Usability Findings

1. **Contrast & Accessibility (Highest Real User Impact):**
   - Primary green action buttons (`#FFFFFF` on `#20A982`) measure **`2.97:1`**, failing WCAG AA `4.5:1` for normal text (darkening the button surface token to deep teal/emerald `#0F7A5C` or `#073B36` brings contrast well above `4.5:1` while keeping PayOrbit's exact green identity).
   - `PdfAnnotatedViewer.jsx` `<canvas>` lacks an accessible `aria-label`.
   - Zero `prefers-reduced-motion: reduce` support in `index.css`.
2. **Token Fragmentation & Dark-Mode Drift:**
   - 169 hardcoded hex/rgba colour literals across `index.css` and 6 trade portals bypass `:root` tokens, making light/dark mode drift inevitable and inflating style maintenance.
3. **Visual Clutter & Scan Fatigue:**
   - Middle-dot meta strings (Gate 63), eyebrow labels (Gate 54), nested `kpi-card` inside `.card` (`TradeDocumentValidationView.jsx`, Gate 4), and tracked uppercase micro-labels (Gate 67) reduce rapid scanning speed for Bank Officers, Exporters, and Auditors.
4. **Motion & Responsiveness Polish:**
   - `transition: all` and `.sidebar` `width` transitions can cause layout jank; missing `:active` states reduce tactile button feedback; long button labels without `nowrap` risk multi-line button distortion.

*(Note: PayOrbit's overall layout shell, Mint & Deep Forest Green brand identity, role-specific sidebar isolation, and `data-testid` wiring are working well and **must be preserved**.)*

---

## 4. Stage D — Proposed Redesign Plan (Awaiting Approval)

**Recommended Depth:** **`polish`** (preserves PayOrbit's layout, business logic, API wiring, `data-testid` hooks, and Mint & Deep Forest Green brand palette; fixes all Floor/Reflex/Contrast issues cleanly without risky structural rewrites).

### Proposed Fix Batches
1. **Batch 1 — Design Token & Accessibility Foundation (`index.css`):**
   - Add Hallmark stamp comment (line 1).
   - Promote all literal colours & font stacks into `:root` / `[data-theme='dark']` semantic tokens (resolving Gate 48 in `index.css`).
   - Deepen primary/active green button token for `>= 4.5:1` WCAG AA contrast (resolving WARN 40).
   - Replace `transition: all` and `.sidebar` `width` transitions with explicit properties (`background-color, border-color, color, transform, opacity`), add `:active` states (REFLEX 26b), add `prefers-reduced-motion: reduce` (Gate 27).
   - Convert `.sidebar-section-title`, `.data-table th`, `.kpi-label` to clean sentence-case untracked labels (Gate 67).
   - Snap off-grid 3px/5px/7px/10px badge/toggle padding to the 4px scale (REFLEX 24b) and add explicit text colour on dark `.card` / `.kpi-card` / `.loading-card` (WARN 41).
2. **Batch 2 — High-Impact Accessibility & Component Fixes:**
   - `portals/trade/PdfAnnotatedViewer.jsx`: add `aria-label` on `<canvas>` (Gate 33) + tokenise colour literals.
   - `portals/trade/TradeDocumentValidationView.jsx`: flatten nested `kpi-card` inside `.card` (Gate 4) + tokenise literals.
   - `Navbar.jsx` & `Sidebar.jsx`: sentence-case `Demo mode` badge (Gate 67) + tokenise colour literals.
3. **Batch 3 — Tokenise Top Trade Workspaces & Clean Copy Tells:**
   - Replace inline hex literals with CSS tokens in `TradeBankingRequestsView.jsx`, `OfficerBankingWorkspaceView.jsx`, `TradeDocumentEditorView.jsx`, `TradeDocumentPreparationView.jsx`, `TradeDocumentWorkflowView.jsx`, `TradeDocumentIntelligenceView.jsx`, `TradeDocumentVaultView.jsx`.
   - Remove eyebrows (Gate 54), middle-dot meta strings (Gate 63), arrows glued to button text (Gate 63), and em/en dashes in UI copy (Gate 19) where safe (without touching disclaimers, terms, or consent text).
4. **Batch 4 — Re-Audit & Verify:**
   - Re-run `sloplint.mjs` (static), `npm run build`, and `npm test`, then deliver `PAYORBIT_HALLMARK_REDESIGN_REPORT.md` and `PAYORBIT_HALLMARK_FINAL_AUDIT.md`.

### Open Question / Optional Choice Before Stage E
- Do you want me to install `puppeteer-core` locally (devDependency) so `sloplint.mjs --render` can also run headless Chrome visual checks against `C:\Program Files\Google\Chrome\Application\chrome.exe`, or keep the repo dependency-free and run static `sloplint.mjs` + existing browser subagent verification?

---

**STOPPED AT STAGE D.** Please reply to approve **Stage E** (`polish` depth, and whether to add `puppeteer-core` or not).
