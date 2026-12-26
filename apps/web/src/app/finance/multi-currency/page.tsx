'use client';

import { useEffect, useState } from 'react';
import {
  RefreshCw,
  ShieldAlert,
  Banknote,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type ExchangeRate = {
  id: string;
  baseCurrency: string;
  quoteCurrency: string;
  rate: number;
  source: string;
  fetchedAt: string;
};

export default function MultiCurrencyPage() {
  const [rates, setRates] = useState<ExchangeRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/finance/exchange-rates`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) return [];
        return (await r.json()) as ExchangeRate[];
      })
      .then((rs) => {
        if (active) {
          setRates(rs);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat exchange rates.');
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="finance-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat exchange rates…</p>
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
        <h1>Multi-Currency</h1>
        <p>Kurs mata uang dan konversi mata uang asing.</p>
      </section>

      <section className="finance-table-section">
        <h2>Exchange Rates</h2>
        {rates.length === 0 ? (
          <p className="empty-state">
            Belum ada data kurs mata uang.
          </p>
        ) : (
          <div className="finance-table">
            <table>
              <thead>
                <tr>
                  <th>Base</th>
                  <th>Quote</th>
                  <th>Rate</th>
                  <th>Source</th>
                  <th>Fetched At</th>
                </tr>
              </thead>
              <tbody>
                {rates.map((r) => (
                  <tr key={r.id}>
                    <td>{r.baseCurrency}</td>
                    <td>{r.quoteCurrency}</td>
                    <td>{r.rate.toLocaleString('id-ID', { minimumFractionDigits: 2 })}</td>
                    <td>{r.source}</td>
                    <td>{new Date(r.fetchedAt).toLocaleString('id-ID')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
