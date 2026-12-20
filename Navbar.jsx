import React from 'react';
import { useCurrency } from './CurrencyContext.jsx';
import { usePayOrbit } from './PayOrbitContext.jsx';
import { IconBell, IconMenu, IconSearch } from './Icons.jsx';

const PAGE_META = {
  tradeImportOverview: { title: 'Importer Workspace', subtitle: 'Import requests, product classifications, suppliers, and compliance readiness' },
  tradeImportProducts: { title: 'Import Products', subtitle: 'Manage imported goods, supplier origin, currency values, and HS suggestions' },
  tradeImportOnboarding: { title: 'Importer Onboarding', subtitle: 'Configure importer operational profile on your shared company identity' },
  tradeExportOverview: { title: 'Exporter Workspace', subtitle: 'Export requests, product catalog, markets, and compliance readiness' },
  tradeExportProducts: { title: 'Export Products', subtitle: 'Manage export goods, destination markets, pricing, and HS suggestions' },
  tradeExportOnboarding: { title: 'Exporter Onboarding', subtitle: 'Configure exporter operational profile on your shared company identity' },
  tradeIntelHs: { title: 'HS Code Intelligence', subtitle: 'Search chapters, national tariff codes, and non-binding classification suggestions' },
  tradeIntelTariffs: { title: 'Global Tariff & FTA Lookup', subtitle: 'Inspect destination duty components, Rules of Origin, and data provenance' },
  tradeSchemes: { title: 'Government Schemes & Applications', subtitle: 'Deterministic eligibility checks, benefit estimation, and Apply Through PayOrbit' },
  tradeCalculators: { title: 'Trade Cost & Market Comparison Engine', subtitle: 'Import landed cost, export profitability, multi-market comparison & scenarios' },
  tradeFxIntel: { title: 'Live FX Reference Intelligence', subtitle: 'Frankfurter API v2 cached central-bank rates & bank quote comparison' },
  tradeDocVault: { title: 'Central Trade Document Vault', subtitle: 'Isolated file storage, SHA-256 verification, versioning & audit log' },
  tradeDocIntel: { title: 'Document Intelligence & Extraction', subtitle: 'Digital PDF text parsing, classification & user field review' },
  offDocVault: { title: 'Trade Document Vault', subtitle: 'Review authorized importer & exporter trade documents and immutable versions' },
  offDocIntel: { title: 'Document Intelligence (Bank View)', subtitle: 'Inspect extracted trade fields & confidence scores for authorized companies' },
  admDocVault: { title: 'Platform Trade Document Vault', subtitle: 'Manage company trade documents, versions, and audit logs across PayOrbit' },
  admDocIntel: { title: 'Platform Document Intelligence', subtitle: 'Oversee extraction jobs, classifications & audit review trails' },
  audDocVault: { title: 'Trade Document Vault (Read-Only)', subtitle: 'Audit trade document versions, SHA-256 hashes, and append-only access logs' },
  audDocIntel: { title: 'Document Intelligence (Read-Only)', subtitle: 'Audit extracted field values, user corrections, and confirmation history' },
  tradeDocValidation: { title: 'Cross-Document Validation', subtitle: 'Reconcile invoices, POs, packing lists, transport & customs records' },
  tradeDocWorkflows: { title: 'Document Intelligence Workflows', subtitle: 'Upload, identify, extract, review line items, validate groups, and confirm' },
  tradeTemplates: { title: 'Document Template Library', subtitle: 'Inspect versioned A4 schemas, required fields, and validation rules' },
  offDocValidation: { title: 'Cross-Document Validation (Bank View)', subtitle: 'Review authorized customer discrepancy findings & document versions' },
  offDocWorkflows: { title: 'Document Workflows (Bank View)', subtitle: 'Inspect customer review, validation, and confirmation records (Read-Only)' },
  offTemplates: { title: 'Document Template Library (Bank View)', subtitle: 'Inspect A4 preparation schemas & disclaimer governance (Read-Only)' },
  admDocValidation: { title: 'Validation & Rule Governance', subtitle: 'Monitor cross-document runs and configure validation rule severities' },
  admDocWorkflows: { title: 'Platform Document Workflows', subtitle: 'Monitor failures, checklist templates, and company confirmation records' },
  admTemplates: { title: 'Document Template Governance', subtitle: 'Create custom templates, publish immutable versions, and manage active status' },
  audDocValidation: { title: 'Cross-Document Validation (Read-Only)', subtitle: 'Audit historical validation runs, discrepancies, and waiver trails' },
  audDocWorkflows: { title: 'Document Workflows (Read-Only)', subtitle: 'Audit full field/line-item edit trails, validation runs, and confirmation snapshots' },
  audTemplates: { title: 'Document Templates (Read-Only)', subtitle: 'Audit template versions, field schemas, and template audit history' },
  tradeDocPrep: { title: 'Prefilled Document Preparation', subtitle: 'Populate versioned templates from confirmed transactions, products & documents' },
  offDocPrep: { title: 'Prepared Drafts (Bank View)', subtitle: 'Read-only inspection of customer prepared drafts & source provenance' },
  admDocPrep: { title: 'Prefill & Source Governance', subtitle: 'Configure priority, conflict & isolation rules (No unrestricted customer access)' },
  audDocPrep: { title: 'Prepared Drafts (Read-Only)', subtitle: 'Audit prepared document drafts, provenance, conflict decisions & snapshots' },
  tradeDocEditor: { title: 'Controlled Document Editor', subtitle: 'Edit prefilled trade documents with preserved provenance, validation & version diffs' },
  offDocEditor: { title: 'Document Editor (Bank Read-Only)', subtitle: 'Inspect customer draft contents, provenance & validation readiness (Read-Only)' },
  audDocEditor: { title: 'Document Editor (Audit Read-Only)', subtitle: 'Audit draft edits, original source provenance, validation & snapshot diffs' },
  tradeBankingRequests: { title: 'Trade Banking Request Center', subtitle: 'Create, link & submit banking requests referencing existing Vault docs & generated PDFs' },
  offTradeDashboard: { title: 'Trade Bank Officer Dashboard', subtitle: 'Relationship-scoped banking request analytics, ageing, and active queue' },
  offTradeInbox: { title: 'Trade Bank Officer Inbox', subtitle: 'Review submitted customer requests, verify attachments, assign officers & record comments' },
  audTradeRequests: { title: 'Trade Banking Requests (Audit Read-Only)', subtitle: 'Inspect customer banking request snapshots, linked entities, attachments & audit trails' },
  admTradeRequestTypes: { title: 'Trade Banking Request-Type Config', subtitle: 'Manage categories, request schemas, link policies & active flags (Admin Config Only)' },
  custOverview: { title: 'Customer Overview', subtitle: 'Track banking requests, documents, and bank updates' },
  custRequests: { title: 'Banking Requests', subtitle: 'Manage active workflows, drafts, and bank queries' },
  custCreate: { title: 'Create Banking Request', subtitle: 'Step-by-step submission to your selected demo bank' },
  custRequestDetail: { title: 'Request Workspace', subtitle: 'Documents, checklist, bank queries, and activity timeline' },
  custDocuments: { title: 'Document Center', subtitle: 'Uploaded trade documents, versions, and review status' },
  custNotifications: { title: 'Notifications', subtitle: 'Bank officer queries, approvals, and workflow alerts' },
  custProfile: { title: 'Company Profile', subtitle: 'Verified importer/exporter entity & account details' },
  offOverview: { title: 'Bank Officer Overview', subtitle: 'Assigned banking queue, urgent reviews, and recent activity' },
  offInbox: { title: 'Request Inbox', subtitle: 'Review customer submissions scoped to your authorized bank' },
  offUnderReview: { title: 'Under Review', subtitle: 'Requests currently under active officer verification' },
  offActionRequired: { title: 'Action Required', subtitle: 'Requests awaiting customer document correction or query reply' },
  offApproved: { title: 'Approved Requests', subtitle: 'Approved submissions ready for simulated processing' },
  offProcessing: { title: 'Processing Queue', subtitle: 'Requests in simulated AD-I settlement processing' },
  offCompleted: { title: 'Completed Requests', subtitle: 'Finalized banking workflows with simulated UTR references' },
  offRequestDetail: { title: 'Request Review Workspace', subtitle: 'Inspect documents, raise queries, add internal notes, and record decisions' },
  offCustomers: { title: 'Bank Customers', subtitle: 'Authorized importer & exporter companies submitting to your bank' },
  offNotifications: { title: 'Officer Notifications', subtitle: 'New submissions, customer replies, and document uploads' },
  offProfile: { title: 'Bank Officer Profile', subtitle: 'Assigned demo bank scope and operational credentials' },
  admOverview: { title: 'Platform Overview', subtitle: 'System-wide governance across customers, banks, and requests' },
  admUsers: { title: 'User Management', subtitle: 'Manage roles, active status, and company/bank memberships' },
  admBanks: { title: 'Bank Management', subtitle: 'Configure simulated demo banks and assigned officers' },
  admCompanies: { title: 'Company Management', subtitle: 'Directory of importer/exporter demo organizations' },
  admRequests: { title: 'Banking Requests', subtitle: 'Platform-wide workflow oversight across all companies and banks' },
  admRequestDetail: { title: 'Request Inspection', subtitle: 'System-wide request, document, and timeline record' },
  admChecklists: { title: 'Document Checklists', subtitle: 'Configure required documents per bank and request type' },
  admActivity: { title: 'Activity Logs', subtitle: 'Complete platform audit trail' },
  admCompliance: { title: 'Compliance Overview', subtitle: 'Informational PA-CB compliance posture' },
  admSettings: { title: 'System Settings & Demo Data', subtitle: 'Webhooks, alerts, and safe demo seed reset' },
  audOverview: { title: 'Auditor Overview', subtitle: 'Read-only compliance, AML, and workflow audit workspace' },
  audTransactions: { title: 'Transactions (Read-Only)', subtitle: 'Inward remittance ledger audit view' },
  audRequests: { title: 'Banking Requests (Read-Only)', subtitle: 'Inspect submissions, document versions, and bank decisions' },
  audRequestDetail: { title: 'Audit Request Record', subtitle: 'Read-only inspection of documents, queries, and timeline' },
  audDocuments: { title: 'Document Audit Registry', subtitle: 'Read-only review of uploaded trade documents and versions' },
  audAml: { title: 'AML Review Queue (Read-Only)', subtitle: 'Read-only compliance inspection of flagged transactions' },
  audCompliance: { title: 'Compliance Records (Read-Only)', subtitle: 'Informational PA-CB posture and FIRC register' },
  audActivity: { title: 'Audit Activity Logs', subtitle: 'Filterable append-only platform event log' },
  audExports: { title: 'Audit Exports', subtitle: 'Downloadable demo audit ZIP packages' },
  audProfile: { title: 'Auditor Profile', subtitle: 'Compliance Auditor identity and read-only enforcement' },
  dashboard: { title: 'Overview', subtitle: 'Cross-border collections and reconciliation' },
  transactions: { title: 'Transactions', subtitle: 'Inward remittance ledger' },
  settlement: { title: 'Settlements', subtitle: 'Simulated AD-I batch tracking' },
  virtualAccounts: { title: 'Virtual Accounts', subtitle: 'Masked demo collection details' },
  fxEngine: { title: 'FX Engine', subtitle: 'Indicative demo exchange rates & conversion calculator' },
  payouts: { title: 'Vendor Payouts', subtitle: 'Outward remittance ledger' },
  customers: { title: 'Customers', subtitle: 'International buyers directory' },
  firc: { title: 'FIRC Tracker', subtitle: 'e-FIRC status tracking' },
  fraud: { title: 'Risk & AML Queue', subtitle: 'Manual compliance review' },
  compliance: { title: 'Compliance', subtitle: 'Informational PA-CB posture' },
  settings: { title: 'Settings', subtitle: 'Platform & webhook configuration' },
};

const ROLE_BADGE_MAP = {
  admin: 'badge-green',
  bank_officer: 'badge-blue',
  customer: 'badge-mint',
  auditor: 'badge-amber',
};

export default function Navbar({
  exporter,
  exporters = [],
  onExporterChange,
  currentPage,
  onNavigate,
  onOpenMobileMenu,
  globalSearch = '',
  onGlobalSearchChange,
}) {
  const { currency } = useCurrency();
  const {
    currentUser,
    userCompany,
    userBank,
    demoMode,
    isAdmin,
    isAuditor,
    isCustomer,
    isBankOfficer,
    unreadCount,
    tradeWorkspace,
    activeTradeMode,
    setActiveTradeMode,
    logout,
  } = usePayOrbit();

  const canSwitchExporter = (isAdmin || isAuditor) && exporters.length > 1 && onExporterChange;
  const meta = PAGE_META[currentPage] || { title: 'Overview', subtitle: '' };

  return (
    <header
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '0.85rem 2rem',
        background: 'var(--surface-elevated)',
        borderBottom: '1px solid var(--border)',
        gap: '1rem',
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-ghost mobile-menu-btn"
          style={{ padding: '0.45rem 0.6rem' }}
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <IconMenu width={18} height={18} />
        </button>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--text-primary)' }}>
              {meta.title}
            </span>
            <span style={{ color: 'var(--border)' }}>/</span>
            {canSwitchExporter ? (
              <select
                className="form-input"
                style={{ width: 'auto', padding: '0.25rem 0.6rem', fontSize: '0.82rem', fontWeight: 500 }}
                value={exporter?.id || ''}
                onChange={(e) => onExporterChange(e.target.value)}
              >
                {exporters.map((exp) => (
                  <option key={exp.id} value={exp.id}>
                    {exp.businessName}
                  </option>
                ))}
              </select>
            ) : (
              <span style={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {userCompany?.legalName || userBank?.displayName || exporter?.businessName || 'PayOrbit Workspace'}
              </span>
            )}
          </div>
          {meta.subtitle && (
            <div className="detail-label" style={{ fontSize: '0.73rem', marginTop: '1px' }}>
              {meta.subtitle}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
        {(isCustomer || isBankOfficer || isAdmin || isAuditor) && onGlobalSearchChange && (
          <div style={{ position: 'relative', width: '210px', maxWidth: '100%' }}>
            <span
              style={{
                position: 'absolute',
                left: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
                pointerEvents: 'none',
                display: 'inline-flex',
              }}
            >
              <IconSearch width={14} height={14} />
            </span>
            <input
              type="text"
              className="form-input"
              placeholder="Search requests..."
              value={globalSearch}
              onChange={(e) => {
                onGlobalSearchChange(e.target.value);
                if (e.target.value.trim()) {
                  if (isCustomer && currentPage !== 'custRequests') onNavigate?.('custRequests');
                  else if (isBankOfficer && currentPage !== 'offInbox') onNavigate?.('offInbox');
                  else if (isAdmin && currentPage !== 'admRequests') onNavigate?.('admRequests');
                  else if (isAuditor && currentPage !== 'audRequests') onNavigate?.('audRequests');
                }
              }}
              style={{ padding: '0.38rem 0.7rem 0.38rem 2rem', fontSize: '0.8rem' }}
            />
          </div>
        )}

        {demoMode && (
          <span
            className="badge badge-amber"
            title="All bank submissions, approvals, and settlements are simulated demo data"
          >
            Demo mode
          </span>
        )}

        {isCustomer && tradeWorkspace?.isDualRole && (
          <div
            data-testid="navbar-workspace-switcher"
            style={{
              display: 'inline-flex',
              padding: '2px',
              borderRadius: '999px',
              border: '1px solid var(--border)',
              background: 'var(--surface)',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setActiveTradeMode('IMPORT');
                onNavigate?.('tradeImportOverview');
              }}
              style={{
                border: 'none',
                borderRadius: '999px',
                padding: '0.24rem 0.65rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                background: activeTradeMode === 'IMPORT' ? 'var(--primary)' : 'transparent',
                color: activeTradeMode === 'IMPORT' ? 'var(--white)' : 'var(--text-secondary)',
              }}
            >
              Import
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTradeMode('EXPORT');
                onNavigate?.('tradeExportOverview');
              }}
              style={{
                border: 'none',
                borderRadius: '999px',
                padding: '0.24rem 0.65rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                background: activeTradeMode === 'EXPORT' ? 'var(--primary)' : 'transparent',
                color: activeTradeMode === 'EXPORT' ? 'var(--white)' : 'var(--text-secondary)',
              }}
            >
              Export
            </button>
          </div>
        )}

        <span className="badge badge-neutral">{currency}</span>

        <button
          type="button"
          className="btn btn-ghost"
          style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem', position: 'relative' }}
          onClick={() => {
            if (isCustomer) onNavigate?.('custNotifications');
            else if (isBankOfficer) onNavigate?.('offNotifications');
          }}
          title="Notifications"
          aria-label="View notifications"
        >
          <IconBell width={15} height={15} />
          {unreadCount > 0 && (
            <span
              style={{
                background: 'var(--accent-solid)',
                color: 'var(--white)',
                fontSize: '0.66rem',
                fontWeight: 700,
                borderRadius: '999px',
                padding: '1px 6px',
              }}
            >
              {unreadCount}
            </span>
          )}
        </button>

        <span className={`badge ${ROLE_BADGE_MAP[currentUser?.role] || 'badge-neutral'}`}>
          {currentUser?.name ? `${currentUser.name} · ` : ''}
          {currentUser?.role === 'customer' ? 'Importer / Exporter' : currentUser?.title || currentUser?.role}
        </span>

        <button className="btn btn-ghost" style={{ padding: '0.35rem 0.78rem', fontSize: '0.78rem' }} onClick={logout}>
          Sign out
        </button>
      </div>
    </header>
  );
}
