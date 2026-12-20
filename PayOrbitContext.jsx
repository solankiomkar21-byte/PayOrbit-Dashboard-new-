import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';

const PayOrbitContext = createContext();

const SESSION_KEY = 'payorbit_session_token';

const HISTORICAL_MONTHS_BY_EXPORTER = {
  'exp-1': [
    { month: 'Nov', inwardUsd: 78000, settledUsd: 74000 },
    { month: 'Dec', inwardUsd: 94500, settledUsd: 89000 },
    { month: 'Jan', inwardUsd: 108000, settledUsd: 101000 },
    { month: 'Feb', inwardUsd: 119000, settledUsd: 112500 },
  ],
  'exp-2': [
    { month: 'Nov', inwardUsd: 32000, settledUsd: 30000 },
    { month: 'Dec', inwardUsd: 41000, settledUsd: 39000 },
    { month: 'Jan', inwardUsd: 48500, settledUsd: 46000 },
    { month: 'Feb', inwardUsd: 52000, settledUsd: 50500 },
  ],
  'exp-3': [
    { month: 'Nov', inwardUsd: 14000, settledUsd: 14000 },
    { month: 'Dec', inwardUsd: 18000, settledUsd: 16500 },
    { month: 'Jan', inwardUsd: 21000, settledUsd: 19500 },
    { month: 'Feb', inwardUsd: 24000, settledUsd: 22000 },
  ],
};

export function PayOrbitProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(SESSION_KEY) || '');
  const [currentUser, setCurrentUser] = useState(null);
  const [userCompany, setUserCompany] = useState(null);
  const [userBank, setUserBank] = useState(null);
  const [demoMode, setDemoMode] = useState(true);
  const [authChecking, setAuthChecking] = useState(Boolean(localStorage.getItem(SESSION_KEY)));
  const [authError, setAuthError] = useState('');
  const [apiError, setApiError] = useState('');

  const [exporters, setExporters] = useState([]);
  const [exporterId, setExporterId] = useState('exp-1');
  const [companies, setCompanies] = useState([]);
  const [banks, setBanks] = useState([]);
  const [requests, setRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [syncTick, setSyncTick] = useState(0);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const [allCustomers, setAllCustomers] = useState([]);
  const [allTransactions, setAllTransactions] = useState([]);
  const [allBatches, setAllBatches] = useState([]);
  const [allPayouts, setAllPayouts] = useState([]);
  const [virtualAccounts, setVirtualAccounts] = useState([]);
  const [amlRules, setAmlRules] = useState([]);
  const [riskFlags, setRiskFlags] = useState([]);
  const [tradeWorkspace, setTradeWorkspace] = useState(null);
  const [activeTradeMode, setActiveTradeModeState] = useState('EXPORT');
  const [settings, setSettings] = useState({
    webhook: '',
    email: '',
    autoFirc: true,
    demoMode: true,
  });

  const resetLocalState = useCallback(() => {
    setCurrentUser(null);
    setUserCompany(null);
    setUserBank(null);
    setExporters([]);
    setCompanies([]);
    setBanks([]);
    setRequests([]);
    setNotifications([]);
    setUnreadCount(0);
    setAllCustomers([]);
    setAllTransactions([]);
    setAllBatches([]);
    setAllPayouts([]);
    setVirtualAccounts([]);
    setAmlRules([]);
    setRiskFlags([]);
    setTradeWorkspace(null);
  }, []);

  const setActiveTradeMode = useCallback(
    (nextMode) => {
      const normalized = String(nextMode || '').toUpperCase() === 'IMPORT' ? 'IMPORT' : 'EXPORT';
      setActiveTradeModeState(normalized);
      if (tradeWorkspace?.companyId) {
        localStorage.setItem(`payorbit_trade_mode_${tradeWorkspace.companyId}`, normalized);
      }
    },
    [tradeWorkspace?.companyId]
  );

  const authFetch = useCallback(
    async (url, options = {}) => {
      const headers = { ...(options.headers || {}) };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(url, { ...options, headers, credentials: 'include' });
      if (res.status === 401) {
        localStorage.removeItem(SESSION_KEY);
        setToken('');
        resetLocalState();
      }
      return res;
    },
    [token, resetLocalState]
  );

  const syncFromServer = useCallback(async () => {
    if (!token) return;
    try {
      const [stateRes, reqRes, notifRes, wsRes] = await Promise.all([
        authFetch('/api/state'),
        authFetch('/api/requests'),
        authFetch('/api/notifications'),
        authFetch('/api/trade/workspaces/summary'),
      ]);

      if (stateRes.ok) {
        const data = await stateRes.json();
        if (Array.isArray(data.exporters)) {
          setExporters(data.exporters);
          if (data.exporters.length && !data.exporters.some((e) => e.id === exporterId)) {
            setExporterId(data.exporters[0].id);
          }
        }
        if (Array.isArray(data.companies)) setCompanies(data.companies);
        if (Array.isArray(data.banks)) setBanks(data.banks);
        if (Array.isArray(data.customers)) setAllCustomers(data.customers);
        if (Array.isArray(data.transactions)) setAllTransactions(data.transactions);
        if (Array.isArray(data.batches)) setAllBatches(data.batches);
        if (Array.isArray(data.payouts)) setAllPayouts(data.payouts);
        if (Array.isArray(data.virtualAccounts)) setVirtualAccounts(data.virtualAccounts);
        if (Array.isArray(data.amlRules)) setAmlRules(data.amlRules);
        if (Array.isArray(data.riskFlags)) setRiskFlags(data.riskFlags);
        if (data.settings) setSettings(data.settings);
      }

      if (reqRes.ok) {
        const rData = await reqRes.json();
        if (Array.isArray(rData.requests)) setRequests(rData.requests);
      }

      if (notifRes.ok) {
        const nData = await notifRes.json();
        if (Array.isArray(nData.notifications)) setNotifications(nData.notifications);
        if (typeof nData.unreadCount === 'number') setUnreadCount(nData.unreadCount);
      }

      if (wsRes.ok) {
        const wsData = await wsRes.json();
        setTradeWorkspace(wsData);
        if (wsData?.companyId) {
          const savedMode = localStorage.getItem(`payorbit_trade_mode_${wsData.companyId}`);
          const caps = wsData.capabilities || [];
          if (savedMode === 'IMPORT' && caps.includes('IMPORTER')) {
            setActiveTradeModeState('IMPORT');
          } else if (savedMode === 'EXPORT' && caps.includes('EXPORTER')) {
            setActiveTradeModeState('EXPORT');
          } else {
            setActiveTradeModeState(wsData.defaultMode || 'EXPORT');
          }
        }
      }

      setSyncTick((t) => t + 1);
      setLastSyncedAt(new Date().toISOString());
    } catch (err) {
      console.error('Failed to load PayOrbit state from API:', err);
      setApiError('Unable to sync latest data from server.');
    }
  }, [token, authFetch, exporterId]);

  useEffect(() => {
    if (!token) {
      setAuthChecking(false);
      resetLocalState();
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/me', {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include',
        });
        if (!res.ok) {
          localStorage.removeItem(SESSION_KEY);
          if (!cancelled) {
            setToken('');
            resetLocalState();
          }
        } else {
          const data = await res.json();
          if (!cancelled) {
            setCurrentUser(data.user);
            setUserCompany(data.company || null);
            setUserBank(data.bank || null);
            setDemoMode(data.demoMode !== false);
            if (data.company?.exporterId) {
              setExporterId(data.company.exporterId);
            }
            await syncFromServer();
          }
        }
      } catch {
        if (!cancelled) resetLocalState();
      } finally {
        if (!cancelled) setAuthChecking(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, syncFromServer, resetLocalState]);

  // Cross-portal visibility-aware synchronization (syncs on focus/visibility & gentle 15s interval while active)
  useEffect(() => {
    if (!token || !currentUser) return;

    const handleSyncIfVisible = () => {
      if (document.visibilityState === 'visible') {
        syncFromServer();
      }
    };

    const interval = setInterval(handleSyncIfVisible, 15000);
    document.addEventListener('visibilitychange', handleSyncIfVisible);
    window.addEventListener('focus', handleSyncIfVisible);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleSyncIfVisible);
      window.removeEventListener('focus', handleSyncIfVisible);
    };
  }, [token, currentUser, syncFromServer]);

  const handleAuthSuccess = (data) => {
    localStorage.setItem(SESSION_KEY, data.token);
    setToken(data.token);
    setCurrentUser(data.user);
    setApiError('');
  };

  const login = async (email, password) => {
    setAuthError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Login failed');
        return false;
      }
      handleAuthSuccess(data);
      return true;
    } catch {
      setAuthError('Unable to reach PayOrbit API server.');
      return false;
    }
  };

  const demoLogin = async (email) => {
    setAuthError('');
    try {
      const res = await fetch('/api/auth/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Demo login failed');
        return false;
      }
      handleAuthSuccess(data);
      return true;
    } catch {
      setAuthError('Unable to reach PayOrbit API server.');
      return false;
    }
  };

  const register = async (payload) => {
    setAuthError('');
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Registration failed');
        return false;
      }
      handleAuthSuccess(data);
      return true;
    } catch {
      setAuthError('Unable to reach PayOrbit API server.');
      return false;
    }
  };

  const logout = async () => {
    if (token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      }).catch(() => {});
    }
    localStorage.removeItem(SESSION_KEY);
    setToken('');
    resetLocalState();
  };

  const isAdmin = currentUser?.role === 'admin';
  const isCustomer = currentUser?.role === 'customer';
  const isBankOfficer = currentUser?.role === 'bank_officer';
  const isAuditor = currentUser?.role === 'auditor';

  const exporter = exporters.find((e) => e.id === exporterId) || exporters[0] || {
    id: '',
    businessName: userCompany?.legalName || userBank?.displayName || 'PayOrbit Workspace',
    iecCode: userCompany?.iecCode || '—',
  };

  const customers = useMemo(
    () => allCustomers.filter((c) => !c.exporterId || c.exporterId === exporterId),
    [allCustomers, exporterId]
  );

  const transactions = useMemo(
    () => allTransactions.filter((t) => !t.exporterId || t.exporterId === exporterId),
    [allTransactions, exporterId]
  );

  const batches = useMemo(
    () => allBatches.filter((b) => !b.exporterId || b.exporterId === exporterId),
    [allBatches, exporterId]
  );

  const payouts = useMemo(
    () => allPayouts.filter((p) => !p.exporterId || p.exporterId === exporterId),
    [allPayouts, exporterId]
  );

  const runMutation = async (url, options = {}) => {
    setApiError('');
    const res = await authFetch(url, options);
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const msg = errBody.error || `Request failed (${res.status})`;
      setApiError(msg);
      return { ok: false, error: msg };
    }
    const data = await res.json().catch(() => ({}));
    await syncFromServer();
    return { ok: true, data };
  };

  const addCustomer = async (customerInput) =>
    runMutation('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ exporterId, ...customerInput }),
    });

  const addTransaction = async ({ buyer, corridor, amountUsd, method, purpose, requestId = null, currency = 'USD' }) =>
    runMutation('/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ exporterId, buyer, corridor, amountUsd, method, purpose, requestId, currency }),
    });

  const issueFirc = async (txId, payload = {}) =>
    runMutation(`/api/firc/${encodeURIComponent(txId)}/issue`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

  const updateFircStatus = async (txId, { status, note = '', availabilityDate = '' }) =>
    runMutation(`/api/firc/${encodeURIComponent(txId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, note, availabilityDate }),
    });

  const releaseBlockedTx = async (txId, note = '') =>
    runMutation(`/api/fraud/${encodeURIComponent(txId)}/release`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note }),
    });

  const reviewAmlFlag = async (flagId, { reviewStatus, reviewerNotes = '' }) =>
    runMutation(`/api/aml/${encodeURIComponent(flagId)}/review`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reviewStatus, reviewerNotes }),
    });

  const settlePendingBatch = async () =>
    runMutation('/api/settlements/settle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ exporterId }),
    });

  const updateSettlementStatus = async (batchId, { status, note = '' }) =>
    runMutation(`/api/settlements/${encodeURIComponent(batchId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, note }),
    });

  const addPayout = async (payload) =>
    runMutation('/api/payouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ exporterId, ...payload }),
    });

  const updatePayoutStatus = async (payoutId, { status, note = '' }) =>
    runMutation(`/api/payouts/${encodeURIComponent(payoutId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, note }),
    });

  const saveSettings = async (nextSettings) => {
    const result = await runMutation('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nextSettings),
    });
    if (result.ok && result.data) {
      setSettings(result.data);
      return true;
    }
    return false;
  };

  const markNotificationRead = async (notifId) => {
    const res = await authFetch(`/api/notifications/${encodeURIComponent(notifId)}/read`, {
      method: 'PATCH',
    });
    if (res.ok) await syncFromServer();
  };

  const markAllNotificationsRead = async () => {
    const res = await authFetch('/api/notifications/read-all', { method: 'POST' });
    if (res.ok) await syncFromServer();
  };

  const saveTradeOnboarding = async (companyId, modeKind, payload) => {
    const endpoint =
      modeKind === 'IMPORT'
        ? `/api/trade/workspaces/importer/${encodeURIComponent(companyId)}`
        : `/api/trade/workspaces/exporter/${encodeURIComponent(companyId)}`;
    const res = await authFetch(endpoint, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || 'Failed to save trade onboarding profile.' };
    setTradeWorkspace(data);
    setActiveTradeModeState(modeKind === 'IMPORT' ? 'IMPORT' : 'EXPORT');
    localStorage.setItem(`payorbit_trade_mode_${companyId}`, modeKind === 'IMPORT' ? 'IMPORT' : 'EXPORT');
    await syncFromServer();
    return { ok: true, workspace: data };
  };

  const updateCompanyCapabilities = async (companyId, capabilities) => {
    const res = await authFetch(`/api/trade/workspaces/capabilities/${encodeURIComponent(companyId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ capabilities }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || 'Failed to update capabilities.' };
    setTradeWorkspace(data);
    return { ok: true, workspace: data };
  };

  const saveTradeProduct = async (payload, existingProductId = null) => {
    const url = existingProductId
      ? `/api/trade/workspaces/products/${encodeURIComponent(existingProductId)}`
      : '/api/trade/workspaces/products';
    const res = await authFetch(url, {
      method: existingProductId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || 'Failed to save trade product.' };
    await syncFromServer();
    return { ok: true, product: data.product };
  };

  const saveComplianceDeadline = async (payload) => {
    const res = await authFetch('/api/trade/workspaces/deadlines', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || 'Failed to add deadline.' };
    await syncFromServer();
    return { ok: true, deadline: data.deadline };
  };

  const updateDeadlineStatus = async (deadlineId, status) => {
    const res = await authFetch(`/api/trade/workspaces/deadlines/${encodeURIComponent(deadlineId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || 'Failed to update deadline.' };
    await syncFromServer();
    return { ok: true, deadline: data.deadline };
  };

  const downloadAuditPack = async ({ startDate, endDate }) => {
    const params = new URLSearchParams({ exporterId: exporter?.id || exporterId, startDate, endDate });
    const res = await authFetch(`/api/audit-pack?${params.toString()}`);
    if (!res.ok) return { ok: false };
    const blob = await res.blob();
    const filename = `PayOrbit_Audit_Pack_${exporter?.id || exporterId}_${startDate}_to_${endDate}.zip`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return { ok: true, filename, sizeBytes: blob.size };
  };

  const summary = useMemo(() => {
    const isFircDone = (s) => s === 'Received / Recorded' || s === 'Issued';
    const totalInwardUsd = transactions.reduce((sum, tx) => sum + tx.amountUsd, 0);
    const settledUsd = transactions
      .filter((tx) => tx.status === 'Settled')
      .reduce((sum, tx) => sum + tx.amountUsd, 0);
    const pendingSettlementUsd = transactions
      .filter((tx) => tx.status === 'Pending')
      .reduce((sum, tx) => sum + tx.amountUsd, 0);
    const blockedCount = transactions.filter((tx) => tx.status === 'Blocked').length;
    const openAmlCount = riskFlags.filter((f) => f.reviewStatus !== 'Cleared' && f.status !== 'resolved').length;
    const pendingFircs = transactions.filter((tx) => !isFircDone(tx.fircStatus)).length;
    const totalOutwardUsd = payouts.reduce((sum, p) => sum + p.amountUsd, 0);

    const issuedRatio = transactions.length
      ? (transactions.length - pendingFircs) / transactions.length
      : 1;
    const blockedPenalty = blockedCount * 6;
    const complianceHealthScore = Math.max(50, Math.min(100, Math.round(70 + issuedRatio * 30 - blockedPenalty)));

    // Derive live monthly flow directly from persisted transactions (no silent hardcoded mix)
    const monthOrder = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const liveMonthlyMap = new Map();
    for (const tx of transactions) {
      const m = tx.month || 'Apr';
      const entry = liveMonthlyMap.get(m) || { month: m, inwardUsd: 0, settledUsd: 0, isSample: false };
      entry.inwardUsd += Number(tx.amountUsd || 0);
      if (tx.status === 'Settled') entry.settledUsd += Number(tx.amountUsd || 0);
      liveMonthlyMap.set(m, entry);
    }
    const liveMonthlySeries = Array.from(liveMonthlyMap.values()).sort(
      (a, b) => monthOrder.indexOf(a.month) - monthOrder.indexOf(b.month)
    );

    const corridorTotals = ['US', 'EU', 'UK', 'AE'].map((code) => {
      const cTx = transactions.filter((t) => t.corridor === code);
      return {
        corridor: code,
        volumeUsd: cTx.reduce((s, t) => s + t.amountUsd, 0),
        settledUsd: cTx.filter((t) => t.status === 'Settled').reduce((s, t) => s + t.amountUsd, 0),
        count: cTx.length,
      };
    });

    const historicalSampleSeries = (HISTORICAL_MONTHS_BY_EXPORTER[exporterId] || HISTORICAL_MONTHS_BY_EXPORTER['exp-1']).map(
      (h) => ({ ...h, isSample: true })
    );

    return {
      totalTransactions: transactions.length,
      totalInwardUsd,
      settledUsd,
      pendingSettlementUsd,
      totalOutwardUsd,
      netTreasuryUsd: settledUsd - totalOutwardUsd,
      blockedCount,
      openAmlCount,
      pendingFircs,
      complianceHealthScore,
      liquidationRate: totalInwardUsd > 0 ? Math.round((settledUsd / totalInwardUsd) * 100) : 0,
      liveMonthlySeries,
      historicalSampleSeries,
      flowSeries: [...historicalSampleSeries, ...liveMonthlySeries],
      corridorTotals,
      pendingRequestsCount: requests.filter((r) => !['COMPLETED', 'REJECTED', 'CANCELLED'].includes(r.status)).length,
      actionRequiredCount: requests.filter((r) => r.status === 'ACTION_REQUIRED').length,
    };
  }, [transactions, payouts, exporterId, requests]);

  return (
    <PayOrbitContext.Provider
      value={{
        token,
        currentUser,
        userCompany,
        userBank,
        demoMode,
        isAdmin,
        isCustomer,
        isBankOfficer,
        isAuditor,
        authChecking,
        authError,
        apiError,
        clearApiError: () => setApiError(''),
        authFetch,
        syncFromServer,
        syncTick,
        lastSyncedAt,
        login,
        demoLogin,
        register,
        logout,
        exporter,
        exporters,
        setExporterId,
        companies,
        banks,
        requests,
        notifications,
        unreadCount,
        markNotificationRead,
        markAllNotificationsRead,
        customers,
        addCustomer,
        transactions,
        addTransaction,
        issueFirc,
        updateFircStatus,
        releaseBlockedTx,
        reviewAmlFlag,
        virtualAccounts,
        amlRules,
        riskFlags,
        batches,
        settlePendingBatch,
        updateSettlementStatus,
        payouts,
        addPayout,
        updatePayoutStatus,
        settings,
        saveSettings,
        tradeWorkspace,
        activeTradeMode,
        setActiveTradeMode,
        saveTradeOnboarding,
        updateCompanyCapabilities,
        saveTradeProduct,
        saveComplianceDeadline,
        updateDeadlineStatus,
        downloadAuditPack,
        summary,
      }}
    >
      {children}
    </PayOrbitContext.Provider>
  );
}

export const usePayOrbit = () => useContext(PayOrbitContext);
