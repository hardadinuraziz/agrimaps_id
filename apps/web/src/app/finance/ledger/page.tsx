'use client';

import { useEffect, useState } from 'react';
import {
  FileText,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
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

export default function LedgerPage() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/finance/journal-entries`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Gagal memuat jurnal: ${r.status}`);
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
          setError(err instanceof Error ? err.message : 'Gagal memuat data buku besar.');
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="ledger-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat entri jurnal…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="ledger-empty">
        <ShieldAlert size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="ledger-page">
      <section className="ledger-hero">
        <h1>Buku Besar</h1>
        <p>Entri jurnal dan pencatatan transaksi keuangan.</p>
      </section>

      <section className="ledger-list">
        <h2>Entri Jurnal</h2>
        {entries.length === 0 ? (
          <p className="empty-state">
            Belum ada entri jurnal. Buat entri baru untuk memulai.
          </p>
        ) : (
          <div className="ledger-table">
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

      <section className="ledger-actions">
        <h2>Tindakan</h2>
        <div className="action-grid">
          <button className="action-btn">
            <FileText size={18} />
            Buat Entri Jurnal Baru
          </button>
          <button className="action-btn action-btn-refresh" onClick={() => window.location.reload()}>
            <RefreshCw size={18} />
            Segarkan
          </button>
        </div>
      </section>
    </main>
  );
}
