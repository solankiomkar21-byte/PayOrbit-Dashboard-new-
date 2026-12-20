import React, { useState } from 'react';
import { IconCopy } from './Icons.jsx';
import { usePayOrbit } from './PayOrbitContext.jsx';

const FALLBACK_MASKED_ACCOUNTS = [
  {
    id: 'VA-USD-DEMO',
    currency: 'USD',
    bankName: 'Meridian Virtual Clearing Bank (Demo)',
    title: 'USD Demo Collection Account',
    rail: 'ACH / FedWire (Simulated)',
    maskedAccountNo: '**** **** 4821',
    routingLabel: 'Simulated ABA',
    maskedRoutingValue: '0210****021',
    status: 'Demo Active',
  },
  {
    id: 'VA-EUR-DEMO',
    currency: 'EUR',
    bankName: 'Nordic Virtual Settlement Bank (Demo)',
    title: 'EUR Demo IBAN',
    rail: 'SEPA Instant (Simulated)',
    maskedAccountNo: 'DE00 **** **** **** 8900',
    routingLabel: 'Simulated BIC',
    maskedRoutingValue: 'NRDC****XXX',
    status: 'Demo Active',
  },
  {
    id: 'VA-GBP-DEMO',
    currency: 'GBP',
    bankName: 'Albion Demo Trade Bank (Demo)',
    title: 'GBP Demo Collection Account',
    rail: 'Faster Payments (Simulated)',
    maskedAccountNo: '**** 1044',
    routingLabel: 'Simulated Sort Code',
    maskedRoutingValue: '20-**-**',
    status: 'Demo Active',
  },
];

export default function VirtualAccounts() {
  const { virtualAccounts } = usePayOrbit();
  const [copiedId, setCopiedId] = useState(null);

  const accounts = virtualAccounts?.length ? virtualAccounts : FALLBACK_MASKED_ACCOUNTS;

  const handleCopy = (id, text) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Virtual Collection Accounts (Demo)</h1>
          <p className="page-subtitle">
            Informational-only masked fictional coordinates. No real bank accounts or usable routing credentials are displayed.
          </p>
        </div>
        <span className="badge badge-amber">DEMO ACCOUNT · INFORMATIONAL ONLY</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        {accounts.map((acc) => (
          <div
            key={acc.id}
            className="card"
            style={{
              marginBottom: 0,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1rem',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                <span className="badge badge-neutral">{acc.currency}</span>
                <strong style={{ fontSize: '0.95rem' }}>{acc.bankName} — {acc.title}</strong>
                <span className="badge badge-amber">DEMO ACCOUNT</span>
              </div>
              <div className="detail-value" style={{ fontVariantNumeric: 'tabular-nums' }}>
                <strong>Rail:</strong> {acc.rail} &nbsp;|&nbsp; <strong>Masked Account / IBAN:</strong> {acc.maskedAccountNo} &nbsp;|&nbsp;{' '}
                <strong>{acc.routingLabel}:</strong> {acc.maskedRoutingValue}
              </div>
            </div>

            <button
              className="btn btn-ghost"
              style={{ fontSize: '0.8rem' }}
              onClick={() =>
                handleCopy(
                  acc.id,
                  `[DEMO SAMPLE] ${acc.bankName}\nAccount: ${acc.maskedAccountNo}\n${acc.routingLabel}: ${acc.maskedRoutingValue}`
                )
              }
            >
              <IconCopy width={14} height={14} />
              <span>{copiedId === acc.id ? 'Copied Demo Sample' : 'Copy Masked Sample'}</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
