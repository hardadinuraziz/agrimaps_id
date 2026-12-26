'use client';

import { useEffect, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  RefreshCw,
  ShieldAlert,
  Banknote,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

export default function CashflowPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/finance/overview`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Gagal memuat cashflow: ${r.status}`);
        return await r.json();
      })
      .then(() => {
        if (active) setLoading(false);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat cashflow.');
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="finance-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat cashflow…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="finance-empty">
        <ShieldAlert size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="finance-page">
      <section className="finance-hero">
        <h1>Cashflow</h1>
        <p>Arus kas masuk dan keluar.</p>
      </section>

      <section className="finance-overview">
        <div className="overview-card">
          <div className="overview-icon">
            <Banknote size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">0</div>
            <div className="overview-label">Saldo Kas</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon">
            <TrendingUp size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">0</div>
            <div className="overview-label">Kas Masuk</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon">
            <TrendingDown size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">0</div>
            <div className="overview-label">Kas Keluar</div>
          </div>
        </div>
      </section>

      <section className="finance-empty-state">
        <p className="empty-state">
          Data cashflow akan ditampilkan setelah transaksi tersedia.
        </p>
      </section>
    </main>
  );
}
