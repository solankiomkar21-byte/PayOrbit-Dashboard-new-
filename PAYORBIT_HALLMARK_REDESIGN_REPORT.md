# PayOrbit — Hallmark Redesign Report (`Stage E`, Polish Depth)

**Date:** 2026-12-20  
**Skill:** `.agents/skills/hallmark/` (`v2.0.0`, `redesign: polish`)  
**Scope:** Existing PayOrbit UI stylesheets, application chrome, login screen, trade portals, and accessibility compliance — preserving all routes, business logic, API contracts, `data-testid` hooks, disclaimers, banking terminology, and Mint & Deep Forest Green brand identity.

---

## 1. Dependencies Configured
- Installed `puppeteer-core` (`devDependency` in `package.json`, `22` packages added) with `PUPPETEER_SKIP_DOWNLOAD=true` so no extra browser binary was downloaded.
- Configured Hallmark render checks to use existing Chrome at `C:\Program Files\Google\Chrome\Application\chrome.exe` via `CHROME_PATH`.
- Verified `node ../.agents/skills/hallmark/scripts/sloplint.mjs ... --render` executes cleanly across `320px`, `375px`, `414px`, `768px`, `1024px`, `1280px`, `1440px`, and `1920px` viewports, producing before/after captures in `.hallmark/before/`, `.hallmark/shots/`, and `.hallmark/compare.html`.

---

## 2. Changes Implemented by Batch

### Batch 1 — Centralized Design Tokens, Contrast & Accessibility (`index.css`)
- Added Hallmark polish stamp (`/* Hallmark · built: payorbit · redesign: polish · genre: modern-minimal · layout: existing PayOrbit app shell */`) at line 1.
- Promoted all literal colors and font stack (`--font-sans`) into `:root, [data-theme='light']` and `[data-theme='dark']` semantic tokens (`--white`, `--accent-solid`, `--surface-soft`, `--surface-preview`, `--sidebar-muted`, `--sidebar-icon`, `--sidebar-emerald`, `--sidebar-hover-bg`, `--sidebar-hover-strong`, `--sidebar-badge-border`, `--action-warn-*`, `--badge-*-bg`, `--danger-border`, `--warning-bg`, `--warning-border`, `--backdrop-scrim`, `--focus-ring`, `--shadow-xs`).
- **Accessibility & Contrast Fixes:**
  - Raised `--text-muted` from `#71817C` (`4.09:1` on `#F0F8F5`) to `#485B56` (`> 6.7:1`).
  - Added `--input-border: #6E8780` (light) / `#4D736B` (dark) so form input borders exceed `3:1` against `#FFFFFF` (previously `1.20:1` rendered).
  - Introduced `--accent-solid: #0D7A5C` (`#0F7A5C` dark) for active white-on-emerald buttons/toggles/step badges, replacing `2.97:1` `#20A982` contrast failures with `> 5:1` WCAG AA contrast.
  - Added instant `:focus-visible` outlines, `:active` press feedback on `.btn`, explicit `min-height: 36px` (`32px` on `.btn-sm`), `white-space: nowrap` on `.btn`, `overflow-x: clip` on `html, body`, `color: var(--text-primary)` on `.card`, `.kpi-card`, `.loading-card`, and `@media (prefers-reduced-motion: reduce)`.
- **Motion & Hierarchy Cleanup:**
  - Replaced `transition: all` and `.sidebar` `width` transitions with explicit property transitions (`transform`, `background-color`, `border-color`, `color`).
  - Converted `.sidebar-section-title`, `.data-table th`, and `.kpi-label` to clean sentence-case, untracked labels.
  - Snapped badge and currency toggle padding/gaps onto the 4px scale and replaced `backdrop-filter: blur(2px)` mobile backdrop with `--backdrop-scrim`.

### Batch 2 — Shell, Login, Viewer & Card Structure
- **`LoginScreen.jsx`:** Enabled clean flex wrapping (`whiteSpace: 'normal'`, `flexWrap: 'wrap'`) on full-width demo role selector cards so `375px` mobile viewports render with zero horizontal overflow; sentence-cased `Demo mode` badge; replaced inline alert background with `var(--badge-red-bg)`.
- **`Navbar.jsx` & `Sidebar.jsx`:** Sentence-cased `Demo mode` badge (preserving simulated-data tooltip) and replaced all hardcoded `#FFFFFF`, `#FFEDD5`, `#34D399`, and `rgba(...)` literals with semantic tokens.
- **`portals/trade/PdfAnnotatedViewer.jsx`:** Added descriptive `aria-label` (`PDF page X of Y for <title>`) on `<canvas>` (resolving Gate `33`) and lifted all preview container/overlay/fallback literals to tokens.
- **`portals/trade/TradeDocumentValidationView.jsx`:** Eliminated nested card-in-card structure (`kpi-card` inside `.card`, Gate `4`) using crisp flat summary tiles (`border: 1px solid var(--border)`, `background: var(--surface-soft)`), lifted `#FEF2F2`/`#B91C1C` literals to tokens, and replaced bare `—` cell fallback with `None`.

### Batch 3 — Portal Tokenization & Hierarchy Simplification
- Replaced inline colour hex literals (`#073B36`, `#20A982`, `#10B981`, `#F0F8F5`, `#DDF5ED`, `#F8FBFA`, `#FAFAFA`, `#FFFFFF`, `#E3ECE8`, `#B91C1C`, `#FEF2F2`, `#FCA5A5`, `#B45309`, `#FFFDF5`, `#FFFBEB`, `#FDE68A`, `#065F46`, `#1D4ED8`, `#172B28`, etc.) with CSS tokens across:
  - `portals/trade/TradeBankingRequestsView.jsx`
  - `portals/trade/OfficerBankingWorkspaceView.jsx`
  - `portals/trade/TradeDocumentEditorView.jsx`
  - `portals/trade/TradeDocumentPreparationView.jsx`
  - `portals/trade/TradeDocumentWorkflowView.jsx`
  - `portals/trade/TradeDocumentIntelligenceView.jsx`
  - `portals/trade/TradeDocumentVaultView.jsx`
  - `portals/trade/TradeTemplateLibraryView.jsx`
- Moved stacked badge eyebrows next to or below headings (`CreateRequestWizard.jsx`, `OfficerBankingWorkspaceView.jsx`, `TradeBankingRequestsView.jsx`, `SchemesView.jsx`), removed glued `→` button arrows (`SchemesView.jsx`, `TradeDocumentWorkflowView.jsx`), unpacked crowded middle-dot metadata strings into flex-wrapped spans (`Dashboard.jsx`, `LiveFxPanel.jsx`, `TradeDocumentVaultView.jsx`, `TradeCostCalculatorsView.jsx`, `TradeDocumentEditorView.jsx`, `TradeDocumentWorkflowView.jsx`), and updated numeric/table UI copy dashes (`0 to 2 days`, `3 to 7 days`, `Unlinked`, `Step 1: ...`) while intentionally preserving legal disclaimers and compliance text.

---

## 3. Intentional Preservation & Non-Overridden Findings
- **Preserved Legal Disclaimers & Terminology:** 10 Gate `19` (`—` / `–`) occurrences inside compliance notices, disclaimers, and date-range explanations across 10 files were deliberately kept untouched so legal/regulatory wording remains unaltered.
- **Preserved Controls & Logic:** Zero API contracts, routes, `data-testid` hooks, or business rules were altered (`kept: fields 2/2, headings 1/1` in Hallmark `--kept` verification).
