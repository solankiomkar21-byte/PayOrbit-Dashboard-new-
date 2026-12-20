import React from 'react';
import { BrandMark } from './Icons.jsx';

export default function LoadingScreen({
  inline = false,
  title = 'PayOrbit',
  subtitle = 'Checking session and exchange rates...',
}) {
  return (
    <div className={`loading-screen ${inline ? 'loading-screen-inline' : 'loading-screen-full'} animate-fade-in`}>
      <div className="loading-card">
        <div className="loading-orbit-wrap">
          <div className="loading-orbit-ring" />
          <BrandMark size={38} />
        </div>

        <div style={{ fontSize: '1.08rem', fontWeight: 700, letterSpacing: '-0.02em' }}>{title}</div>
        <div className="detail-label" style={{ marginTop: '0.35rem' }}>{subtitle}</div>

        <div className="loading-progress-track">
          <div className="loading-progress-bar" />
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span className="badge badge-neutral">PA-CB Ledger</span>
          <span className="badge badge-neutral">e-FIRC Sync</span>
        </div>
      </div>
    </div>
  );
}
