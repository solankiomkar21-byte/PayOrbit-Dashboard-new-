import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useCurrency } from './CurrencyContext.jsx';
import { usePayOrbit } from './PayOrbitContext.jsx';
import { RequestStatusBadge } from './components/StatusBadge.jsx';

const CORRIDOR_META = {
  US: { code: 'USD', label: 'US ACH & FedWire (Demo)', detail: 'Demo US Clearing · P0802' },
  EU: { code: 'EUR', label: 'EU SEPA Instant (Demo)', detail: 'Demo EU IBAN · P0803' },
  UK: { code: 'GBP', label: 'UK Faster Payments (Demo)', detail: 'Demo UK Clearing · P1006' },
  AE: { code: 'AED', label: 'UAE SWIFT Rail (Demo)', detail: 'Demo AE Corridor · P1006' },
};

export default function Dashboard({ onNavigate, onOpenRequest }) {
  const { format, currency, rates } = useCurrency();
  const { summary, batches, requests, transactions, payouts, riskFlags } = usePayOrbit();
  const [includeSampleHistory, setIncludeSampleHistory] = useState(false);
  const rate = rates[currency] ?? 1;

  const activeSeries = includeSampleHistory ? summary.flowSeries : summary.liveMonthlySeries;
  const flowChartData = activeSeries.map((d) => ({
    month: d.isSample ? `${d.month} (Sample)` : d.month,
    inward: Math.round(d.inwardUsd * rate),
    settled: Math.round(d.settledUsd * rate),
  }));

  const workflowStats = useMemo(() => ({
    total: requests.length,
    pendingReview: requests.filter((r) => ['SUBMITTED', 'UNDER_REVIEW', 'RESUBMITTED'].includes(r.status)).length,
    actionRequired: requests.filter((r) => r.status === 'ACTION_REQUIRED').length,
    approved: requests.filter((r) => r.status === 'APPROVED').length,
    processing: requests.filter((r) => r.status === 'PROCESSING').length,
    completed: requests.filter((r) => r.status === 'COMPLETED').length,
  }), [requests]);

  const requestStatusChart = useMemo(() => [
    { stage: 'Submitted', count: requests.filter((r) => ['SUBMITTED', 'RESUBMITTED'].includes(r.status)).length },
    { stage: 'Review', count: requests.filter((r) => r.status === 'UNDER_REVIEW').length },
    { stage: 'Query', count: requests.filter((r) => r.status === 'ACTION_REQUIRED').length },
    { stage: 'Approved', count: requests.filter((r) => r.status === 'APPROVED').length },
    { stage: 'Processing', count: requests.filter((r) => r.status === 'PROCESSING').length },
    { stage: 'Completed', count: requests.filter((r) => r.status === 'COMPLETED').length },
  ], [requests]);

  const currencyDistribution = useMemo(() => {
    const map = new Map();
    for (const r of requests) {
      const c = r.currency || 'USD';
      map.set(c, (map.get(c) || 0) + 1);
    }
    for (const t of transactions) {
      const c = t.currency || 'USD';
      map.set(c, (map.get(c) || 0) + 1);
    }
    return Array.from(map.entries()).map(([curr, count]) => ({ currency: curr, count }));
  }, [requests, transactions]);

  const completedSettlements = batches.filter((b) => b.status === 'COMPLETED' || b.status === 'Credited').length;
  const pendingSettlements = batches.filter((b) => ['PENDING', 'PROCESSING', 'ON_HOLD'].includes(b.status)).length;
  const openAmlFlags = riskFlags.filter((f) => f.reviewStatus !== 'Cleared' && f.status !== 'resolved');

  const tooltipStyle = {
    background: 'var(--surface-light)',
    border: '1px solid var(--border)',
    borderRadius: '10px',
    color: 'var(--text-primary)',
    fontSize: '12px',
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Unified Treasury & Workflow Overview</h1>
          <p className="page-subtitle">
            Reconciled view of banking requests, inward remittances, simulated settlements, and compliance posture.{' '}
            <span className="badge badge-amber" style={{ marginLeft: '6px' }}>Simulated Demo Ledger</span>
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button className="btn btn-ghost" onClick={() => onNavigate?.('firc')}>
            Pending FIRCs ({summary.pendingFircs})
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate?.('transactions')}>
            View Transactions
          </button>
        </div>
      </div>

      {/* A. Banking Workflow Metrics */}
      <div className="card" style={{ padding: '1rem 1.25rem' }}>
        <div className="card-header" style={{ marginBottom: '0.75rem' }}>
          <h2 className="card-title">Banking Workflow Pipeline (Live Persisted Requests)</h2>
          <span className="badge badge-mint">Persisted Records</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '0.75rem' }}>
          {[
            ['Total Requests', workflowStats.total, 'var(--text-primary)'],
            ['Pending Review', workflowStats.pendingReview, 'var(--warning-400)'],
            ['Action Required', workflowStats.actionRequired, 'var(--orange-400)'],
            ['Approved', workflowStats.approved, 'var(--success-400)'],
            ['Processing', workflowStats.processing, 'var(--info-400)'],
            ['Completed', workflowStats.completed, 'var(--primary-accent)'],
          ].map(([lbl, val, color]) => (
            <div key={lbl} style={{ padding: '0.7rem 0.9rem', borderRadius: '12px', background: 'var(--surface)', border: '1px solid var(--border)' }}>
              <div className="detail-label">{lbl}</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 700, color, marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>{val}</div>
            </div>
          ))}
        </div>
      </div>

      {/* B. Treasury Metrics */}
      <div className="metrics-grid">
        <div className="card metric-card">
          <div className="detail-label">Total Transaction Volume</div>
          <div className="metric-value">{format(summary.totalInwardUsd)}</div>
          <div className="metric-label">{summary.totalTransactions} persisted transactions</div>
        </div>

        <div className="card metric-card">
          <div className="detail-label">Settled Value & Settlements</div>
          <div className="metric-value" style={{ color: 'var(--success-400)' }}>{format(summary.settledUsd)}</div>
          <div className="metric-label" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem 0.75rem' }}>
            <span>{completedSettlements} completed batches</span>
            <span>{pendingSettlements} pending</span>
            <span>Pending funds: {format(summary.pendingSettlementUsd)}</span>
          </div>
        </div>

        <div className="card metric-card">
          <div className="detail-label">Vendor Payouts & Net Treasury</div>
          <div className="metric-value">{format(summary.totalOutwardUsd)}</div>
          <div className="metric-label">
            Net treasury after payouts: {format(summary.netTreasuryUsd)} · {summary.blockedCount} AML holds
          </div>
        </div>
      </div>

      {/* C. Analytics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '1.25rem', marginBottom: '1.25rem' }}>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Monthly Transaction Volume ({currency})</h2>
              <div className="detail-label">
                {includeSampleHistory ? 'Includes Nov–Feb Historical Sample Data + Persisted Months' : 'Persisted Ledger Months Only'}
              </div>
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeSampleHistory} onChange={(e) => setIncludeSampleHistory(e.target.checked)} />
              Include Sample History
            </label>
          </div>
          <div style={{ width: '100%', height: 230 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={flowChartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="inwardGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#073B36" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#073B36" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="settledGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#20A982" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#20A982" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={11} />
                <YAxis stroke="var(--text-muted)" fontSize={11} width={72} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area type="monotone" dataKey="inward" name="Inward" stroke="#073B36" strokeWidth={2} fill="url(#inwardGrad)" />
                <Area type="monotone" dataKey="settled" name="Settled" stroke="#20A982" strokeWidth={2} fill="url(#settledGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h2 className="card-title">Request Status & Currency Mix</h2>
            <span className="badge badge-mint">Persisted</span>
          </div>
          <div style={{ width: '100%', height: 230 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={requestStatusChart} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="stage" stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={11} allowDecimals={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Requests" fill="#20A982" radius={[7, 7, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.6rem' }}>
            <span className="detail-label">Currencies in use:</span>
            {currencyDistribution.map((c) => (
              <span key={c.currency} className="badge badge-neutral">{c.currency}: {c.count}</span>
            ))}
          </div>
        </div>
      </div>

      {/* D. Recent Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '1.25rem' }}>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h2 className="card-title">Recent Banking Requests</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {requests.slice(0, 4).map((r) => (
              <div
                key={r.id}
                onClick={() => onOpenRequest?.(r.id)}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 0.85rem', borderRadius: '10px', background: 'var(--surface)', border: '1px solid var(--border)', cursor: onOpenRequest ? 'pointer' : 'default' }}
              >
                <div>
                  <strong style={{ fontSize: '0.83rem' }}>{r.id} · {r.counterpartyName}</strong>
                  <div className="detail-label" style={{ fontSize: '0.72rem' }}>{r.currency} {r.amount}</div>
                </div>
                <RequestStatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h2 className="card-title">Recent Transactions & Settlements</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {transactions.slice(0, 3).map((t) => (
              <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 0.85rem', borderRadius: '10px', background: 'var(--surface)', border: '1px solid var(--border)' }}>
                <div>
                  <strong style={{ fontSize: '0.83rem' }}>{t.id} · {t.buyer}</strong>
                  <div className="detail-label" style={{ fontSize: '0.72rem' }}>{t.date} · {format(t.amountUsd)}</div>
                </div>
                <span className={`badge ${t.status === 'Settled' ? 'badge-green' : t.status === 'Blocked' ? 'badge-red' : 'badge-blue'}`}>{t.status}</span>
              </div>
            ))}
            {batches.slice(0, 2).map((b) => (
              <div key={b.batch} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 0.85rem', borderRadius: '10px', background: 'var(--mint-100)', border: '1px solid var(--border)' }}>
                <div>
                  <strong style={{ fontSize: '0.83rem' }}>Batch {b.batch}</strong>
                  <div className="detail-label" style={{ fontSize: '0.72rem' }}>{b.utr} · {format(b.amountUsd)}</div>
                </div>
                <span className="badge badge-mint">{b.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h2 className="card-title">Recent AML Flags & Corridors</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', marginBottom: '0.85rem' }}>
            {openAmlFlags.length === 0 ? (
              <div className="detail-label" style={{ padding: '0.5rem 0' }}>No open AML flags on record.</div>
            ) : (
              openAmlFlags.slice(0, 3).map((f) => (
                <div key={f.id} style={{ padding: '0.65rem 0.85rem', borderRadius: '10px', background: 'rgba(185,28,28,0.06)', border: '1px solid rgba(185,28,28,0.2)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.4rem' }}>
                    <strong style={{ fontSize: '0.82rem' }}>{f.transactionId || f.subjectId} · {f.category}</strong>
                    <span className="badge badge-red">{f.reviewStatus}</span>
                  </div>
                  <div className="detail-label" style={{ fontSize: '0.73rem', marginTop: '2px' }}>{f.reason}</div>
                </div>
              ))
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
            {summary.corridorTotals.map((c) => {
              const meta = CORRIDOR_META[c.corridor];
              return (
                <div key={c.corridor} style={{ padding: '0.6rem 0.75rem', borderRadius: '10px', background: 'var(--surface)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                    <strong>{meta.code}</strong>
                    <span>{c.count} txns</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.84rem', marginTop: '2px' }}>{format(c.volumeUsd)}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
