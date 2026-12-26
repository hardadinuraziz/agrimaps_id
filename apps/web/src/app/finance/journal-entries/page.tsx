'use client';

import { useEffect, useState } from 'react';
import {
  FileText,
  RefreshCw,
  ShieldAlert,
  Edit,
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

export default function JournalEntriesPage() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/finance/journal-entries`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) return [];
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
          setError(err instanceof Error ? err.message : 'Gagal memuat entri jurnal.');
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="finance-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat entri jurnal…</p>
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
        <h1>Journal Entries</h1>
        <p>Entri jurnal untuk pencatatan transaksi keuangan.</p>
      </section>

      <section className="finance-table-section">
        <h2>Entri Jurnal</h2>
        {entries.length === 0 ? (
          <p className="empty-state">
            Belum ada entri jurnal.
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
                  <th>Aksi</th>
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
                    <td>
                      <button className="action-btn-small">
                        <Edit size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="finance-actions">
        <div className="action-grid">
          <button className="action-btn">
            <Edit size={18} />
            Buat Entri Jurnal Baru
          </button>
        </div>
      </section>
    </main>
  );
}
