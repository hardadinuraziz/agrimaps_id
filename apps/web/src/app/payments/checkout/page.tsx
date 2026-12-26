'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle, CreditCard, RefreshCw } from 'lucide-react';
import { paymentsApi } from '../api';

const PLANS = [
  { key: 'FREE', name: 'Free', amount: 0 },
  { key: 'PRO', name: 'Pro', amount: 149000 },
  { key: 'ENTERPRISE', name: 'Enterprise', amount: 499000 },
];

const PROVIDERS = [
  { value: 'mock', label: 'Mock (development)' },
  { value: 'stripe', label: 'Stripe' },
  { value: 'midtrans', label: 'Midtrans' },
  { value: 'xendit', label: 'Xendit' },
];

export default function PaymentsCheckoutPage() {
  const [orgId, setOrgId] = useState<string>('');
  const [plan, setPlan] = useState('PRO');
  const [interval, setInterval] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [currency, setCurrency] = useState<'IDR' | 'USD'>('IDR');
  const [provider, setProvider] = useState<'mock' | 'stripe' | 'midtrans' | 'xendit'>('mock');
  const [areaHectares, setAreaHectares] = useState('');
  const [discountCode, setDiscountCode] = useState('');
  const [taxRate, setTaxRate] = useState('');
  const [loading, setLoading] = useState(false);
  [loading];

  const [result, setResult] = useState<{ ok: boolean; url?: string; error?: string } | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('agri_org_id');
    if (stored) setOrgId(stored);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setResult(null);
    setLoading(true);

    try {
      await paymentsApi.createCheckoutSession({
        plan,
        interval,
        currency,
        provider,
        organizationId: orgId || undefined,
        areaHectares: areaHectares ? parseFloat(areaHectares) : undefined,
        discountCode: discountCode || undefined,
        taxRate: taxRate ? parseFloat(taxRate) : undefined,
      });
      setResult({ ok: true, url: '/payments/invoices' });
    } catch (err) {
      setResult({ ok: false, error: err instanceof Error ? err.message : 'Checkout gagal.' });
    } finally {
      setLoading(false);
    }
  };

  const planItem = PLANS.find((p) => p.key === plan);

  return (
    <main className="payments-page">
      <section className="payments-hero">
        <div className="hero-content">
          <h1>Checkout Pembayaran</h1>
          <p>Buat sesi checkout untuk langganan AgriMap AI.</p>
        </div>
        <div className="org-selector">
          <label>Organisasi:</label>
          <input
            type="text"
            placeholder="Masukkan ID organisasi"
            value={orgId}
            onChange={(e) => {
              setOrgId(e.target.value);
              localStorage.setItem('agri_org_id', e.target.value);
            }}
          />
        </div>
      </section>

      {!orgId && (
        <div className="org-picker-note">
          <AlertTriangle size={16} /> Masukkan ID organisasi untuk memulai.
        </div>
      )}

      {orgId && (
        <section className="checkout-form">
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <div className="form-group">
                <label>Paket Langganan</label>
                <select
                  value={plan}
                  onChange={(e) => setPlan(e.target.value)}
                  className="w-full pl-3 py-2 border rounded-lg"
                >
                  {PLANS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.name} - {p.amount === 0 ? 'Gratis' : p.amount.toLocaleString('id-ID')} {currency}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Interval Tagihan</label>
                <select
                  value={interval}
                  onChange={(e) => setInterval(e.target.value as 'MONTHLY' | 'YEARLY')}
                  className="w-full pl-3 py-2 border rounded-lg"
                >
                  <option value="MONTHLY">Bulanan</option>
                  <option value="YEARLY">Tahunan</option>
                </select>
              </div>
              <div className="form-group">
                <label>Mata Uang</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as 'IDR' | 'USD')}
                  className="w-full pl-3 py-2 border rounded-lg"
                >
                  <option value="IDR">IDR</option>
                  <option value="USD">USD</option>
                </select>
              </div>
              <div className="form-group">
                <label>Penyedia Pembayaran</label>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value as 'mock' | 'stripe' | 'midtrans' | 'xendit')}
                  className="w-full pl-3 py-2 border rounded-lg"
                >
                  {PROVIDERS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Luas Area (hektare)</label>
              <input
                type="number"
                step="0.0001"
                value={areaHectares}
                onChange={(e) => setAreaHectares(e.target.value)}
                placeholder="Opsional untuk paket korporat"
                className="w-full pl-3 py-2 border rounded-lg"
              />
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>Kode Diskon</label>
                <input
                  type="text"
                  value={discountCode}
                  onChange={(e) => setDiscountCode(e.target.value)}
                  placeholder="Masukkan kode diskon"
                  className="w-full pl-3 py-2 border rounded-lg"
                />
              </div>
              <div className="form-group">
                <label>Tarif Pajak (%)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  placeholder="0"
                  className="w-full pl-3 py-2 border rounded-lg"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn btn-primary"
            >
              {loading ? (
                <span>
                  <RefreshCw size={16} className="spin" /> Memproses…
                </span>
              ) : (
                <span>
                  <CreditCard size={16} /> Buat Sesi Checkout
                </span>
              )}
            </button>
          </form>

          {planItem && (
            <div className="plan-summary">
              <h3>Ringkasan Paket</h3>
              <div className="plan-row">
                <span>Paket</span>
                <span>{planItem.name}</span>
              </div>
              <div className="plan-row">
                <span>Interval</span>
                <span>{interval === 'MONTHLY' ? 'Bulanan' : 'Tahunan'}</span>
              </div>
              <div className="plan-row total">
                <span>Total</span>
                <span>
                  {planItem.amount === 0 ? 'Gratis' : planItem.amount.toLocaleString('id-ID')} {currency}
                </span>
              </div>
            </div>
          )}

          {result && (
            <div
              className={`result-box ${result.ok ? 'result-success' : 'result-error'}`}
            >
              {result.ok ? (
                <>
                  <CheckCircle size={20} className="result-icon" />
                  <p>Sesi checkout berhasil dibuat.</p>
                </>
              ) : (
                <>
                  <AlertTriangle size={20} className="result-icon" />
                  <p>{result.error}</p>
                </>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
}




