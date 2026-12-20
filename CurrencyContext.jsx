import React, { createContext, useState, useContext, useCallback } from 'react';

const CurrencyContext = createContext();

export const SUPPORTED_FX_CURRENCIES = ['USD', 'EUR', 'GBP', 'AED', 'INR', 'SGD', 'HKD', 'JPY'];

const INDICATIVE_DEMO_RATES = {
  USD: 1,
  INR: 85.42,
  EUR: 0.924,
  GBP: 0.786,
  AED: 3.6725,
  SGD: 1.342,
  HKD: 7.785,
  JPY: 153.4,
};

export function CurrencyProvider({ children }) {
  const [currency, setCurrency] = useState('USD');
  const [rates, setRates] = useState(INDICATIVE_DEMO_RATES);
  const [isLive] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date().toISOString());
  const [fxSource, setFxSource] = useState('PayOrbit Indicative / Demo Rates');

  const refreshRates = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const token = localStorage.getItem('payorbit_session_token') || '';
      const res = await fetch('/api/fx/rates?base=USD&target=INR', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.rates) {
          setRates((prev) => ({ ...prev, ...data.rates }));
          setLastUpdated(data.timestamp || new Date().toISOString());
          setFxSource(data.source || 'PayOrbit Simulated FX Reference');
        }
      }
    } catch {
      // Fallback safely to deterministic indicative demo rates
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  const toggleCurrency = () => {
    setCurrency((prev) => (prev === 'USD' ? 'INR' : 'USD'));
  };

  const format = (amountUsd, code = currency) => {
    const rate = rates[code] ?? 1;
    const locale = code === 'INR' ? 'en-IN' : 'en-US';
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      maximumFractionDigits: code === 'JPY' ? 0 : 2,
    }).format((Number(amountUsd) || 0) * rate);
  };

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        toggleCurrency,
        format,
        rates,
        isLive,
        isRefreshing,
        lastUpdated,
        fxSource,
        refreshRates,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export const useCurrency = () => useContext(CurrencyContext);
