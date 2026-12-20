import React, { useState, useMemo } from 'react';
import { useCurrency } from './CurrencyContext.jsx';
import { usePayOrbit } from './PayOrbitContext.jsx';
import { IconSearch } from './Icons.jsx';

const SETTLEMENT_STATUSES = ['ALL', 'PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'ON_HOLD'];

export default function Settlement({ onOpenRequest }) {
  const { format } = useCurrency();
  const { batches, summary, settlePendingBatch, updateSettlementStatus, isAdmin } = usePayOrbit();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [confirmSettle, setConfirmSettle] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return batches.filter((b) => {
      const st = b.status === 'Credited' ? 'COMPLETED' : b.status;
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        String(b.batch || '').toLowerCase().includes(q) ||
        String(b.reference || '').toLowerCase().includes(q) ||
        String(b.utr || '').toLowerCase().includes(q) ||
        String(b.customerName || '').toLowerCase().includes(q) ||
        String(b.requestId || '').toLowerCase().includes(q)
      );
    });
  }, [batches, statusFilter, search]);

  const badgeCls = (st) => {
    if (st === 'COMPLETED' || st === 'Credited') return 'badge-green';
    if (st === 'PROCESSING') return 'badge-blue';
    if (st === 'PENDING') return 'badge-amber';
    if (st === 'ON_HOLD') return 'badge-orange';
    return 'badge-red';
  };

  const handleConfirmSettle = async () => {
    setConfirmSettle(false);
    await settlePendingBatch();
  };

  const handleStatusChange = async (batchId, nextStatus) => {
    const res = await updateSettlementStatus(batchId, {
      status: nextStatus,
      note: `Simulated tracking status changed to ${nextStatus}.`,
    });
    if (res?.ok && res.data) setSelectedBatch(res.data);
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Bank Settlements (Tracking Only)</h1>
          <p className="page-subtitle">
            Simulated AD-I settlement batch tracking. No live banking or money movement is executed.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.55rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="badge badge-amber">SIMULATED TRACKING ONLY</span>
          <button
            className="btn btn-primary"
            disabled={!isAdmin || summary.pendingSettlementUsd <= 0}
            onClick={() => setConfirmSettle(true)}
            title={!isAdmin ? 'Admin role required to record simulated settlement' : ''}
          >
            {summary.pendingSettlementUsd > 0
              ? `Record Simulated Settlement (${format(summary.pendingSettlementUsd)})`
              : 'All Eligible Funds Settled'}
          </button>
        </div>
      </div>

      <div className="metrics-grid">
        <div className="card metric-card">
          <div className="detail-label">Pending Settlement Queue</div>
          <div className="metric-value" style={{ color: 'var(--success-400)' }}>
            {format(summary.pendingSettlementUsd)}
          </div>
          <div className="detail-value">Simulated T+1 tracking</div>
        </div>
        <div className="card metric-card">
          <div className="detail-label">Total Settled (Demo Ledger)</div>
          <div className="metric-value">{format(summary.settledUsd)}</div>
          <div className="detail-value">{batches.length} settlement records</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {SETTLEMENT_STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                className={`btn ${statusFilter === st ? 'btn-primary' : 'btn-ghost'}`}
                style={{ padding: '0.35rem 0.72rem', fontSize: '0.76rem' }}
                onClick={() => setStatusFilter(st)}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative', width: '240px', maxWidth: '100%' }}>
            <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'inline-flex' }}>
              <IconSearch width={13} height={13} />
            </span>
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '1.9rem', fontSize: '0.8rem' }}
              placeholder="Search batch, UTR, request..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Settlement Ref</th>
                <th>Customer</th>
                <th>Linked TXs / Request</th>
                <th>Currency & Amount</th>
                <th>Expected / Actual</th>
                <th>Simulated UTR</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => (
                <tr key={b.batch}>
                  <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{b.batch}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{b.customerName || b.exporterId}</div>
                    <div className="detail-label" style={{ fontSize: '0.72rem' }}>{b.bank}</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                      {(b.transactionIds || []).map((txId) => (
                        <span key={txId} className="badge badge-neutral">{txId}</span>
                      ))}
                      {b.requestId && (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: '0.18rem 0.45rem', fontSize: '0.72rem', color: 'var(--primary)' }}
                          onClick={() => onOpenRequest?.(b.requestId)}
                        >
                          {b.requestId}
                        </button>
                      )}
                    </div>
                  </td>
                  <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                    <span className="badge badge-neutral" style={{ marginRight: '5px' }}>{b.currency || 'USD'}</span>
                    {format(b.amountUsd)}
                  </td>
                  <td className="detail-label" style={{ whiteSpace: 'nowrap' }}>
                    <div>Exp: {b.expectedSettlementDate || b.date}</div>
                    <div style={{ fontSize: '0.71rem' }}>Act: {b.actualSettlementDate || '—'}</div>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{b.utr}</td>
                  <td><span className={`badge ${badgeCls(b.status)}`}>{b.status}</span></td>
                  <td>
                    <button type="button" className="btn btn-ghost" style={{ padding: '0.28rem 0.65rem', fontSize: '0.75rem' }} onClick={() => setSelectedBatch(b)}>
                      Timeline
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                    No matching settlement records.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedBatch && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(7,22,20,0.55)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2400, padding: '1rem' }} onClick={() => setSelectedBatch(null)}>
          <div className="card animate-scale-in" style={{ width: '520px', maxWidth: '100%', marginBottom: 0 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <div>
                <h2 className="card-title">Settlement {selectedBatch.batch} (Demo)</h2>
                <div className="detail-label">{selectedBatch.customerName} · {selectedBatch.utr}</div>
              </div>
              <span className={`badge ${badgeCls(selectedBatch.status)}`}>{selectedBatch.status}</span>
            </div>

            <div className="timeline-list" style={{ marginBottom: '1rem' }}>
              {(selectedBatch.timeline || []).map((ev, idx) => (
                <div key={idx} className="timeline-item">
                  <span className="timeline-dot" />
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: '0.8rem' }}>{ev.status}</strong>
                    <span className="detail-label" style={{ fontSize: '0.7rem' }}>{new Date(ev.timestamp).toLocaleString()}</span>
                  </div>
                  <div className="detail-value" style={{ fontSize: '0.78rem' }}>{ev.note}</div>
                </div>
              ))}
            </div>

            {isAdmin && (
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                {['PENDING', 'PROCESSING', 'COMPLETED', 'ON_HOLD', 'FAILED'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`btn ${selectedBatch.status === st ? 'btn-primary' : 'btn-ghost'}`}
                    style={{ padding: '0.28rem 0.6rem', fontSize: '0.74rem' }}
                    onClick={() => handleStatusChange(selectedBatch.batch, st)}
                  >
                    Set {st}
                  </button>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-primary" onClick={() => setSelectedBatch(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {confirmSettle && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(7,22,20,0.55)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2400, padding: '1rem' }}>
          <div className="card animate-scale-in" style={{ width: '420px', maxWidth: '100%', marginBottom: 0 }}>
            <h2 className="card-title" style={{ marginBottom: '0.5rem' }}>Record Simulated Settlement Batch?</h2>
            <p className="detail-label" style={{ marginBottom: '1.1rem' }}>
              This creates a simulated tracking batch for <strong>{format(summary.pendingSettlementUsd)}</strong> with a placeholder UTR. No real funds are moved.
            </p>
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmSettle(false)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={handleConfirmSettle}>Confirm Simulated Batch</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
