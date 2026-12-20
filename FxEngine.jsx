import React, { useState, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { usePayOrbit } from './PayOrbitContext.jsx';
import { SUPPORTED_FX_CURRENCIES } from './CurrencyContext.jsx';
import { IconRefresh } from './Icons.jsx';

export default function FxEngine() {
  const { authFetch } = usePayOrbit();
  const [baseCurrency, setBaseCurrency] = useState('USD');
  const [targetCurrency, setTargetCurrency] = useState('INR');
  const [amount, setAmount] = useState('10000');
  const [fxData, setFxData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadRates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch(
        `/api/fx/rates?base=${encodeURIComponent(baseCurrency)}&target=${encodeURIComponent(targetCurrency)}`
      );
      if (res.ok) {
        setFxData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [authFetch, baseCurrency, targetCurrency]);

  useEffect(() => {
    loadRates();
  }, [loadRates]);

  const spotRate = fxData?.rates?.[targetCurrency] ?? 1;
  const numericAmount = Number(amount);
  const estimatedConverted = Number.isFinite(numericAmount) && numericAmount > 0
    ? (numericAmount * spotRate).toFixed(targetCurrency === 'JPY' ? 0 : 2)
    : '0.00';

  const handleSwap = () => {
    setBaseCurrency(targetCurrency);
    setTargetCurrency(baseCurrency);
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">FX Engine & Conversion Calculator</h1>
          <p className="page-subtitle">
            Informational exchange rate reference and simulated currency pair trends. No live FX execution is initiated.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.55rem', alignItems: 'center' }}>
          <span className="badge badge-amber">INDICATIVE / DEMO RATES</span>
          <button type="button" className="btn btn-ghost" onClick={loadRates} disabled={loading}>
            <IconRefresh width={14} height={14} />
            <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      <div className="split-grid" style={{ marginBottom: '1.25rem' }}>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h2 className="card-title">Indicative Conversion Calculator</h2>
            <span className="badge badge-mint">Simulated Quote</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '0.75rem', alignItems: 'end', marginBottom: '1rem' }}>
            <div className="form-group">
              <label className="detail-label">Base Currency</label>
              <select className="form-input" value={baseCurrency} onChange={(e) => setBaseCurrency(e.target.value)}>
                {SUPPORTED_FX_CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <button type="button" className="btn btn-ghost" onClick={handleSwap} title="Swap currencies">
              ⇄
            </button>

            <div className="form-group">
              <label className="detail-label">Target Currency</label>
              <select className="form-input" value={targetCurrency} onChange={(e) => setTargetCurrency(e.target.value)}>
                {SUPPORTED_FX_CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '1.1rem' }}>
            <label className="detail-label">Conversion Amount ({baseCurrency})</label>
            <input
              type="number"
              min="0"
              step="0.01"
              className="form-input"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div style={{ padding: '1rem 1.15rem', borderRadius: '14px', background: 'var(--mint-100)', border: '1px solid var(--border)' }}>
            <div className="detail-label">Estimated Converted Amount (Indicative Only)</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--primary)', margin: '0.25rem 0', fontVariantNumeric: 'tabular-nums' }}>
              {targetCurrency} {Number(estimatedConverted).toLocaleString()}
            </div>
            <div className="detail-label">
              1 {baseCurrency} = <strong>{spotRate}</strong> {targetCurrency} · Source: {fxData?.source || 'PayOrbit Simulated FX Reference'}
            </div>
            <div className="detail-label" style={{ fontSize: '0.71rem', marginTop: '3px' }}>
              Indicative timestamp: {fxData?.timestamp ? new Date(fxData.timestamp).toLocaleString() : '—'}
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h2 className="card-title">{baseCurrency}/{targetCurrency} 7-Day Demo Trend</h2>
            <span className="badge badge-amber">Simulated Trend</span>
          </div>
          <div style={{ width: '100%', height: 245 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={fxData?.history || []} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="fxGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#20A982" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#20A982" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={11} />
                <YAxis stroke="var(--text-muted)" fontSize={11} domain={['auto', 'auto']} />
                <Tooltip />
                <Area type="monotone" dataKey="rate" name={`${baseCurrency}/${targetCurrency}`} stroke="#20A982" strokeWidth={2} fill="url(#fxGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Indicative Rates vs. {baseCurrency}</h2>
          <span className="badge badge-amber">INDICATIVE / DEMO RATES</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
          {SUPPORTED_FX_CURRENCIES.map((code) => (
            <div
              key={code}
              onClick={() => code !== baseCurrency && setTargetCurrency(code)}
              style={{
                padding: '0.8rem 0.95rem',
                borderRadius: '12px',
                background: code === targetCurrency ? 'var(--mint-100)' : 'var(--surface)',
                border: `1px solid ${code === targetCurrency ? 'var(--primary-accent)' : 'var(--border)'}`,
                cursor: 'pointer',
              }}
            >
              <div className="detail-label">{baseCurrency} / {code}</div>
              <strong style={{ fontSize: '1.1rem', fontVariantNumeric: 'tabular-nums' }}>
                {fxData?.rates?.[code] ?? '—'}
              </strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
