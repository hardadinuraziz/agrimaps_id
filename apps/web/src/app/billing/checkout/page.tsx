'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, CreditCard, Lock, ShieldCheck } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

export default function CheckoutPage() {
  const [plan, setPlan] = useState<string>('PRO');
  const [currency, setCurrency] = useState<string>('IDR');
  const [organizationId, setOrganizationId] = useState<string>('');
  const [areaHectares, setAreaHectares] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE}/billing/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          plan,
          currency,
          organizationId: organizationId || undefined,
          areaHectares: areaHectares ? Number(areaHectares) : undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Gagal membuat checkout: ${response.status} ${errorData}`);
      }

      const result = await response.json();
      if (result.checkoutUrl) {
        setCheckoutUrl(result.checkoutUrl);
      } else {
        setError('URL checkout tidak tersedia dari pembayar.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses checkout.');
    } finally {
      setLoading(false);
    }
  };

  if (checkoutUrl) {
    return (
      <main className="billing-page">
        <section className="billing-redirect">
          <ShieldCheck size={32} />
          <h2>Dialihkan ke pembayar</h2>
          <p>Anda akan dialihkan ke halaman pembayaran untuk menyelesaikan transaksi.</p>
          <a href={checkoutUrl} target="_blank" rel="noopener noreferrer" className="billing-btn billing-btn-primary">
            Buka Halaman Pembayaran <ArrowRight size={14} />
          </a>
          <p className="billing-redirect-note">
            Jika halaman tidak terbuka otomatis, klik tombol di atas.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="billing-page">
      <section className="billing-checkout-form">
        <h1>Checkout Pembayaran</h1>
        <form onSubmit={handleCheckout} className="billing-form">
          <div className="billing-form-group">
            <label>Paket Langganan</label>
            <select
              value={plan}
              onChange={(e) => setPlan(e.target.value)}
              className="billing-select"
            >
              <option value="FREE">Gratis</option>
              <option value="PRO">Individu Pro</option>
              <option value="ENTERPRISE">Korporasi</option>
            </select>
          </div>

          <div className="billing-form-group">
            <label>Mata Uang</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="billing-select"
            >
              <option value="IDR">Rupiah Indonesia (Rp)</option>
              <option value="USD">US Dollar ($)</option>
            </select>
          </div>

          {plan === 'ENTERPRISE' && (
            <>
              <div className="billing-form-group">
                <label>ID Organisasi</label>
                <input
                  type="text"
                  value={organizationId}
                  onChange={(e) => setOrganizationId(e.target.value)}
                  placeholder="Masukkan ID organisasi"
                  className="billing-input"
                />
              </div>
              <div className="billing-form-group">
                <label>Luas Lahan (hektare)</label>
                <input
                  type="number"
                  value={areaHectares}
                  onChange={(e) => setAreaHectares(e.target.value)}
                  step="any"
                  min="0.000001"
                  placeholder="Masukkan luas lahan dalam hektare"
                  className="billing-input"
                />
              </div>
            </>
          )}

          <div className="billing-security-badge">
            <Lock size={16} />
            <span>Transaksi dienkripsi dan aman</span>
          </div>

          <button
            type="submit"
            className="billing-btn billing-btn-primary"
            disabled={loading}
          >
            {loading ? 'Memproses…' : 'Lanjutkan ke Pembayaran'}
          </button>

          {error && (
            <div className="billing-error" role="alert">
              {error}
            </div>
          )}
        </form>
      </section>
    </main>
  );
}
