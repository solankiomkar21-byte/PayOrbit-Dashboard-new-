import React, { useState, useMemo } from 'react';
import { useCurrency } from './CurrencyContext.jsx';
import { usePayOrbit } from './PayOrbitContext.jsx';
import { IconSearch } from './Icons.jsx';

export default function Payouts() {
  const { format } = useCurrency();
  const { payouts, transactions, addPayout, updatePayoutStatus, summary, isAdmin } = usePayOrbit();
  const [showModal, setShowModal] = useState(false);
  const [vendor, setVendor] = useState('');
  const [country, setCountry] = useState('United States');
  const [currency, setCurrency] = useState('USD');
  const [amountUsd, setAmountUsd] = useState('500');
  const [category, setCategory] = useState('SaaS Subscription');
  const [transactionId, setTransactionId] = useState('');
  const [expectedDate, setExpectedDate] = useState(new Date(Date.now() + 2 * 86400_000).toISOString().slice(0, 10));

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedPayout, setSelectedPayout] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payouts.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(p.id || '').toLowerCase().includes(q) ||
        String(p.payoutRef || '').toLowerCase().includes(q) ||
        String(p.supplierName || p.vendor || '').toLowerCase().includes(q) ||
        String(p.country || '').toLowerCase().includes(q) ||
        String(p.transactionId || '').toLowerCase().includes(q)
      );
    });
  }, [payouts, statusFilter, search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amt = parseFloat(amountUsd);
    if (!vendor.trim() || !Number.isFinite(amt) || amt <= 0) return;
    await addPayout({
      vendor: vendor.trim(),
      supplierName: vendor.trim(),
      beneficiary: vendor.trim(),
      country,
      currency,
      category,
      amountUsd: amt,
      transactionId: transactionId || null,
      expectedDate,
    });
    setVendor('');
    setAmountUsd('500');
    setTransactionId('');
    setShowModal(false);
  };

  const handleStatusChange = async (payoutId, status) => {
    const res = await updatePayoutStatus(payoutId, {
      status,
      note: `Simulated payout status updated to ${status}.`,
    });
    if (res?.ok && res.data) setSelectedPayout(res.data);
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Vendor & Supplier Payouts (Tracking)</h1>
          <p className="page-subtitle">
            Simulated outward supplier payout tracking. No real money transfers or bank payout instructions are executed.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.55rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="badge badge-amber">SIMULATED TRACKING ONLY</span>
          {isAdmin && (
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              + Record Simulated Payout
            </button>
          )}
        </div>
      </div>

      <div className="metrics-grid">
        <div className="card metric-card">
          <div className="detail-label">Tracked Outward Payouts</div>
          <div className="metric-value">{format(summary.totalOutwardUsd)}</div>
          <div className="detail-value">Simulated supplier ledger records</div>
        </div>
        <div className="card metric-card">
          <div className="detail-label">Net Demo Treasury</div>
          <div className="metric-value" style={{ color: 'var(--success-400)' }}>
            {format(summary.netTreasuryUsd)}
          </div>
          <div className="detail-value">Settled Inward minus Tracked Payouts</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {['ALL', 'Pending', 'Processing', 'Settled', 'On Hold'].map((st) => (
              <button
                key={st}
                type="button"
                className={`btn ${statusFilter === st ? 'btn-primary' : 'btn-ghost'}`}
                style={{ padding: '0.35rem 0.72rem', fontSize: '0.76rem' }}
                onClick={() => setStatusFilter(st)}
              >
                {st}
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
              placeholder="Search ref, supplier, country..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Payout Ref</th>
                <th>Supplier / Beneficiary</th>
                <th>Country</th>
                <th>Related TX</th>
                <th>Currency & Amount</th>
                <th>Expected Date</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                    <div>{p.payoutRef || p.id}</div>
                    <div className="detail-label" style={{ fontSize: '0.71rem' }}>{p.id}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{p.supplierName || p.vendor}</div>
                    <div className="detail-label" style={{ fontSize: '0.72rem' }}>{p.category}</div>
                  </td>
                  <td>{p.country || 'International'}</td>
                  <td>{p.transactionId ? <span className="badge badge-neutral">{p.transactionId}</span> : '—'}</td>
                  <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                    <span className="badge badge-neutral" style={{ marginRight: '5px' }}>{p.currency || 'USD'}</span>
                    {format(p.amountUsd)}
                  </td>
                  <td className="detail-label">{p.expectedDate || p.date}</td>
                  <td>
                    <span className={`badge ${p.status === 'Settled' ? 'badge-green' : p.status === 'On Hold' ? 'badge-orange' : 'badge-blue'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td>
                    <button type="button" className="btn btn-ghost" style={{ padding: '0.28rem 0.65rem', fontSize: '0.75rem' }} onClick={() => setSelectedPayout(p)}>
                      Details
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                    No matching payout records.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedPayout && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(7,22,20,0.55)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2400, padding: '1rem' }} onClick={() => setSelectedPayout(null)}>
          <div className="card animate-scale-in" style={{ width: '500px', maxWidth: '100%', marginBottom: 0 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <div>
                <h2 className="card-title">{selectedPayout.payoutRef || selectedPayout.id} (Simulated)</h2>
                <div className="detail-label">{selectedPayout.supplierName || selectedPayout.vendor} · {selectedPayout.country || 'International'}</div>
              </div>
              <span className="badge badge-mint">{selectedPayout.status}</span>
            </div>

            <div className="timeline-list" style={{ marginBottom: '1rem' }}>
              {(selectedPayout.timeline || []).map((ev, i) => (
                <div key={i} className="timeline-item">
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
                {['Pending', 'Processing', 'Settled', 'On Hold'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`btn ${selectedPayout.status === st ? 'btn-primary' : 'btn-ghost'}`}
                    style={{ padding: '0.28rem 0.65rem', fontSize: '0.74rem' }}
                    onClick={() => handleStatusChange(selectedPayout.id, st)}
                  >
                    Set {st}
                  </button>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-primary" onClick={() => setSelectedPayout(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(7,22,20,0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 2000,
            padding: '1rem',
          }}
        >
          <form className="card animate-scale-in" style={{ width: '460px', maxWidth: '100%', marginBottom: 0 }} onSubmit={handleSubmit}>
            <h2 className="card-title" style={{ marginBottom: '0.3rem' }}>Record Simulated Payout</h2>
            <div className="detail-label" style={{ marginBottom: '1rem' }}>Demo tracking only — no real funds are disbursed.</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <div className="form-group">
                <label className="detail-label">Supplier / Beneficiary Name *</label>
                <input type="text" className="form-input" placeholder="e.g. Cloudflare Inc." value={vendor} onChange={(e) => setVendor(e.target.value)} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="detail-label">Country</label>
                  <input type="text" className="form-input" value={country} onChange={(e) => setCountry(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="detail-label">Currency</label>
                  <select className="form-input" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                    <option>USD</option>
                    <option>EUR</option>
                    <option>GBP</option>
                    <option>SGD</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="detail-label">Amount (USD Equivalent) *</label>
                  <input type="number" min="1" step="0.01" className="form-input" value={amountUsd} onChange={(e) => setAmountUsd(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="detail-label">Expected Date</label>
                  <input type="date" className="form-input" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label className="detail-label">Category</label>
                <select className="form-input" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option>SaaS Subscription</option>
                  <option>Cloud Infrastructure</option>
                  <option>Import of Goods</option>
                  <option>Overseas Marketing</option>
                </select>
              </div>
              <div className="form-group">
                <label className="detail-label">Related Transaction (Optional)</label>
                <select className="form-input" value={transactionId} onChange={(e) => setTransactionId(e.target.value)}>
                  <option value="">None</option>
                  {transactions.map((t) => (
                    <option key={t.id} value={t.id}>{t.id} · {t.buyer}</option>
                  ))}
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1.15rem' }}>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Save Simulated Payout</button>
              <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
