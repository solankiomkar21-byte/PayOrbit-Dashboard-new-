import React, { useState, useEffect } from 'react';
import { useCurrency } from './CurrencyContext.jsx';
import { usePayOrbit } from './PayOrbitContext.jsx';

export default function Customers() {
  const { format } = useCurrency();
  const { customers, transactions, requests, addCustomer, authFetch, isAdmin } = usePayOrbit();
  const [companyDirectory, setCompanyDirectory] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', country: '', corridor: 'US', rail: 'Wire / ACH' });

  useEffect(() => {
    let cancelled = false;
    authFetch('/api/companies')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && Array.isArray(d?.companies)) setCompanyDirectory(d.companies);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [authFetch]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.country.trim()) return;
    await addCustomer({
      name: form.name.trim(),
      country: form.country.trim(),
      corridor: form.corridor,
      rail: form.rail,
    });
    setForm({ name: '', country: '', corridor: 'US', rail: 'Wire / ACH' });
    setShowForm(false);
  };

  const getBuyerVolume = (name) =>
    transactions.filter((t) => t.buyer === name).reduce((sum, t) => sum + t.amountUsd, 0);

  const getCompanyTxVolume = (comp) =>
    transactions
      .filter((t) => t.companyId === comp.id || t.exporterId === comp.exporterId)
      .reduce((sum, t) => sum + (Number(t.amountUsd) || 0), 0);

  const getCompanyRequestCount = (comp) =>
    comp.requestCount ?? requests.filter((r) => r.companyId === comp.id).length;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Customers & Demo Entities</h1>
          <p className="page-subtitle">
            Unified view of importer/exporter companies, associated users, banking requests, and buyer counterparties.
          </p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
            {showForm ? 'Cancel' : '+ Add Buyer Counterparty'}
          </button>
        )}
      </div>

      {companyDirectory.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Platform Companies (Exporters / Importers)</h2>
            <span className="badge badge-mint">{companyDirectory.length} Entities</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Company Name</th>
                  <th>Country</th>
                  <th>IEC / Reg Ref</th>
                  <th>Associated Users</th>
                  <th>Total Requests</th>
                  <th>Total TX Value</th>
                  <th>Account Status</th>
                </tr>
              </thead>
              <tbody>
                {companyDirectory.map((comp) => (
                  <tr key={comp.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{comp.legalName}</div>
                      <div className="detail-label" style={{ fontSize: '0.72rem', textTransform: 'capitalize' }}>
                        {comp.classification} · {comp.id}
                      </div>
                    </td>
                    <td>{comp.country}</td>
                    <td>{comp.iecCode || '—'}</td>
                    <td>{comp.userCount ?? (comp.associatedUsers?.length || 1)}</td>
                    <td><strong>{getCompanyRequestCount(comp)}</strong></td>
                    <td style={{ fontWeight: 700 }}>{format(getCompanyTxVolume(comp))}</td>
                    <td>
                      <span className={`badge ${comp.status === 'inactive' ? 'badge-red' : 'badge-green'}`}>
                        {comp.status || 'active'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showForm && (
        <form className="card animate-scale-in" onSubmit={handleAdd}>
          <h2 className="card-title" style={{ marginBottom: '1rem' }}>New International Buyer Counterparty</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label className="detail-label">Company Name</label>
              <input type="text" className="form-input" placeholder="e.g. Acme Robotics Ltd" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="detail-label">Country</label>
              <input type="text" className="form-input" placeholder="e.g. United Kingdom" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="detail-label">Corridor</label>
              <select className="form-input" value={form.corridor} onChange={(e) => setForm({ ...form, corridor: e.target.value })}>
                <option value="US">US</option>
                <option value="EU">EU</option>
                <option value="UK">UK</option>
                <option value="AE">AE</option>
              </select>
            </div>
            <div className="form-group">
              <label className="detail-label">Preferred Rail</label>
              <select className="form-input" value={form.rail} onChange={(e) => setForm({ ...form, rail: e.target.value })}>
                <option>Wire / ACH</option>
                <option>SEPA Instant</option>
                <option>Faster Payments</option>
                <option>SWIFT</option>
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }}>Save Buyer</button>
        </form>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">International Buyer Counterparties</h2>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Buyer Name</th>
                <th>Jurisdiction</th>
                <th>Corridor</th>
                <th>Preferred Rail</th>
                <th>YTD Volume</th>
                <th>KYC Status</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 600 }}>{c.id}</td>
                  <td style={{ fontWeight: 600 }}>{c.name}</td>
                  <td>{c.country}</td>
                  <td><span className="badge badge-blue">{c.corridor}</span></td>
                  <td>{c.rail}</td>
                  <td style={{ fontWeight: 700 }}>{format(getBuyerVolume(c.name))}</td>
                  <td>
                    <span className={`badge ${c.kyc === 'Verified' ? 'badge-green' : 'badge-amber'}`}>{c.kyc}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
