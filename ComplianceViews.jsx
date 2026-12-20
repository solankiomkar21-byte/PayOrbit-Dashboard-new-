import React, { useState } from 'react';
import { useCurrency } from './CurrencyContext.jsx';
import { usePayOrbit } from './PayOrbitContext.jsx';
import { IconDownload } from './Icons.jsx';

const FIRC_BADGE = {
  'Received / Recorded': 'badge-green',
  Issued: 'badge-green',
  'Under Verification': 'badge-blue',
  Pending: 'badge-amber',
  'Not Available': 'badge-red',
};

export function FircTracker({ onOpenRequest }) {
  const { format } = useCurrency();
  const { transactions, companies, updateFircStatus, isAdmin } = usePayOrbit();
  const [selectedTx, setSelectedTx] = useState(null);

  const getCustomerName = (tx) => {
    const c = companies.find((comp) => comp.id === tx.companyId || comp.exporterId === tx.exporterId);
    return c?.legalName || tx.buyer;
  };

  const downloadDemoSummary = (tx) => {
    const lines = [
      '================================================================',
      'PAYORBIT — DEMO / SAMPLE FIRC TRACKING SUMMARY',
      'IMPORTANT: PayOrbit does NOT issue official bank FIRC certificates.',
      'This file is a simulated workflow tracking summary for demo use only.',
      '================================================================',
      `FIRC Tracking Ref:  ${tx.fircId}`,
      `Related Transaction: ${tx.id}`,
      `Related Request:     ${tx.requestId || 'N/A'}`,
      `Customer Entity:     ${getCustomerName(tx)}`,
      `Counterparty:        ${tx.buyer}`,
      `Demo Bank Ref:       ${tx.adBank}`,
      `Purpose Code:        ${tx.purpose}`,
      `Amount:              ${tx.currency || 'USD'} ${tx.amount || tx.amountUsd}`,
      `FIRC Status:         ${tx.fircStatus}`,
      `Expected Avail:      ${tx.fircAvailabilityDate || 'Pending'}`,
      '',
      '--- TRACKING HISTORY ---',
      ...(tx.fircHistory || []).map((h) => `- ${h.timestamp} | ${h.status} | ${h.note}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DEMO_SAMPLE_FIRC_${tx.fircId}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">FIRC Tracking Register</h1>
          <p className="page-subtitle">
            Track simulated e-FIRC availability and bank references. PayOrbit coordinates tracking and does not issue official bank certificates.
          </p>
        </div>
        <span className="badge badge-amber">DEMO TRACKING · NOT AN OFFICIAL CERTIFICATE</span>
      </div>

      <div className="card">
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>FIRC Ref</th>
                <th>Transaction</th>
                <th>Banking Request</th>
                <th>Customer / Buyer</th>
                <th>Bank Ref</th>
                <th>Amount</th>
                <th>Expected Avail.</th>
                <th>FIRC Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => (
                <tr key={tx.id}>
                  <td style={{ fontWeight: 700 }}>{tx.fircId}</td>
                  <td>{tx.id}</td>
                  <td>
                    {tx.requestId ? (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: '0.2rem 0.5rem', fontSize: '0.74rem', color: 'var(--primary)' }}
                        onClick={() => onOpenRequest?.(tx.requestId)}
                      >
                        {tx.requestId}
                      </button>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{tx.buyer}</div>
                    <div className="detail-label" style={{ fontSize: '0.72rem' }}>{getCustomerName(tx)}</div>
                  </td>
                  <td className="detail-label">{tx.adBank}</td>
                  <td style={{ fontWeight: 700 }}>{format(tx.amountUsd)}</td>
                  <td className="detail-label">{tx.fircAvailabilityDate || 'Pending AML'}</td>
                  <td>
                    <span className={`badge ${FIRC_BADGE[tx.fircStatus] || 'badge-neutral'}`}>
                      {tx.fircStatus}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: '0.28rem 0.6rem', fontSize: '0.74rem' }}
                        onClick={() => downloadDemoSummary(tx)}
                      >
                        <IconDownload width={12} height={12} />
                        <span>Demo Summary</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: '0.28rem 0.6rem', fontSize: '0.74rem' }}
                        onClick={() => setSelectedTx(tx)}
                      >
                        History
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedTx && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(7,22,20,0.55)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2400, padding: '1rem' }} onClick={() => setSelectedTx(null)}>
          <div className="card animate-scale-in" style={{ width: '500px', maxWidth: '100%', marginBottom: 0 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <div>
                <h2 className="card-title">{selectedTx.fircId} · Activity History</h2>
                <div className="detail-label">Transaction {selectedTx.id} · DEMO TRACKING</div>
              </div>
              <span className={`badge ${FIRC_BADGE[selectedTx.fircStatus] || 'badge-neutral'}`}>{selectedTx.fircStatus}</span>
            </div>

            <div className="timeline-list" style={{ marginBottom: '1rem' }}>
              {(selectedTx.fircHistory || []).map((h, i) => (
                <div key={i} className="timeline-item">
                  <span className="timeline-dot" />
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: '0.8rem' }}>{h.status}</strong>
                    <span className="detail-label" style={{ fontSize: '0.7rem' }}>{new Date(h.timestamp).toLocaleString()}</span>
                  </div>
                  <div className="detail-value" style={{ fontSize: '0.78rem' }}>{h.note}</div>
                </div>
              ))}
            </div>

            {isAdmin && selectedTx.status !== 'Blocked' && (
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                {['Not Available', 'Pending', 'Under Verification', 'Received / Recorded'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`btn ${selectedTx.fircStatus === st ? 'btn-primary' : 'btn-ghost'}`}
                    style={{ padding: '0.28rem 0.6rem', fontSize: '0.74rem' }}
                    onClick={async () => {
                      const res = await updateFircStatus(selectedTx.id, { status: st });
                      if (res?.ok && res.data) setSelectedTx(res.data);
                    }}
                  >
                    {st}
                  </button>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-primary" onClick={() => setSelectedTx(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function FraudBrain({ onOpenRequest }) {
  const { format } = useCurrency();
  const { transactions, riskFlags, amlRules, releaseBlockedTx, reviewAmlFlag, summary, isAdmin } = usePayOrbit();
  const [selectedFlag, setSelectedFlag] = useState(null);
  const [noteInput, setNoteInput] = useState('');
  const [statusInput, setStatusInput] = useState('Under Review');

  const blockedTxs = transactions.filter((t) => t.status === 'Blocked');

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFlag) return;
    const res = await reviewAmlFlag(selectedFlag.id, {
      reviewStatus: statusInput,
      reviewerNotes: noteInput,
    });
    if (res?.ok) {
      setSelectedFlag(null);
      setNoteInput('');
    }
  };

  const amlBadge = (st) => {
    if (st === 'Cleared') return 'badge-green';
    if (st === 'Under Review' || st === 'Pending Review') return 'badge-amber';
    if (st === 'Escalated' || st === 'Flagged') return 'badge-red';
    return 'badge-orange';
  };

  const openAmlTotal = Math.max(summary.blockedCount || 0, summary.openAmlCount || 0);

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">AML Review Queue & Threshold Rules</h1>
          <p className="page-subtitle">
            Manual compliance review queue driven by configurable demo threshold rules. Signals are assistive indicators, not automated AI determinations.
          </p>
        </div>
        <span className="badge badge-amber">MANUAL REVIEW · CONFIGURABLE DEMO RULES</span>
      </div>

      <div className="metrics-grid">
        <div className="card metric-card">
          <div className="detail-label">Open AML Reviews & Holds</div>
          <div className="metric-value" style={{ color: openAmlTotal > 0 ? 'var(--danger-400)' : 'var(--success-400)' }}>
            {String(openAmlTotal).padStart(2, '0')}
          </div>
          <div className="detail-value">
            {openAmlTotal > 0 ? 'Requires manual compliance sign-off' : 'All transaction holds cleared'}
          </div>
        </div>
        <div className="card metric-card">
          <div className="detail-label">Compliance Health Score (Demo)</div>
          <div className="metric-value" style={{ color: 'var(--success-400)' }}>{summary.complianceHealthScore}%</div>
          <div className="detail-value">Derived from FIRC tracking & AML hold clearance</div>
        </div>
        <div className="card metric-card">
          <div className="detail-label">Active Demo Rules</div>
          <div className="metric-value">{amlRules.filter((r) => r.enabled).length}</div>
          <div className="detail-value">Configurable threshold & purpose checks</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Manual AML Review Queue</h2>
          <span className="badge badge-neutral">{riskFlags.length} records</span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Related TX / Request</th>
                <th>Customer</th>
                <th>Purpose & Indicators</th>
                <th>Review Status</th>
                <th>Reviewer Notes</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {riskFlags.map((flag) => (
                <tr key={flag.id}>
                  <td style={{ fontWeight: 700 }}>{flag.id}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      {flag.transactionId && <span className="badge badge-neutral">{flag.transactionId}</span>}
                      {flag.requestId && (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: '0.2rem 0.5rem', fontSize: '0.73rem', color: 'var(--primary)' }}
                          onClick={() => onOpenRequest?.(flag.requestId)}
                        >
                          {flag.requestId}
                        </button>
                      )}
                    </div>
                  </td>
                  <td>{flag.customerName || flag.subjectId}</td>
                  <td>
                    <div>
                      <span className="badge badge-amber" style={{ marginRight: '4px' }}>{flag.purposeCode || 'N/A'}</span>
                      <span style={{ fontSize: '0.8rem' }}>{(flag.riskIndicators || [flag.category]).join(', ')}</span>
                    </div>
                    <div className="detail-label" style={{ fontSize: '0.72rem' }}>{flag.reason}</div>
                  </td>
                  <td><span className={`badge ${amlBadge(flag.reviewStatus)}`}>{flag.reviewStatus}</span></td>
                  <td className="detail-label" style={{ maxWidth: '200px' }}>{flag.reviewerNotes || '—'}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '0.3rem 0.68rem', fontSize: '0.75rem' }}
                      onClick={() => {
                        setSelectedFlag(flag);
                        setStatusInput(flag.reviewStatus || 'Under Review');
                        setNoteInput(flag.reviewerNotes || '');
                      }}
                    >
                      {isAdmin ? 'Review' : 'History'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {blockedTxs.length > 0 && (
        <div className="card">
          <h2 className="card-title" style={{ marginBottom: '0.85rem' }}>Held Transactions Pending Clearance</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {blockedTxs.map((tx) => (
              <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', padding: '0.85rem 1rem', borderRadius: '12px', background: 'var(--surface)', border: '1px solid var(--border)' }}>
                <div>
                  <strong>{tx.id} · {tx.buyer} ({format(tx.amountUsd)})</strong>
                  <div className="detail-label">Rail: {tx.method} · Purpose: {tx.purpose} · Held for manual review</div>
                </div>
                <button className="btn btn-primary" disabled={!isAdmin} onClick={() => releaseBlockedTx(tx.id)}>
                  {isAdmin ? 'Clear Hold (Move to Pending)' : 'Admin Required'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedFlag && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(7,22,20,0.55)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2400, padding: '1rem' }} onClick={() => setSelectedFlag(null)}>
          <form className="card animate-scale-in" style={{ width: '500px', maxWidth: '100%', marginBottom: 0 }} onSubmit={handleReviewSubmit} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h2 className="card-title">AML Review · {selectedFlag.id}</h2>
              <span className={`badge ${amlBadge(selectedFlag.reviewStatus)}`}>{selectedFlag.reviewStatus}</span>
            </div>

            <div className="detail-label" style={{ marginBottom: '0.5rem' }}>Resolution History</div>
            <div className="timeline-list" style={{ marginBottom: '1rem' }}>
              {(selectedFlag.resolutionHistory || []).map((h, i) => (
                <div key={i} className="timeline-item">
                  <span className="timeline-dot" />
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: '0.8rem' }}>{h.status} ({h.reviewer})</strong>
                    <span className="detail-label" style={{ fontSize: '0.7rem' }}>{new Date(h.timestamp).toLocaleString()}</span>
                  </div>
                  <div className="detail-value" style={{ fontSize: '0.78rem' }}>{h.note}</div>
                </div>
              ))}
            </div>

            {isAdmin && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
                <div className="form-group">
                  <label className="detail-label">Update Review Status</label>
                  <select className="form-input" value={statusInput} onChange={(e) => setStatusInput(e.target.value)}>
                    {['Pending Review', 'Under Review', 'Flagged', 'On Hold', 'Cleared', 'Escalated'].map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="detail-label">Reviewer Notes</label>
                  <textarea rows={2} className="form-input" value={noteInput} onChange={(e) => setNoteInput(e.target.value)} placeholder="Document manual review rationale..." />
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setSelectedFlag(null)}>Close</button>
              {isAdmin && <button type="submit" className="btn btn-primary">Save Review</button>}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function ComplianceView() {
  const { summary, requests, transactions } = usePayOrbit();

  const docsHealthyCount = requests.filter((r) => (r.documentCount || 0) > 0).length;
  const docCompletenessPct = requests.length ? Math.round((docsHealthyCount / requests.length) * 100) : 100;

  const openAmlTotal = Math.max(summary.blockedCount || 0, summary.openAmlCount || 0);

  const indicators = [
    {
      item: 'Documentation Completeness',
      state: docCompletenessPct >= 80 ? 'Healthy (Demo)' : 'Needs Attention',
      detail: `${docsHealthyCount} of ${requests.length} banking requests have supporting documents attached`,
    },
    {
      item: 'Transaction Monitoring (Demo Rules)',
      state: summary.blockedCount > 0 ? 'Attention' : 'Healthy (Demo)',
      detail: `${transactions.length} transactions tracked · ${summary.blockedCount} held for manual review`,
    },
    {
      item: 'AML Review Status',
      state: openAmlTotal > 0 ? 'Attention' : 'Healthy (Demo)',
      detail: openAmlTotal > 0 ? `${openAmlTotal} AML review item(s) / hold(s) pending resolution` : 'All manual AML review items cleared',
    },
    {
      item: 'FIRC Tracking Coverage',
      state: summary.pendingFircs > 0 ? 'In Progress' : 'Complete (Demo)',
      detail: `${summary.pendingFircs} pending FIRC tracking entries remaining`,
    },
    {
      item: 'Audit Readiness (Export & Activity Logs)',
      state: 'Ready (Demo)',
      detail: 'Append-only workflow activity trail & 12-file Audit ZIP export operational',
    },
  ];

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">PA-CB Compliance Posture (Informational Demo)</h1>
          <p className="page-subtitle">
            Illustrative compliance monitoring dashboard derived from PayOrbit demo records.
          </p>
        </div>
        <span className="badge badge-amber">INFORMATIONAL DEMO</span>
      </div>

      <div
        className="card"
        style={{
          borderColor: 'rgba(180, 83, 9, 0.3)',
          background: 'rgba(254, 243, 199, 0.45)',
          padding: '0.85rem 1.1rem',
          fontWeight: 600,
          fontSize: '0.85rem',
          color: 'var(--warning-400)',
        }}
      >
        Illustrative compliance monitoring dashboard. Not an official regulatory certification.
      </div>

      <div className="card">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {indicators.map((c) => (
            <div
              key={c.item}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
                padding: '1rem',
                borderRadius: '12px',
                border: '1px solid var(--border)',
              }}
            >
              <div>
                <div style={{ fontWeight: 700 }}>{c.item}</div>
                <div className="detail-label">{c.detail}</div>
              </div>
              <span className={`badge ${c.state.includes('Attention') ? 'badge-amber' : c.state.includes('In Progress') ? 'badge-blue' : 'badge-green'}`}>
                {c.state}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
