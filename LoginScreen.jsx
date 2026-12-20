import React, { useState, useEffect } from 'react';
import { usePayOrbit } from './PayOrbitContext.jsx';
import { BrandMark } from './Icons.jsx';

const ROLE_LABELS = {
  customer: 'Customer · Importer / Exporter',
  bank_officer: 'Bank Officer Workspace',
  admin: 'Platform Administrator',
  auditor: 'Compliance Auditor (Read-Only)',
};

export default function LoginScreen() {
  const { login, demoLogin, register, authError } = usePayOrbit();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    password: '',
    companyName: '',
    classification: 'exporter',
    iecCode: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState([]);
  const [demoAvailable, setDemoAvailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/demo-accounts')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.demoMode) {
          setDemoAvailable(true);
          setDemoAccounts(Array.isArray(data.accounts) ? data.accounts : []);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    if (mode === 'register') {
      await register(regForm);
    } else {
      await login(email, password);
    }
    setSubmitting(false);
  };

  const handleDemoLogin = async (demoEmail) => {
    setSubmitting(true);
    await demoLogin(demoEmail);
    setSubmitting(false);
  };

  const primaryRoles = ['customer', 'bank_officer', 'admin', 'auditor'];
  const featuredDemo = primaryRoles
    .map((role) => demoAccounts.find((a) => a.role === role))
    .filter(Boolean);
  const secondaryDemo = demoAccounts.filter((a) => !featuredDemo.some((f) => f.email === a.email));

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--surface)',
        padding: '1.5rem',
      }}
    >
      <div className="card animate-scale-in" style={{ width: '480px', maxWidth: '100%', padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1.35rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <BrandMark size={38} />
            <div>
              <h1 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.02em' }}>PayOrbit</h1>
              <div className="detail-label">Cross-Border Banking Workflow Platform</div>
            </div>
          </div>
          {demoAvailable && (
            <span className="badge badge-amber" title="Simulated banking workflow prototype: no real money transfers">
              Demo mode
            </span>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', marginBottom: '1.1rem', background: 'var(--surface-hover)', padding: '0.25rem', borderRadius: '8px' }}>
          <button
            type="button"
            className={`btn ${mode === 'login' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ border: 'none', padding: '0.42rem' }}
            onClick={() => setMode('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`btn ${mode === 'register' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ border: 'none', padding: '0.42rem' }}
            onClick={() => setMode('register')}
          >
            Register Customer
          </button>
        </div>

        {mode === 'login' ? (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div className="form-group">
              <label className="detail-label">User ID or Work Email</label>
              <input
                type="text"
                className="form-input"
                placeholder="admin or name@company.test"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="detail-label">Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {authError && (
              <div style={{ padding: '0.6rem 0.85rem', borderRadius: '7px', background: 'var(--badge-red-bg)', color: 'var(--danger-400)', fontSize: '0.82rem' }}>
                {authError}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: '0.25rem' }}>
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div className="form-group">
              <label className="detail-label">Full Name</label>
              <input
                type="text"
                className="form-input"
                value={regForm.name}
                onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="detail-label">Company Name</label>
              <input
                type="text"
                className="form-input"
                value={regForm.companyName}
                onChange={(e) => setRegForm({ ...regForm, companyName: e.target.value })}
                required
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div className="form-group">
                <label className="detail-label">Business Type</label>
                <select
                  className="form-input"
                  value={regForm.classification}
                  onChange={(e) => setRegForm({ ...regForm, classification: e.target.value })}
                >
                  <option value="exporter">Exporter</option>
                  <option value="importer">Importer</option>
                  <option value="both">Importer & Exporter</option>
                </select>
              </div>
              <div className="form-group">
                <label className="detail-label">Demo IEC (Optional)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="0519XXXXXX"
                  value={regForm.iecCode}
                  onChange={(e) => setRegForm({ ...regForm, iecCode: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="detail-label">Work Email</label>
              <input
                type="email"
                className="form-input"
                value={regForm.email}
                onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="detail-label">Password (min 8 chars)</label>
              <input
                type="password"
                minLength={8}
                className="form-input"
                value={regForm.password}
                onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                required
              />
            </div>

            {authError && (
              <div style={{ padding: '0.6rem 0.85rem', borderRadius: '7px', background: 'var(--badge-red-bg)', color: 'var(--danger-400)', fontSize: '0.82rem' }}>
                {authError}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating account...' : 'Create Customer Account'}
            </button>
          </form>
        )}

        {demoAvailable && featuredDemo.length > 0 && (
          <div style={{ marginTop: '1.35rem', paddingTop: '1.1rem', borderTop: '1px solid var(--border)' }}>
            <div className="detail-label" style={{ marginBottom: '0.6rem' }}>
              One-click Demo Role Access (Simulated Prototype Data)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {featuredDemo.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  className="btn btn-ghost"
                  style={{ justifyContent: 'space-between', textAlign: 'left', padding: '0.5rem 0.75rem', whiteSpace: 'normal', flexWrap: 'wrap', gap: '0.45rem' }}
                  disabled={submitting}
                  onClick={() => handleDemoLogin(acc.email)}
                >
                  <span style={{ minWidth: 0 }}>
                    <strong style={{ display: 'block', fontSize: '0.82rem' }}>{ROLE_LABELS[acc.role] || acc.title}</strong>
                    <span className="detail-label" style={{ fontSize: '0.72rem', overflowWrap: 'anywhere' }}>
                      {acc.email} ({acc.organization})
                    </span>
                  </span>
                  <span className="badge badge-neutral">Enter</span>
                </button>
              ))}
            </div>

            {secondaryDemo.length > 0 && (
              <details style={{ marginTop: '0.7rem' }}>
                <summary className="detail-label" style={{ cursor: 'pointer' }}>
                  Additional Demo Entities & Banks ({secondaryDemo.length})
                </summary>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.5rem' }}>
                  {secondaryDemo.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      className="btn btn-ghost"
                      style={{ justifyContent: 'space-between', textAlign: 'left', padding: '0.42rem 0.7rem', fontSize: '0.76rem', whiteSpace: 'normal', flexWrap: 'wrap', gap: '0.4rem' }}
                      disabled={submitting}
                      onClick={() => handleDemoLogin(acc.email)}
                    >
                      <span style={{ overflowWrap: 'anywhere' }}>{acc.email} ({acc.organization})</span>
                      <span className="badge badge-neutral">{acc.role}</span>
                    </button>
                  ))}
                </div>
              </details>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
