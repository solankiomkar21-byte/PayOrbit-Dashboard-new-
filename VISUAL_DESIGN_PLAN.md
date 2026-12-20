# PayOrbit — Visual Design System & Phase 2 Implementation Plan

**Date:** 2026-12-16  
**Scope:** Design system tokens, shell architecture, and Phase 2 Customer Portal UI/UX implementation, built compatibly for Phase 3 (Bank Officer), Phase 4 (Admin & Auditor), and Phase 5 (Treasury/Compliance polish).

---

## 1. Global Design Tokens (`index.css`)
- **Primary Deep Teal**: `#073B36` (`--teal-900` / `--primary`)
- **Dark Forest Green**: `#0B2926` (`--sidebar-bg`)
- **Accent Emerald / Mint**: `#20A982` (`--accent-emerald` / `--primary-accent`)
- **Mint Green**: `#DDF5ED` (`--mint-100`)
- **Pale Aqua Canvas**: `#F0F8F5` (`--surface`)
- **White Surface**: `#FFFFFF` (`--surface-light`, `--surface-elevated`)
- **Primary Text**: `#172B28` (`--text-primary`)
- **Secondary / Muted Text**: `#71817C` (`--text-muted`)
- **Subtle Border**: `#E3ECE8` (`--border`)
- **Status Palette**:
  - Success (`APPROVED`, `COMPLETED`, `verified`): `#15803D` on `#DCFCE7` / `#DDF5ED`
  - Pending (`SUBMITTED`, `UNDER_REVIEW`, `PROCESSING`): `#B45309` on `#FEF3C7`
  - Action Required (`ACTION_REQUIRED`, `needs_correction`): `#C2410C` on `#FFEDD5`
  - Info (`RESUBMITTED`, `DRAFT`): `#0369A1` on `#E0F2FE`
  - Rejected / Cancelled (`REJECTED`, `CANCELLED`, `rejected`): `#B91C1C` on `#FEE2E2`
- **Dark Theme**: Preserved with deep forest-slate surfaces (`#0D1716`, `#132220`, `#192B28`, `#243B38` borders) and `#20A982` accents.

## 2. Sidebar & Navigation (`Sidebar.jsx`)
- Deep forest-green (`#0B2926`) vertical navigation rail with minimal crisp icons (`Icons.jsx`), active pill highlight (`rgba(32, 169, 130, 0.18)` with `#20A982` accent bar), smooth transitions, compact organization branding, desktop collapse toggle (`256px` ↔ `76px`), and mobile slide-over drawer.
- **Customer Portal Navigation** (strictly role-scoped):
  - `Overview`
  - `Banking Requests` (with active request count badge)
  - `Create Request`
  - `Documents`
  - `Notifications` (with unread alert badge)
  - `Profile`
- Existing Treasury & Compliance navigation remains intact for `admin`, `auditor`, and `bank_officer` until Phase 3–5.

## 3. Header (`Navbar.jsx`)
- White elevated bar (`#FFFFFF`, bottom border `#E3ECE8`) with mobile drawer button, current page title + short contextual subtitle, quick search bar (for Customer Portal), clickable Notification Bell with unread indicator, `DEMO DATA` trust pill, active currency indicator, organization/role badge, and Sign Out button.

## 4. Reusable Card System
- `16px` rounded white cards, `1px solid #E3ECE8` border, soft shadow (`0 4px 16px rgba(7, 59, 54, 0.045)`), smooth subtle hover lift (`translateY(-1px)`), and mint `#DDF5ED` icon circles in KPI cards.

## 5. Tables & Data Views
- Clean tabular typography (`font-variant-numeric: tabular-nums`), search bar, status filter pills, column sorting (date, amount), pagination controls, row actions, skeleton loading states, and helpful empty states with call-to-action.

## 6. Forms & 5-Step Request Creation Wizard
- Step-based flow (`CreateRequestWizard.jsx`):
  1. `Request Details` (direction, request type, reference, description)
  2. `Bank Selection` (enabled Demo Banks cards + checklist preview)
  3. `Transaction Information` (beneficiary, country, currency, amount, RBI purpose code, invoice ref & dates)
  4. `Document Upload` (multi-file drag/picker, category selector, file type/size validation, progress bar, checklist received/missing indicators)
  5. `Review & Submit` (summary verification, Save Draft or Submit, final confirmation with `PO-REQ-*` ID & simulated bank ref)

## 7. Status Badges (`components/StatusBadge.jsx`)
- Unified status pill component mapping all 10 request statuses and 4 document review statuses consistently across Customer, Bank Officer, Admin, and Auditor portals.

## 8. Dashboard Chart Styling
- Recharts visualizations using `#20A982` (Mint/Emerald), `#073B36` (Deep Teal), and `#9CE0CA` (Soft Mint) with `#E3ECE8` dashed grids, rounded bar corners, and clean white tooltips.

## 9. Responsive Behavior
- Desktop (`> 1024px`): Collapsible left sidebar + multi-column KPI/split-detail grids.
- Tablet (`768px–1024px`): 2-column KPI grids, stacked split panels.
- Mobile (`< 768px`): Slide-over sidebar drawer, single-column stacked cards, horizontally scrollable tables, full-viewport modals, touch-friendly buttons.
