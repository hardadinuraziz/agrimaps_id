'use client';

import { useEffect, useState } from 'react';
import {
  FileText,
  RefreshCw,
  ShieldAlert,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type Reconciliation = {
  id: string;
  bankAccountId: string;
  statementPeriodStart: string;
  statementPeriodEnd: string;
  statementEndingBalance: number;
  bookBalance: number;
  difference: number;
  status: string;
  startedAt: string;
  completedAt: string | null;
};

export default function ReconciliationPage() {
  const [reconciliations, setReconciliations] = useState<Reconciliation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/finance/reconciliations`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Gagal memuat reconciliasi: ${r.status}`);
        return (await r.json()) as Reconciliation[];
      })
      .then((recs) => {
        if (active) {
          setReconciliations(recs);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat data reconciliasi.');
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="recon-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat data reconciliasi…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="recon-empty">
        <ShieldAlert size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="reconciliation-page">
      <section className="recon-hero">
        <h1>Reconciliasi Bank</h1>
        <p>Cocokkan transaksi bank dengan entri jurnal dan faktur.</p>
      </section>

      <section className="recon-list">
        <h2>Riwayat Reconciliasi</h2>
        {reconciliations.length === 0 ? (
          <p className="empty-state">
            Belum ada reconciliasi. Buat reconciliasi baru untuk memulai.
          </p>
        ) : (
          <div className="reconciliation-table">
            <table>
              <thead>
                <tr>
                  <th>Rekening Bank</th>
                  <th>Periode</th>
                  <th>Saldo Bank</th>
                  <th>Saldo Buku</th>
                  <th>Selisih</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {reconciliations.map((r) => (
                  <tr key={r.id}>
                    <td>{r.bankAccountId}</td>
                    <td>
                      {new Date(r.statementPeriodStart).toLocaleDateString('id-ID')} -{' '}
                      {new Date(r.statementPeriodEnd).toLocaleDateString('id-ID')}
                    </td>
                    <td>{r.statementEndingBalance.toLocaleString('id-ID')}</td>
                    <td>{r.bookBalance.toLocaleString('id-ID')}</td>
                    <td className={r.difference === 0 ? 'balanced' : 'unbalanced'}>
                      {r.difference.toLocaleString('id-ID')}
                    </td>
                    <td>
                      <span className={`status-badge ${r.status}`}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="recon-actions">
        <h2>Tindakan</h2>
        <div className="action-grid">
          <button className="action-btn">
            <CheckCircle size={18} />
            Buat Reconciliasi Baru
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
