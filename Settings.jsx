import React, { useState, useEffect } from 'react';
import { usePayOrbit } from './PayOrbitContext.jsx';

export default function Settings() {
  const { settings, saveSettings, isAdmin } = usePayOrbit();
  const [webhook, setWebhook] = useState(settings.webhook);
  const [email, setEmail] = useState(settings.email);
  const [autoFirc, setAutoFirc] = useState(settings.autoFirc);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setWebhook(settings.webhook);
    setEmail(settings.email);
    setAutoFirc(settings.autoFirc);
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    const ok = await saveSettings({ webhook, email, autoFirc });
    if (ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">System Settings</h1>
          <p className="page-subtitle">Saved directly to the PayOrbit backend (`server/data/db.json`).</p>
        </div>
      </div>

      <form className="card" style={{ maxWidth: '640px' }} onSubmit={handleSave}>
        <h2 className="card-title" style={{ marginBottom: '1.25rem' }}>Webhook & Alert Configuration</h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="form-group">
            <label className="detail-label">Webhooks Endpoint</label>
            <input type="url" className="form-input" value={webhook} onChange={(e) => setWebhook(e.target.value)} />
          </div>

          <div className="form-group">
            <label className="detail-label">Notification Email</label>
            <input type="email" className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontSize: '0.875rem' }}>
            <input type="checkbox" checked={autoFirc} onChange={(e) => setAutoFirc(e.target.checked)} />
            Enable simulated e-FIRC tracking summary on demo settlement
          </label>
        </div>

        {saved && (
          <div
            style={{
              marginTop: '1rem',
              padding: '0.65rem 0.9rem',
              borderRadius: '7px',
              background: 'rgba(22, 163, 74, 0.1)',
              color: 'var(--success-400)',
              fontSize: '0.84rem',
              fontWeight: 600,
            }}
          >
            Configuration saved to server/data/db.json.
          </div>
        )}

        <button type="submit" className="btn btn-primary" style={{ marginTop: '1.25rem' }} disabled={!isAdmin}>
          {isAdmin ? 'Save Configuration' : 'Read-Only (Auditor Mode)'}
        </button>
      </form>
    </div>
  );
}
