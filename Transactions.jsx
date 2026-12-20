import React, { useState, useEffect, useMemo } from 'react';
import { useCurrency } from './CurrencyContext.jsx';
import { usePayOrbit } from './PayOrbitContext.jsx';
import { IconSearch } from './Icons.jsx';

const PAGE_SIZE = 8;

export default function Transactions({ onOpenRequest }) {
  const { format } = useCurrency();
  const { transactions, customers, companies, requests, addTransaction, isAdmin } = usePayOrbit();
  const [filter, setFilter] = useState('All');
  const [currencyFilter, setCurrencyFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [selectedTx, setSelectedTx] = useState(null);

  const [showAdd, setShowAdd] = useState(false);
  const [buyer, setBuyer] = useState(customers[0]?.name || '');
  const [amountUsd, setAmountUsd] = useState('5000');
  const [method, setMethod] = useState('Wire');
  const [purpose, setPurpose] = useState('P0802');
  const [requestId, setRequestId] = useState('');

  useEffect(() => {
    if (customers.length && !customers.some((c) => c.name === buyer)) {
      setBuyer(customers[0].name);
    }
  }, [customers, buyer]);

  const getCompanyName = (tx) => {
    const c = companies.find((comp) => comp.id === tx.companyId || comp.exporterId === tx.exporterId);
    return c?.legalName || tx.exporterId;
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = transactions.filter((tx) => {
      if (filter !== 'All' && tx.status !== filter) return false;
      if (currencyFilter !== 'ALL' && (tx.currency || 'USD') !== currencyFilter) return false;
      if (!q) return true;
      return (
        tx.id.toLowerCase().includes(q) ||
        tx.buyer.toLowerCase().includes(q) ||
        tx.method.toLowerCase().includes(q) ||
        (tx.requestId || '').toLowerCase().includes(q) ||
        getCompanyName(tx).toLowerCase().includes(q)
      );
    });

    list = [...list].sort((a, b) => {
      if (sortBy === 'amount_desc') return (b.amountUsd || 0) - (a.amountUsd || 0);
      if (sortBy === 'amount_asc') return (a.amountUsd || 0) - (b.amountUsd || 0);
      return String(b.date || '').localeCompare(String(a.date || ''));
    });

    return list;
  }, [transactions, filter, currencyFilter, search, sortBy, companies]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleRecordTx = async (e) => {
    e.preventDefault();
    const amt = parseFloat(amountUsd);
    if (!Number.isFinite(amt) || amt <= 0) return;
    const matchedCustomer = customers.find((c) => c.name === buyer);
    await addTransaction({
      buyer,
      corridor: matchedCustomer?.corridor || 'US',
      amountUsd: amt,
      method,
      purpose,
      requestId: requestId || null,
    });
    setShowAdd(false);
    setAmountUsd('5000');
    setRequestId('');
  };

  const badgeClass = (status) =>
    status === 'Settled' ? 'badge-green' : status === 'Pending' ? 'badge-blue' : 'badge-red';

  const currencies = Array.from(new Set(transactions.map((t) => t.currency || 'USD')));

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Transactions Ledger</h1>
          <p className="page-subtitle">
            Simulated cross-border financial transactions linked to Banking Requests, Settlements, and FIRC tracking.
          </p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => setShowAdd((s) => !s)}>
            {showAdd ? 'Cancel' : '+ Record Simulated Transaction'}
          </button>
        )}
      </div>

      {showAdd && (
        <form className="card animate-scale-in" onSubmit={handleRecordTx}>
          <h2 className="card-title" style={{ marginBottom: '1rem' }}>Record Simulated Transaction (Demo)</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.9rem' }}>
            <div className="form-group">
              <label className="detail-label">Counterparty / Buyer</label>
              <select className="form-input" value={buyer} onChange={(e) => setBuyer(e.target.value)}>
                {customers.map((c) => (
                  <option key={c.id} value={c.name}>{c.name} ({c.corridor})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="detail-label">Amount (USD)</label>
              <input
                type="number"
                min="1"
                step="1"
                className="form-input"
                value={amountUsd}
                onChange={(e) => setAmountUsd(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="detail-label">Rail / Type</label>
              <select className="form-input" value={method} onChange={(e) => setMethod(e.target.value)}>
                <option>Wire</option>
                <option>ACH</option>
                <option>SEPA</option>
                <option>SWIFT</option>
              </select>
            </div>
            <div className="form-group">
              <label className="detail-label">RBI Purpose Code</label>
              <select className="form-input" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
                <option value="P0802">P0802 (Software)</option>
                <option value="P0803">P0803 (Consultancy)</option>
                <option value="P1006">P1006 (Business Services)</option>
                <option value="P0101">P0101 (Goods Export)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="detail-label">Link Banking Request (Optional)</label>
              <select className="form-input" value={requestId} onChange={(e) => setRequestId(e.target.value)}>
                <option value="">None</option>
                {requests.map((r) => (
                  <option key={r.id} value={r.id}>{r.id} · {r.counterpartyName}</option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ marginTop: '0.75rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Note: Simulated transactions above $25,000 trigger an automatic manual AML review hold.
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: '0.9rem' }}>
            Save Simulated Transaction
          </button>
        </form>
      )}

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {['All', 'Settled', 'Pending', 'Blocked'].map((status) => (
              <button
                key={status}
                className={`btn ${filter === status ? 'btn-primary' : 'btn-ghost'}`}
                style={{ padding: '0.38rem 0.8rem', fontSize: '0.78rem' }}
                onClick={() => { setFilter(status); setPage(1); }}
              >
                {status}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <select className="form-input" style={{ width: 'auto', padding: '0.38rem 0.7rem', fontSize: '0.8rem' }} value={currencyFilter} onChange={(e) => { setCurrencyFilter(e.target.value); setPage(1); }}>
              <option value="ALL">All Currencies</option>
              {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="form-input" style={{ width: 'auto', padding: '0.38rem 0.7rem', fontSize: '0.8rem' }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="newest">Newest First</option>
              <option value="amount_desc">Amount (High → Low)</option>
              <option value="amount_asc">Amount (Low → High)</option>
            </select>
            <div style={{ position: 'relative', width: '220px', maxWidth: '100%' }}>
              <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'inline-flex' }}>
                <IconSearch width={13} height={13} />
              </span>
              <input
                type="text"
                className="form-input"
                style={{ paddingLeft: '1.9rem', fontSize: '0.8rem' }}
                placeholder="Search TX, request, buyer..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Tx Ref</th>
                <th>Banking Request</th>
                <th>Company / Buyer</th>
                <th>Bank</th>
                <th>Currency & Amount</th>
                <th>Type / Rail</th>
                <th>Purpose</th>
                <th>Created / Processed</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((tx) => (
                <tr key={tx.id}>
                  <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{tx.id}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {tx.requestId ? (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: '0.24rem 0.55rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)' }}
                        onClick={() => onOpenRequest?.(tx.requestId)}
                      >
                        {tx.requestId}
                      </button>
                    ) : (
                      <span className="detail-label">Unlinked</span>
                    )}
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{tx.buyer}</div>
                    <div className="detail-label" style={{ fontSize: '0.72rem' }}>{getCompanyName(tx)}</div>
                  </td>
                  <td className="detail-label">{tx.adBank}</td>
                  <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                    <span className="badge badge-neutral" style={{ marginRight: '5px' }}>{tx.currency || 'USD'}</span>
                    {format(tx.amountUsd)}
                  </td>
                  <td>
                    <div>{tx.type || 'Export Remittance'}</div>
                    <div className="detail-label" style={{ fontSize: '0.72rem' }}>{tx.method}</div>
                  </td>
                  <td><span className="badge badge-amber">{tx.purpose}</span></td>
                  <td className="detail-label" style={{ whiteSpace: 'nowrap' }}>
                    <div>{tx.date}</div>
                    <div style={{ fontSize: '0.7rem' }}>{tx.processingDate ? `Proc: ${tx.processingDate}` : 'Unprocessed'}</div>
                  </td>
                  <td><span className={`badge ${badgeClass(tx.status)}`}>{tx.status}</span></td>
                  <td>
                    <button type="button" className="btn btn-ghost" style={{ padding: '0.28rem 0.65rem', fontSize: '0.75rem' }} onClick={() => setSelectedTx(tx)}>
                      Details
                    </button>
                  </td>
                </tr>
              ))}
              {paginated.length === 0 && (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                    No matching transactions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
            <span className="detail-label">Page {safePage} of {totalPages} ({filtered.length} transactions)</span>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <button className="btn btn-ghost" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <button className="btn btn-ghost" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>

      {selectedTx && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(7,22,20,0.55)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2400, padding: '1rem' }} onClick={() => setSelectedTx(null)}>
          <div className="card animate-scale-in" style={{ width: '540px', maxWidth: '100%', marginBottom: 0 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <div>
                <h2 className="card-title">{selectedTx.id} · Transaction Details</h2>
                <div className="detail-label">{getCompanyName(selectedTx)}</div>
              </div>
              <span className={`badge ${badgeClass(selectedTx.status)}`}>{selectedTx.status}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
              <div><div className="detail-label">Counterparty</div><strong>{selectedTx.buyer}</strong></div>
              <div><div className="detail-label">Amount</div><strong>{selectedTx.currency || 'USD'} {format(selectedTx.amountUsd)}</strong></div>
              <div><div className="detail-label">Demo Bank</div><strong>{selectedTx.adBank}</strong></div>
              <div><div className="detail-label">Purpose & Rail</div><strong>{selectedTx.purpose} · {selectedTx.method}</strong></div>
              <div><div className="detail-label">Created / Processing</div><strong>{selectedTx.date} / {selectedTx.processingDate || 'Pending'}</strong></div>
              <div>
                <div className="detail-label">Linked Banking Request</div>
                {selectedTx.requestId ? (
                  <button type="button" className="btn btn-mint btn-ghost" style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem' }} onClick={() => { setSelectedTx(null); onOpenRequest?.(selectedTx.requestId); }}>
                    Open {selectedTx.requestId}
                  </button>
                ) : (
                  <strong>None</strong>
                )}
              </div>
            </div>

            <div className="detail-label" style={{ marginBottom: '0.45rem', fontWeight: 600 }}>Status History</div>
            <div className="timeline-list" style={{ marginBottom: '1rem' }}>
              {(selectedTx.statusHistory || []).map((h, i) => (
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

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-primary" onClick={() => setSelectedTx(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
