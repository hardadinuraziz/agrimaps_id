'use client';

import { useEffect, useState } from 'react';
import {
  FileText,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type JournalEntry = {
  id: string;
  journalNumber: string;
  accountingDate: string;
  status: string;
  totalDebit: number;
  totalCredit: number;
  currency: string;
};

export default function TransactionsPage() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/finance/journal-entries`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Gagal memuat transaksi: ${r.status}`);
        return (await r.json()) as JournalEntry[];
      })
      .then((ents) => {
        if (active) {
          setEntries(ents);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat transaksi.');
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="finance-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat transaksi…</p>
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
        <h1>Transaksi</h1>
        <p>Catatan transaksi keuangan dan entri jurnal.</p>
      </section>

      <section className="finance-table-section">
        <h2>Daftar Transaksi</h2>
        {entries.length === 0 ? (
          <p className="empty-state">
            Belum ada transaksi. Buat entri jurnal baru untuk memulai.
          </p>
        ) : (
          <div className="finance-table">
            <table>
              <thead>
                <tr>
                  <th>Nomor Jurnal</th>
                  <th>Tanggal</th>
                  <th>Status</th>
                  <th>Debit</th>
                  <th>Kredit</th>
                  <th>Mata Uang</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id}>
                    <td>{e.journalNumber}</td>
                    <td>{new Date(e.accountingDate).toLocaleDateString('id-ID')}</td>
                    <td>
                      <span className={`status-badge ${e.status}`}>
                        {e.status}
                      </span>
                    </td>
                    <td>{e.totalDebit.toLocaleString('id-ID')}</td>
                    <td>{e.totalCredit.toLocaleString('id-ID')}</td>
                    <td>{e.currency}</td>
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
