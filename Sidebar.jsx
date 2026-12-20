import React, { useState } from 'react';
import { useCurrency } from './CurrencyContext.jsx';
import { usePayOrbit } from './PayOrbitContext.jsx';
import {
  BrandMark,
  IconHome,
  IconArrows,
  IconBank,
  IconGlobe,
  IconSend,
  IconUsers,
  IconUser,
  IconFile,
  IconFolder,
  IconPlusCircle,
  IconBell,
  IconShield,
  IconCheckSquare,
  IconSettings,
  IconDownload,
  IconRefresh,
  IconSun,
  IconMoon,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconAlert,
} from './Icons.jsx';

export default function Sidebar({
  currentPage,
  onNavigate,
  summary,
  exporter,
  theme,
  onThemeToggle,
  collapsed = false,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
}) {
  const { currency, toggleCurrency, rates, isLive, isRefreshing, lastUpdated, fxSource, refreshRates } = useCurrency();
  const {
    downloadAuditPack,
    isCustomer,
    isBankOfficer,
    isAdmin,
    isAuditor,
    userCompany,
    userBank,
    requests,
    unreadCount,
    tradeWorkspace,
    activeTradeMode,
    setActiveTradeMode,
  } = usePayOrbit();
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [startDate, setStartDate] = useState('2025-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [isGenerating, setIsGenerating] = useState(false);
  const [auditResult, setAuditResult] = useState(null);

  const isImportActive = activeTradeMode === 'IMPORT';
  const tradeNavItems = isImportActive
    ? [
        { key: 'tradeImportOverview', Icon: IconHome, label: 'Import Dashboard' },
        { key: 'tradeImportProducts', Icon: IconGlobe, label: 'Import Products' },
        { key: 'tradeImportOnboarding', Icon: IconCheckSquare, label: 'Importer Onboarding' },
        { key: 'tradeIntelHs', Icon: IconFile, label: 'HS Code Intelligence' },
        { key: 'tradeIntelTariffs', Icon: IconShield, label: 'Tariff & FTA Lookup' },
        { key: 'tradeSchemes', Icon: IconSend, label: 'Government Schemes' },
        { key: 'tradeCalculators', Icon: IconDownload, label: 'Cost & Market Engine' },
        { key: 'tradeFxIntel', Icon: IconRefresh, label: 'Live FX Intelligence' },
        { key: 'tradeDocVault', Icon: IconFolder, label: 'Document Vault' },
        { key: 'tradeDocIntel', Icon: IconFile, label: 'Document Intelligence' },
        { key: 'tradeDocValidation', Icon: IconCheckSquare, label: 'Document Validation' },
        { key: 'tradeDocWorkflows', Icon: IconShield, label: 'Document Workflows' },
        { key: 'tradeTemplates', Icon: IconFile, label: 'Template Library' },
        { key: 'tradeDocPrep', Icon: IconPlusCircle, label: 'Document Preparation' },
        { key: 'tradeDocEditor', Icon: IconCheckSquare, label: 'Document Editor' },
        { key: 'tradeBankingRequests', Icon: IconBank, label: 'Trade Banking Center' },
      ]
    : [
        { key: 'tradeExportOverview', Icon: IconHome, label: 'Export Dashboard' },
        { key: 'tradeExportProducts', Icon: IconGlobe, label: 'Export Products' },
        { key: 'tradeExportOnboarding', Icon: IconCheckSquare, label: 'Exporter Onboarding' },
        { key: 'tradeIntelHs', Icon: IconFile, label: 'HS Code Intelligence' },
        { key: 'tradeIntelTariffs', Icon: IconShield, label: 'Tariff & FTA Lookup' },
        { key: 'tradeSchemes', Icon: IconSend, label: 'Government Schemes' },
        { key: 'tradeCalculators', Icon: IconDownload, label: 'Cost & Market Engine' },
        { key: 'tradeFxIntel', Icon: IconRefresh, label: 'Live FX Intelligence' },
        { key: 'tradeDocVault', Icon: IconFolder, label: 'Document Vault' },
        { key: 'tradeDocIntel', Icon: IconFile, label: 'Document Intelligence' },
        { key: 'tradeDocValidation', Icon: IconCheckSquare, label: 'Document Validation' },
        { key: 'tradeDocWorkflows', Icon: IconShield, label: 'Document Workflows' },
        { key: 'tradeTemplates', Icon: IconFile, label: 'Template Library' },
        { key: 'tradeDocPrep', Icon: IconPlusCircle, label: 'Document Preparation' },
        { key: 'tradeDocEditor', Icon: IconCheckSquare, label: 'Document Editor' },
        { key: 'tradeBankingRequests', Icon: IconBank, label: 'Trade Banking Center' },
      ];

  const customerNavItems = [
    { key: 'custOverview', Icon: IconBank, label: 'Banking Overview' },
    {
      key: 'custRequests',
      Icon: IconArrows,
      label: 'Banking Requests',
      badge: summary?.pendingRequestsCount > 0 ? summary.pendingRequestsCount : null,
    },
    { key: 'custCreate', Icon: IconPlusCircle, label: 'Create Request' },
    { key: 'custDocuments', Icon: IconFolder, label: 'Documents' },
    {
      key: 'custNotifications',
      Icon: IconBell,
      label: 'Notifications',
      badge: unreadCount > 0 ? unreadCount : null,
    },
    { key: 'custProfile', Icon: IconUser, label: 'Company Profile' },
  ];

  const officerInboxCount = requests.filter((r) => ['SUBMITTED', 'RESUBMITTED'].includes(r.status)).length;
  const officerUnderReviewCount = requests.filter((r) => r.status === 'UNDER_REVIEW').length;
  const officerActionCount = requests.filter((r) => r.status === 'ACTION_REQUIRED').length;

  const officerOpsNavItems = [
    { key: 'offOverview', Icon: IconHome, label: 'Overview' },
    {
      key: 'offInbox',
      Icon: IconArrows,
      label: 'Request Inbox',
      badge: officerInboxCount > 0 ? officerInboxCount : null,
    },
    {
      key: 'offUnderReview',
      Icon: IconClock,
      label: 'Under Review',
      badge: officerUnderReviewCount > 0 ? officerUnderReviewCount : null,
    },
    {
      key: 'offActionRequired',
      Icon: IconAlert,
      label: 'Action Required',
      badge: officerActionCount > 0 ? officerActionCount : null,
    },
    { key: 'offApproved', Icon: IconCheckSquare, label: 'Approved' },
    { key: 'offProcessing', Icon: IconRefresh, label: 'Processing' },
    { key: 'offCompleted', Icon: IconBank, label: 'Completed' },
  ];

  const officerDirNavItems = [
    { key: 'offTradeDashboard', Icon: IconHome, label: 'Trade Officer Dashboard' },
    { key: 'offTradeInbox', Icon: IconBank, label: 'Trade Officer Inbox' },
    { key: 'offCustomers', Icon: IconUsers, label: 'Customers' },
    { key: 'offDocVault', Icon: IconFolder, label: 'Trade Document Vault' },
    { key: 'offDocIntel', Icon: IconFile, label: 'Document Intelligence' },
    { key: 'offDocValidation', Icon: IconCheckSquare, label: 'Document Validation' },
    { key: 'offDocWorkflows', Icon: IconShield, label: 'Document Workflows' },
    { key: 'offTemplates', Icon: IconFile, label: 'Template Library' },
    { key: 'offDocPrep', Icon: IconPlusCircle, label: 'Prepared Drafts (RO)' },
    { key: 'offDocEditor', Icon: IconFile, label: 'Document Editor (RO)' },
    {
      key: 'offNotifications',
      Icon: IconBell,
      label: 'Notifications',
      badge: unreadCount > 0 ? unreadCount : null,
    },
    { key: 'offProfile', Icon: IconUser, label: 'Profile' },
  ];

  const adminNavItems = [
    { key: 'admOverview', Icon: IconHome, label: 'Overview' },
    { key: 'admUsers', Icon: IconUsers, label: 'Users' },
    { key: 'admBanks', Icon: IconBank, label: 'Banks' },
    { key: 'admCompanies', Icon: IconGlobe, label: 'Companies' },
    {
      key: 'admRequests',
      Icon: IconArrows,
      label: 'Banking Requests',
      badge: requests.length > 0 ? requests.length : null,
    },
    { key: 'admDocVault', Icon: IconFolder, label: 'Trade Document Vault' },
    { key: 'admDocIntel', Icon: IconFile, label: 'Document Intelligence' },
    { key: 'admDocValidation', Icon: IconCheckSquare, label: 'Validation & Rules' },
    { key: 'admDocWorkflows', Icon: IconShield, label: 'Document Workflows' },
    { key: 'admTemplates', Icon: IconFile, label: 'Template Library' },
    { key: 'admDocPrep', Icon: IconSettings, label: 'Prefill Governance' },
    { key: 'admTradeRequestTypes', Icon: IconBank, label: 'Request Types Config' },
    { key: 'admChecklists', Icon: IconCheckSquare, label: 'Checklists' },
    { key: 'admActivity', Icon: IconClock, label: 'Activity Logs' },
    { key: 'admCompliance', Icon: IconShield, label: 'Compliance' },
    { key: 'admSettings', Icon: IconSettings, label: 'Settings' },
  ];

  const auditorNavItems = [
    { key: 'audOverview', Icon: IconHome, label: 'Overview' },
    { key: 'audTransactions', Icon: IconArrows, label: 'Transactions' },
    {
      key: 'audRequests',
      Icon: IconFile,
      label: 'Banking Requests',
      badge: requests.length > 0 ? requests.length : null,
    },
    { key: 'audDocuments', Icon: IconFolder, label: 'Documents' },
    { key: 'audDocVault', Icon: IconFolder, label: 'Trade Doc Vault (RO)' },
    { key: 'audDocIntel', Icon: IconFile, label: 'Doc Intelligence (RO)' },
    { key: 'audDocValidation', Icon: IconCheckSquare, label: 'Doc Validation (RO)' },
    { key: 'audDocWorkflows', Icon: IconShield, label: 'Doc Workflows (RO)' },
    { key: 'audTemplates', Icon: IconFile, label: 'Templates (RO)' },
    { key: 'audDocPrep', Icon: IconFile, label: 'Prepared Drafts (RO)' },
    { key: 'audDocEditor', Icon: IconFile, label: 'Document Editor (RO)' },
    { key: 'audTradeRequests', Icon: IconBank, label: 'Trade Banking (RO)' },
    { key: 'audAml', Icon: IconAlert, label: 'AML Review' },
    { key: 'audCompliance', Icon: IconShield, label: 'Compliance Records' },
    { key: 'audActivity', Icon: IconClock, label: 'Activity Logs' },
    { key: 'audExports', Icon: IconDownload, label: 'Audit Exports' },
    { key: 'audProfile', Icon: IconUser, label: 'Profile' },
  ];

  const mainNavItems = [
    { key: 'dashboard', Icon: IconHome, label: 'Treasury Overview' },
    { key: 'transactions', Icon: IconArrows, label: 'Transactions', badge: summary?.totalTransactions },
    { key: 'settlement', Icon: IconBank, label: 'Settlements' },
    { key: 'virtualAccounts', Icon: IconGlobe, label: 'Virtual Accounts' },
    { key: 'fxEngine', Icon: IconRefresh, label: 'FX Engine' },
    { key: 'payouts', Icon: IconSend, label: 'Vendor Payouts' },
    { key: 'customers', Icon: IconUsers, label: 'Buyers & Entities' },
    { key: 'firc', Icon: IconFile, label: 'FIRC Tracker', badge: summary?.pendingFircs > 0 ? summary.pendingFircs : null },
    { key: 'fraud', Icon: IconShield, label: 'AML Review Queue' },
  ];

  const handleGenerateAuditPack = async () => {
    setIsGenerating(true);
    setAuditResult(null);
    const result = await downloadAuditPack({ startDate, endDate });
    setIsGenerating(false);
    setAuditResult(result);
  };

  const handleLinkClick = (key) => {
    onNavigate?.(key);
    onCloseMobile?.();
  };

  const renderLink = ({ key, Icon, label, badge }) => {
    const isActive =
      currentPage === key ||
      (key === 'custRequests' && currentPage === 'custRequestDetail') ||
      (key === 'offInbox' && currentPage === 'offRequestDetail') ||
      (key === 'admRequests' && currentPage === 'admRequestDetail') ||
      (key === 'audRequests' && currentPage === 'audRequestDetail');
    return (
      <div
        key={key}
        id={`nav-${key}`}
        role="button"
        tabIndex={0}
        title={collapsed ? label : undefined}
        className={`sidebar-link ${isActive ? 'active' : ''}`}
        onClick={() => handleLinkClick(key)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleLinkClick(key);
          }
        }}
        style={{ margin: '3px 0' }}
      >
        <span className="sidebar-link-icon">
          <Icon />
        </span>
        {!collapsed && <span>{label}</span>}
        {!collapsed && badge ? <span className="sidebar-link-badge">{badge}</span> : null}
      </div>
    );
  };

  const orgName = userCompany?.legalName || userBank?.displayName || exporter?.businessName;
  const orgSub = isBankOfficer
    ? `${userBank?.shortCode || 'DEMO'} · Simulated Bank`
    : `IEC ${userCompany?.iecCode || exporter?.iecCode || 'Demo'}`;

  return (
    <>
      <div
        className={`sidebar-mobile-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-logo">
          <div className="sidebar-brand-group">
            <BrandMark size={32} />
            {!collapsed && (
              <div>
                <div className="sidebar-logo-text">PayOrbit</div>
                <div className="sidebar-logo-badge">
                  {isCustomer
                    ? 'Customer Portal'
                    : isBankOfficer
                    ? 'Bank Officer Portal'
                    : isAdmin
                    ? 'Admin Portal'
                    : isAuditor
                    ? 'Compliance Auditor'
                    : 'Banking Orchestration'}
                </div>
              </div>
            )}
          </div>
          {onToggleCollapse && (
            <button
              type="button"
              className="sidebar-collapse-btn"
              onClick={onToggleCollapse}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <IconChevronRight width={14} height={14} /> : <IconChevronLeft width={14} height={14} />}
            </button>
          )}
        </div>

        <div className="sidebar-scroll-container">
          <nav style={{ padding: '0 10px 18px' }}>
            {isCustomer ? (
              <>
                {!collapsed && (
                  <div
                    style={{
                      marginBottom: '12px',
                      padding: '8px',
                      borderRadius: '12px',
                      background: 'rgba(221, 245, 237, 0.08)',
                      border: '1px solid var(--sidebar-border)',
                    }}
                  >
                    <div style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.75, marginBottom: '6px' }}>
                      Trade Workspace Mode
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                      <button
                        type="button"
                        data-testid="sidebar-mode-import"
                        onClick={() => {
                          setActiveTradeMode('IMPORT');
                          const caps = tradeWorkspace?.capabilities || [];
                          if (caps.includes('IMPORTER')) {
                            handleLinkClick('tradeImportOverview');
                          } else {
                            handleLinkClick('tradeImportOnboarding');
                          }
                        }}
                        style={{
                          padding: '6px 8px',
                          borderRadius: '8px',
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: '0.76rem',
                          fontWeight: 600,
                          background: isImportActive ? 'var(--accent-solid)' : 'transparent',
                          color: isImportActive ? 'var(--white)' : 'var(--sidebar-text)',
                        }}
                      >
                        Importer
                      </button>
                      <button
                        type="button"
                        data-testid="sidebar-mode-export"
                        onClick={() => {
                          setActiveTradeMode('EXPORT');
                          const caps = tradeWorkspace?.capabilities || [];
                          if (caps.includes('EXPORTER')) {
                            handleLinkClick('tradeExportOverview');
                          } else {
                            handleLinkClick('tradeExportOnboarding');
                          }
                        }}
                        style={{
                          padding: '6px 8px',
                          borderRadius: '8px',
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: '0.76rem',
                          fontWeight: 600,
                          background: !isImportActive ? 'var(--accent-solid)' : 'transparent',
                          color: !isImportActive ? 'var(--white)' : 'var(--sidebar-text)',
                        }}
                      >
                        Exporter
                      </button>
                    </div>
                  </div>
                )}

                <div className="sidebar-section-title">
                  {collapsed ? 'Trade' : isImportActive ? 'Importer Workspace' : 'Exporter Workspace'}
                </div>
                {tradeNavItems.map(renderLink)}

                <div className="sidebar-section-title" style={{ marginTop: '14px' }}>
                  {collapsed ? 'Bank' : 'Banking & Requests'}
                </div>
                {customerNavItems.map(renderLink)}

                {!collapsed && summary?.actionRequiredCount > 0 && (
                  <div
                    onClick={() => handleLinkClick('custRequests')}
                    style={{
                      marginTop: '14px',
                      padding: '10px 12px',
                      borderRadius: '12px',
                      background: 'var(--action-warn-bg)',
                      border: '1px solid var(--action-warn-border)',
                      color: 'var(--action-warn-text)',
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                    }}
                  >
                    <strong style={{ display: 'block', marginBottom: '2px' }}>
                      {summary.actionRequiredCount} Action Required
                    </strong>
                    <span style={{ opacity: 0.85, fontSize: '0.72rem' }}>
                      Bank officer requested clarification.
                    </span>
                  </div>
                )}
              </>
            ) : isBankOfficer ? (
              <>
                <div className="sidebar-section-title">{collapsed ? 'Ops' : 'Bank Operations'}</div>
                {officerOpsNavItems.map(renderLink)}

                <div className="sidebar-section-title" style={{ marginTop: '12px' }}>
                  {collapsed ? 'Trade' : 'Trade Officer Workspace'}
                </div>
                {officerDirNavItems.slice(0, 2).map(renderLink)}

                <div className="sidebar-section-title" style={{ marginTop: '12px' }}>
                  {collapsed ? 'Dir' : 'Directory & Alerts'}
                </div>
                {officerDirNavItems.slice(2).map(renderLink)}
              </>
            ) : isAuditor ? (
              <>
                <div className="sidebar-section-title">{collapsed ? 'Audit' : 'Audit & Compliance'}</div>
                {auditorNavItems.map(renderLink)}
              </>
            ) : (
              <>
                <div className="sidebar-section-title">{collapsed ? 'Admin' : 'Administration'}</div>
                {adminNavItems.map(renderLink)}

                <div className="sidebar-section-title" style={{ marginTop: '12px' }}>
                  {collapsed ? 'Ops' : 'Treasury Modules'}
                </div>
                {mainNavItems.map(renderLink)}
              </>
            )}

            {!collapsed && summary && (
              <div style={{ marginTop: '16px', padding: '0 4px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {!isCustomer && !isBankOfficer && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 10px',
                      borderRadius: '10px',
                      background: 'var(--sidebar-surface)',
                      border: '1px solid var(--sidebar-border)',
                    }}
                  >
                    <span style={{ fontSize: '0.76rem', color: 'var(--sidebar-text)' }}>Compliance Score</span>
                    <strong style={{ fontSize: '0.84rem', color: 'var(--sidebar-emerald)', fontVariantNumeric: 'tabular-nums' }}>
                      {(summary.complianceHealthScore || 0).toFixed(0)}%
                    </strong>
                  </div>
                )}

                {!isCustomer && !isBankOfficer && !isAuditor && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setAuditResult(null);
                      setShowAuditModal(true);
                    }}
                    style={{
                      width: '100%',
                      justifyContent: 'flex-start',
                      fontSize: '0.8rem',
                      padding: '0.52rem 0.75rem',
                      background: 'var(--sidebar-surface)',
                      color: 'var(--white)',
                      border: '1px solid var(--sidebar-border)',
                    }}
                  >
                    <IconDownload />
                    <span>Export Audit Pack</span>
                  </button>
                )}

                <div className="currency-toggle-group">
                  <button
                    type="button"
                    className={`currency-toggle-btn ${currency === 'INR' ? 'active' : ''}`}
                    onClick={() => currency !== 'INR' && toggleCurrency()}
                  >
                    INR
                  </button>
                  <button
                    type="button"
                    className={`currency-toggle-btn ${currency === 'USD' ? 'active' : ''}`}
                    onClick={() => currency !== 'USD' && toggleCurrency()}
                  >
                    USD
                  </button>
                </div>
              </div>
            )}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div
            className="theme-toggle"
            onClick={onThemeToggle}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onThemeToggle?.();
            }}
            style={{ margin: '10px 12px', padding: '7px 10px', justifyContent: collapsed ? 'center' : 'space-between' }}
          >
            {!collapsed && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', fontWeight: 500 }}>
                {theme === 'dark' ? <IconMoon width={14} height={14} /> : <IconSun width={14} height={14} />}
                <span>{theme === 'dark' ? 'Dark theme' : 'Light theme'}</span>
              </div>
            )}
            <div className="theme-toggle-switch" />
          </div>

          {!collapsed && orgName && (
            <div style={{ padding: '0 14px 10px' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--sidebar-text-strong)', fontWeight: 600 }}>{orgName}</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--sidebar-text)', marginTop: '2px' }}>{orgSub}</div>
            </div>
          )}

          {!collapsed && (
            <div className="sidebar-ticker" title={lastUpdated ? `Source: ${fxSource} (${lastUpdated})` : 'Indicative fallback rates'}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <span style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--sidebar-emerald)' }}>
                  {isLive ? 'Indicative FX' : 'Simulated FX'}
                </span>
                <button
                  type="button"
                  onClick={refreshRates}
                  disabled={isRefreshing}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--sidebar-text)',
                    cursor: 'pointer',
                    fontSize: '0.7rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: 0,
                  }}
                  title="Refresh indicative FX rates"
                >
                  <IconRefresh width={12} height={12} />
                  <span>{isRefreshing ? 'Syncing' : 'Refresh'}</span>
                </button>
              </div>
              <div className="ticker-grid">
                <span>USD/INR <strong>{rates.INR.toFixed(2)}</strong></span>
                <span>EUR <strong>{rates.EUR.toFixed(2)}</strong></span>
                <span>AED <strong>{rates.AED.toFixed(2)}</strong></span>
                <span>GBP <strong>{rates.GBP.toFixed(2)}</strong></span>
              </div>
            </div>
          )}
        </div>
      </aside>

      {showAuditModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(7, 22, 20, 0.55)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 2000,
            padding: '1rem',
          }}
        >
          <div className="card animate-scale-in" style={{ width: '410px', maxWidth: '100%', padding: '1.5rem', marginBottom: 0 }}>
            <h2 className="card-title" style={{ marginBottom: '0.35rem', fontSize: '1.05rem' }}>Export Demo Audit Dossier</h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '1.15rem' }}>
              Bundle requests, document metadata, activity logs, FIRC registers, and batches into a ZIP archive.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1.1rem' }}>
              <div className="form-group">
                <label className="detail-label">Start Date</label>
                <input type="date" className="form-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="detail-label">End Date</label>
                <input type="date" className="form-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
            </div>

            {auditResult?.ok && (
              <div
                style={{
                  background: 'rgba(21, 128, 61, 0.1)',
                  border: '1px solid rgba(21, 128, 61, 0.25)',
                  padding: '0.7rem',
                  borderRadius: '10px',
                  fontSize: '0.8rem',
                  color: 'var(--success-400)',
                  marginBottom: '1rem',
                }}
              >
                Downloaded <strong>{auditResult.filename}</strong> ({auditResult.sizeBytes} bytes).
              </div>
            )}

            {auditResult && !auditResult.ok && (
              <div
                style={{
                  background: 'rgba(185, 28, 28, 0.1)',
                  border: '1px solid rgba(185, 28, 28, 0.25)',
                  padding: '0.7rem',
                  borderRadius: '10px',
                  fontSize: '0.8rem',
                  color: 'var(--danger-400)',
                  marginBottom: '1rem',
                }}
              >
                Failed to generate audit dossier. Please try again.
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleGenerateAuditPack} disabled={isGenerating}>
                {isGenerating ? 'Preparing ZIP...' : 'Download ZIP'}
              </button>
              <button className="btn btn-ghost" onClick={() => setShowAuditModal(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
