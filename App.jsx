import React, { useState, useEffect, lazy, Suspense } from 'react';
import Sidebar from './Sidebar.jsx';
import Navbar from './Navbar.jsx';
import LoginScreen from './LoginScreen.jsx';
import LoadingScreen from './LoadingScreen.jsx';
import { CurrencyProvider } from './CurrencyContext.jsx';
import { PayOrbitProvider, usePayOrbit } from './PayOrbitContext.jsx';

const Dashboard = lazy(() => import('./Dashboard.jsx'));
const Transactions = lazy(() => import('./Transactions.jsx'));
const Customers = lazy(() => import('./Customers.jsx'));
const Settlement = lazy(() => import('./Settlement.jsx'));
const VirtualAccounts = lazy(() => import('./VirtualAccounts.jsx'));
const FxEngine = lazy(() => import('./FxEngine.jsx'));
const Payouts = lazy(() => import('./Payouts.jsx'));
const Settings = lazy(() => import('./Settings.jsx'));
const FircTracker = lazy(() =>
  import('./ComplianceViews.jsx').then((m) => ({ default: m.FircTracker }))
);
const FraudBrain = lazy(() =>
  import('./ComplianceViews.jsx').then((m) => ({ default: m.FraudBrain }))
);
const ComplianceView = lazy(() =>
  import('./ComplianceViews.jsx').then((m) => ({ default: m.ComplianceView }))
);

// Phase 2 — Customer Portal views
const CustomerOverview = lazy(() => import('./portals/customer/CustomerOverview.jsx'));
const CustomerRequestsList = lazy(() => import('./portals/customer/CustomerRequestsList.jsx'));
const CreateRequestWizard = lazy(() => import('./portals/customer/CreateRequestWizard.jsx'));
const CustomerRequestDetail = lazy(() => import('./portals/customer/CustomerRequestDetail.jsx'));
const CustomerDocuments = lazy(() => import('./portals/customer/CustomerDocuments.jsx'));
const CustomerNotifications = lazy(() => import('./portals/customer/CustomerNotifications.jsx'));
const CustomerProfile = lazy(() => import('./portals/customer/CustomerProfile.jsx'));

// Global Trade OS Phase 2 — Importer & Exporter Workspaces
const TradeWorkspaceDashboard = lazy(() => import('./portals/trade/TradeWorkspaceDashboard.jsx'));
const TradeOnboardingWizard = lazy(() => import('./portals/trade/TradeOnboardingWizard.jsx'));
const TradeProductsManager = lazy(() => import('./portals/trade/TradeProductsManager.jsx'));
const HsIntelligenceView = lazy(() => import('./portals/trade/HsIntelligenceView.jsx'));
const TariffLookupView = lazy(() => import('./portals/trade/TariffLookupView.jsx'));
const SchemesView = lazy(() => import('./portals/trade/SchemesView.jsx'));
const TradeCostCalculatorsView = lazy(() => import('./portals/trade/TradeCostCalculatorsView.jsx'));
const LiveFxPanel = lazy(() => import('./portals/trade/LiveFxPanel.jsx'));
const TradeDocumentVaultView = lazy(() => import('./portals/trade/TradeDocumentVaultView.jsx'));
const TradeDocumentIntelligenceView = lazy(() => import('./portals/trade/TradeDocumentIntelligenceView.jsx'));
const TradeDocumentValidationView = lazy(() => import('./portals/trade/TradeDocumentValidationView.jsx'));
const TradeDocumentWorkflowView = lazy(() => import('./portals/trade/TradeDocumentWorkflowView.jsx'));
const TradeTemplateLibraryView = lazy(() => import('./portals/trade/TradeTemplateLibraryView.jsx'));
const TradeDocumentPreparationView = lazy(() => import('./portals/trade/TradeDocumentPreparationView.jsx'));
const TradeDocumentEditorView = lazy(() => import('./portals/trade/TradeDocumentEditorView.jsx'));
const TradeBankingRequestsView = lazy(() => import('./portals/trade/TradeBankingRequestsView.jsx'));
const OfficerBankingWorkspaceView = lazy(() => import('./portals/trade/OfficerBankingWorkspaceView.jsx'));

// Phase 3 — Bank Officer Portal views
const OfficerOverview = lazy(() => import('./portals/officer/OfficerOverview.jsx'));
const OfficerRequestInbox = lazy(() => import('./portals/officer/OfficerRequestInbox.jsx'));
const OfficerRequestDetail = lazy(() => import('./portals/officer/OfficerRequestDetail.jsx'));
const OfficerCustomers = lazy(() => import('./portals/officer/OfficerCustomers.jsx'));
const OfficerNotifications = lazy(() => import('./portals/officer/OfficerNotifications.jsx'));
const OfficerProfile = lazy(() => import('./portals/officer/OfficerProfile.jsx'));

// Phase 4 — Admin & Auditor Portals + Shared Audit Components
const SharedRequestsDirectory = lazy(() => import('./components/SharedRequestsDirectory.jsx'));
const SharedRequestInspector = lazy(() => import('./components/SharedRequestInspector.jsx'));
const SharedActivityLogs = lazy(() => import('./components/SharedActivityLogs.jsx'));

const AdminOverview = lazy(() => import('./portals/admin/AdminOverview.jsx'));
const AdminUsers = lazy(() => import('./portals/admin/AdminUsers.jsx'));
const AdminBanks = lazy(() => import('./portals/admin/AdminBanks.jsx'));
const AdminCompanies = lazy(() => import('./portals/admin/AdminCompanies.jsx'));
const AdminChecklists = lazy(() => import('./portals/admin/AdminChecklists.jsx'));
const AdminSystemSettings = lazy(() => import('./portals/admin/AdminSystemSettings.jsx'));

const AuditorOverview = lazy(() => import('./portals/auditor/AuditorOverview.jsx'));
const AuditorDocuments = lazy(() => import('./portals/auditor/AuditorDocuments.jsx'));
const AuditorExports = lazy(() => import('./portals/auditor/AuditorExports.jsx'));
const AuditorProfile = lazy(() => import('./portals/auditor/AuditorProfile.jsx'));

function AppShell() {
  const [currentPage, setCurrentPage] = useState('admOverview');
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [draftRequestId, setDraftRequestId] = useState(null);
  const [officerCompanyFilter, setOfficerCompanyFilter] = useState('');
  const [globalSearch, setGlobalSearch] = useState('');
  const [theme, setTheme] = useState('light');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tariffQuerySeed, setTariffQuerySeed] = useState(null);
  const [selectedIntelDocId, setSelectedIntelDocId] = useState('');
  const [selectedDraftEditorId, setSelectedDraftEditorId] = useState('');

  const {
    exporter,
    exporters,
    setExporterId,
    summary,
    currentUser,
    userCompany,
    activeTradeMode,
    isCustomer,
    isBankOfficer,
    isAuditor,
    authChecking,
    apiError,
    clearApiError,
  } = usePayOrbit();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!currentUser) return;
    setSelectedRequestId(null);
    setDraftRequestId(null);
    setOfficerCompanyFilter('');
    setGlobalSearch('');
    if (currentUser.role === 'customer') {
      const startImport = userCompany?.classification === 'importer' || activeTradeMode === 'IMPORT';
      setCurrentPage(startImport ? 'tradeImportOverview' : 'tradeExportOverview');
    } else if (currentUser.role === 'bank_officer') setCurrentPage('offOverview');
    else if (currentUser.role === 'auditor') setCurrentPage('audOverview');
    else setCurrentPage('admOverview');
  }, [currentUser?.id, currentUser?.role]);

  if (authChecking) {
    return <LoadingScreen subtitle="Verifying PayOrbit session & ledger..." />;
  }

  if (!currentUser) {
    return <LoginScreen />;
  }

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleOpenRequest = (id) => {
    setSelectedRequestId(id);
    if (isCustomer) setCurrentPage('custRequestDetail');
    else if (isBankOfficer) setCurrentPage('offRequestDetail');
    else if (isAuditor) setCurrentPage('audRequestDetail');
    else setCurrentPage('admRequestDetail');
  };

  const handleEditDraft = (id) => {
    setDraftRequestId(id);
    setCurrentPage('custCreate');
  };

  const handleNavigate = (pageKey) => {
    if (pageKey === 'custCreate') setDraftRequestId(null);
    if (pageKey !== 'offInbox') setOfficerCompanyFilter('');
    setCurrentPage(pageKey);
  };

  const renderCustomerPage = () => {
    switch (currentPage) {
      case 'custRequests':
        return (
          <CustomerRequestsList
            onOpenRequest={handleOpenRequest}
            onEditDraft={handleEditDraft}
            onCreateNew={() => handleNavigate('custCreate')}
            externalSearch={globalSearch}
          />
        );
      case 'custCreate':
        return (
          <CreateRequestWizard
            draftRequestId={draftRequestId}
            onCancel={() => handleNavigate('custRequests')}
            onSubmitted={(id) => {
              setDraftRequestId(null);
              handleOpenRequest(id);
            }}
          />
        );
      case 'custRequestDetail':
        return (
          <CustomerRequestDetail
            requestId={selectedRequestId}
            onBack={() => handleNavigate('custRequests')}
            onEditDraft={handleEditDraft}
          />
        );
      case 'tradeImportOverview':
        return (
          <TradeWorkspaceDashboard
            mode="IMPORT"
            onNavigate={handleNavigate}
            onOpenRequest={handleOpenRequest}
          />
        );
      case 'tradeImportProducts':
        return <TradeProductsManager mode="IMPORT" />;
      case 'tradeImportOnboarding':
        return (
          <TradeOnboardingWizard
            mode="IMPORT"
            onCompleted={() => handleNavigate('tradeImportOverview')}
          />
        );
      case 'tradeExportOverview':
        return (
          <TradeWorkspaceDashboard
            mode="EXPORT"
            onNavigate={handleNavigate}
            onOpenRequest={handleOpenRequest}
          />
        );
      case 'tradeExportProducts':
        return <TradeProductsManager mode="EXPORT" />;
      case 'tradeExportOnboarding':
        return (
          <TradeOnboardingWizard
            mode="EXPORT"
            onCompleted={() => handleNavigate('tradeExportOverview')}
          />
        );
      case 'tradeIntelHs':
        return (
          <HsIntelligenceView
            defaultDirection={activeTradeMode}
            onInspectTariff={(queryObj) => {
              setTariffQuerySeed(queryObj);
              handleNavigate('tradeIntelTariffs');
            }}
          />
        );
      case 'tradeIntelTariffs':
        return (
          <TariffLookupView
            initialQuery={tariffQuerySeed}
            defaultDirection={activeTradeMode}
          />
        );
      case 'tradeSchemes':
        return <SchemesView defaultDirection={activeTradeMode} />;
      case 'tradeCalculators':
        return <TradeCostCalculatorsView defaultMode={activeTradeMode} />;
      case 'tradeFxIntel':
        return <LiveFxPanel />;
      case 'tradeDocVault':
        return (
          <TradeDocumentVaultView
            onOpenIntelligence={(docId) => {
              setSelectedIntelDocId(docId);
              handleNavigate('tradeDocIntel');
            }}
          />
        );
      case 'tradeDocIntel':
        return <TradeDocumentIntelligenceView initialDocId={selectedIntelDocId} />;
      case 'tradeDocValidation':
        return <TradeDocumentValidationView />;
      case 'tradeDocWorkflows':
        return <TradeDocumentWorkflowView initialDocId={selectedIntelDocId} />;
      case 'tradeTemplates':
        return <TradeTemplateLibraryView readOnly />;
      case 'tradeDocPrep':
        return (
          <TradeDocumentPreparationView
            onOpenEditor={(draftId) => {
              setSelectedDraftEditorId(draftId);
              handleNavigate('tradeDocEditor');
            }}
          />
        );
      case 'tradeDocEditor':
        return (
          <TradeDocumentEditorView
            initialDraftId={selectedDraftEditorId}
            onBackToPrep={() => handleNavigate('tradeDocPrep')}
          />
        );
      case 'tradeBankingRequests':
        return <TradeBankingRequestsView />;
      case 'custDocuments':
        return <CustomerDocuments onOpenRequest={handleOpenRequest} />;
      case 'custNotifications':
        return <CustomerNotifications onOpenRequest={handleOpenRequest} />;
      case 'custProfile':
        return <CustomerProfile onNavigate={handleNavigate} />;
      case 'custOverview':
      default:
        return (
          <CustomerOverview
            onNavigate={handleNavigate}
            onOpenRequest={handleOpenRequest}
          />
        );
    }
  };

  const renderOfficerPage = () => {
    switch (currentPage) {
      case 'offInbox':
        return (
          <OfficerRequestInbox
            defaultStatus="ALL"
            title="Request Inbox"
            subtitle="All banking workflow submissions routed to your assigned demo bank."
            onOpenRequest={handleOpenRequest}
            externalSearch={globalSearch}
            companyFilter={officerCompanyFilter}
            onClearCompanyFilter={() => setOfficerCompanyFilter('')}
          />
        );
      case 'offUnderReview':
        return (
          <OfficerRequestInbox
            defaultStatus="UNDER_REVIEW"
            title="Under Review"
            subtitle="Requests currently undergoing document and compliance verification."
            onOpenRequest={handleOpenRequest}
            externalSearch={globalSearch}
          />
        );
      case 'offActionRequired':
        return (
          <OfficerRequestInbox
            defaultStatus="ACTION_REQUIRED"
            title="Action Required"
            subtitle="Requests with open queries awaiting customer response or corrected documents."
            onOpenRequest={handleOpenRequest}
            externalSearch={globalSearch}
          />
        );
      case 'offApproved':
        return (
          <OfficerRequestInbox
            defaultStatus="APPROVED"
            title="Approved Requests"
            subtitle="Approved requests ready to move into simulated processing."
            onOpenRequest={handleOpenRequest}
            externalSearch={globalSearch}
          />
        );
      case 'offProcessing':
        return (
          <OfficerRequestInbox
            defaultStatus="PROCESSING"
            title="Processing Queue"
            subtitle="Requests currently in simulated bank settlement processing."
            onOpenRequest={handleOpenRequest}
            externalSearch={globalSearch}
          />
        );
      case 'offCompleted':
        return (
          <OfficerRequestInbox
            defaultStatus="COMPLETED"
            title="Completed Requests"
            subtitle="Completed banking requests with simulated UTR references."
            onOpenRequest={handleOpenRequest}
            externalSearch={globalSearch}
          />
        );
      case 'offRequestDetail':
        return (
          <OfficerRequestDetail
            requestId={selectedRequestId}
            onBack={() => handleNavigate('offInbox')}
          />
        );
      case 'offCustomers':
        return (
          <OfficerCustomers
            onFilterByCompany={(compId) => {
              setOfficerCompanyFilter(compId);
              setCurrentPage('offInbox');
            }}
          />
        );
      case 'offNotifications':
        return <OfficerNotifications onOpenRequest={handleOpenRequest} />;
      case 'offDocVault':
        return (
          <TradeDocumentVaultView
            onOpenIntelligence={(docId) => {
              setSelectedIntelDocId(docId);
              handleNavigate('offDocIntel');
            }}
          />
        );
      case 'offDocIntel':
        return <TradeDocumentIntelligenceView initialDocId={selectedIntelDocId} />;
      case 'offDocValidation':
        return <TradeDocumentValidationView />;
      case 'offDocWorkflows':
        return <TradeDocumentWorkflowView initialDocId={selectedIntelDocId} readOnly />;
      case 'offTemplates':
        return <TradeTemplateLibraryView readOnly />;
      case 'offDocPrep':
        return (
          <TradeDocumentPreparationView
            readOnly
            onOpenEditor={(draftId) => {
              setSelectedDraftEditorId(draftId);
              handleNavigate('offDocEditor');
            }}
          />
        );
      case 'offDocEditor':
        return <TradeDocumentEditorView initialDraftId={selectedDraftEditorId} readOnly />;
      case 'offTradeDashboard':
        return <OfficerBankingWorkspaceView defaultTab="DASHBOARD" />;
      case 'offTradeInbox':
        return <OfficerBankingWorkspaceView defaultTab="INBOX" />;
      case 'offProfile':
        return <OfficerProfile />;
      case 'offOverview':
      default:
        return (
          <OfficerOverview
            onNavigate={handleNavigate}
            onOpenRequest={handleOpenRequest}
          />
        );
    }
  };

  const renderAuditorPage = () => {
    switch (currentPage) {
      case 'audTransactions':
        return <Transactions onOpenRequest={handleOpenRequest} />;
      case 'audRequests':
        return (
          <SharedRequestsDirectory
            title="Banking Requests (Audit View)"
            subtitle="Read-only platform-wide view of all customer submissions and bank decisions."
            onOpenRequest={handleOpenRequest}
            externalSearch={globalSearch}
            readOnly
          />
        );
      case 'audRequestDetail':
        return (
          <SharedRequestInspector
            requestId={selectedRequestId}
            onBack={() => handleNavigate('audRequests')}
            readOnly
          />
        );
      case 'audDocuments':
        return <AuditorDocuments onOpenRequest={handleOpenRequest} />;
      case 'audDocVault':
        return (
          <TradeDocumentVaultView
            readOnly
            onOpenIntelligence={(docId) => {
              setSelectedIntelDocId(docId);
              handleNavigate('audDocIntel');
            }}
          />
        );
      case 'audDocIntel':
        return <TradeDocumentIntelligenceView initialDocId={selectedIntelDocId} readOnly />;
      case 'audDocValidation':
        return <TradeDocumentValidationView readOnly />;
      case 'audDocWorkflows':
        return <TradeDocumentWorkflowView initialDocId={selectedIntelDocId} readOnly />;
      case 'audTemplates':
        return <TradeTemplateLibraryView readOnly />;
      case 'audDocPrep':
        return (
          <TradeDocumentPreparationView
            readOnly
            onOpenEditor={(draftId) => {
              setSelectedDraftEditorId(draftId);
              handleNavigate('audDocEditor');
            }}
          />
        );
      case 'audDocEditor':
        return <TradeDocumentEditorView initialDraftId={selectedDraftEditorId} readOnly />;
      case 'audTradeRequests':
        return <TradeBankingRequestsView readOnly />;
      case 'audAml':
        return <FraudBrain onOpenRequest={handleOpenRequest} />;
      case 'audCompliance':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <ComplianceView />
            <FircTracker onOpenRequest={handleOpenRequest} />
          </div>
        );
      case 'audActivity':
        return <SharedActivityLogs onOpenRequest={handleOpenRequest} readOnly />;
      case 'audExports':
        return <AuditorExports />;
      case 'audProfile':
        return <AuditorProfile />;
      case 'audOverview':
      default:
        return (
          <AuditorOverview
            onNavigate={handleNavigate}
            onOpenRequest={handleOpenRequest}
          />
        );
    }
  };

  const renderAdminPage = () => {
    switch (currentPage) {
      case 'admUsers':
        return <AdminUsers />;
      case 'admBanks':
        return <AdminBanks onConfigureChecklists={() => handleNavigate('admChecklists')} />;
      case 'admCompanies':
        return <AdminCompanies />;
      case 'admRequests':
        return (
          <SharedRequestsDirectory
            title="System-Wide Banking Requests"
            subtitle="Monitor all banking workflow requests across companies and demo banks."
            onOpenRequest={handleOpenRequest}
            externalSearch={globalSearch}
          />
        );
      case 'admRequestDetail':
        return (
          <SharedRequestInspector
            requestId={selectedRequestId}
            onBack={() => handleNavigate('admRequests')}
            readOnly={false}
          />
        );
      case 'admChecklists':
        return <AdminChecklists />;
      case 'admDocVault':
        return (
          <TradeDocumentVaultView
            onOpenIntelligence={(docId) => {
              setSelectedIntelDocId(docId);
              handleNavigate('admDocIntel');
            }}
          />
        );
      case 'admDocIntel':
        return <TradeDocumentIntelligenceView initialDocId={selectedIntelDocId} />;
      case 'admDocValidation':
        return <TradeDocumentValidationView />;
      case 'admDocWorkflows':
        return <TradeDocumentWorkflowView initialDocId={selectedIntelDocId} />;
      case 'admTemplates':
        return <TradeTemplateLibraryView />;
      case 'admDocPrep':
        return <TradeDocumentPreparationView readOnly />;
      case 'admTradeRequestTypes':
        return <TradeBankingRequestsView adminConfigMode />;
      case 'admActivity':
        return <SharedActivityLogs onOpenRequest={handleOpenRequest} />;
      case 'admCompliance':
        return <ComplianceView />;
      case 'admSettings':
        return <AdminSystemSettings />;
      case 'dashboard':
        return <Dashboard onNavigate={handleNavigate} onOpenRequest={handleOpenRequest} />;
      case 'transactions':
        return <Transactions onOpenRequest={handleOpenRequest} />;
      case 'settlement':
        return <Settlement onOpenRequest={handleOpenRequest} />;
      case 'virtualAccounts':
        return <VirtualAccounts />;
      case 'fxEngine':
        return <FxEngine />;
      case 'payouts':
        return <Payouts />;
      case 'customers':
        return <Customers />;
      case 'firc':
        return <FircTracker onOpenRequest={handleOpenRequest} />;
      case 'fraud':
        return <FraudBrain onOpenRequest={handleOpenRequest} />;
      case 'compliance':
        return <ComplianceView />;
      case 'settings':
        return <Settings />;
      case 'admOverview':
      default:
        return (
          <AdminOverview
            onNavigate={handleNavigate}
            onOpenRequest={handleOpenRequest}
          />
        );
    }
  };

  const renderPage = () => {
    if (isCustomer) return renderCustomerPage();
    if (isBankOfficer) return renderOfficerPage();
    if (isAuditor) return renderAuditorPage();
    return renderAdminPage();
  };

  return (
    <div className="app-layout">
      <Sidebar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        summary={summary}
        exporter={exporter}
        theme={theme}
        onThemeToggle={toggleTheme}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />
      <div className="app-main-wrapper">
        <Navbar
          exporter={exporter}
          exporters={exporters}
          onExporterChange={setExporterId}
          currentPage={currentPage}
          onNavigate={handleNavigate}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          globalSearch={globalSearch}
          onGlobalSearchChange={setGlobalSearch}
        />
        <main className="main-content">
          {apiError && (
            <div
              role="alert"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.7rem 1rem',
                marginBottom: '1rem',
                borderRadius: '12px',
                background: 'rgba(185, 28, 28, 0.1)',
                border: '1px solid rgba(185, 28, 28, 0.25)',
                color: 'var(--danger-400)',
                fontSize: '0.84rem',
              }}
            >
              <span>{apiError}</span>
              <button type="button" className="btn btn-ghost" style={{ padding: '0.2rem 0.6rem', fontSize: '0.76rem' }} onClick={clearApiError}>
                Dismiss
              </button>
            </div>
          )}
          <Suspense fallback={<LoadingScreen inline subtitle="Loading workspace module..." />}>
            {renderPage()}
          </Suspense>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <CurrencyProvider>
      <PayOrbitProvider>
        <AppShell />
      </PayOrbitProvider>
    </CurrencyProvider>
  );
}

export default App;
