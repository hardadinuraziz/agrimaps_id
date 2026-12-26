'use client';

import { useEffect, useState } from 'react';
import {
  FileText,
  RefreshCw,
  ShieldAlert,
  Calendar,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type Period = {
  id: string;
  periodName: string;
  startDate: string;
  endDate: string;
  status: string;
};

export default function AccountingPeriodsPage() {
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setTimeout(() => {
      if (active) {
        setLoading(false);
      }
    }, 500);
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="finance-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat periode akuntansi…</p>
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
        <h1>Accounting Periods</h1>
        <p>Kelola periode akuntansi dan tutup buku.</p>
      </section>

      <section className="finance-table-section">
        <h2>Daftar Periode</h2>
        {periods.length === 0 ? (
          <p className="empty-state">
            Belum ada periode akuntansi.
          </p>
        ) : (
          <div className="finance-table">
            <table>
              <thead>
                <tr>
                  <th>Nama Periode</th>
                  <th>Mulai</th>
                  <th>Selesai</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {periods.map((p) => (
                  <tr key={p.id}>
                    <td>{p.periodName}</td>
                    <td>{new Date(p.startDate).toLocaleDateString('id-ID')}</td>
                    <td>{new Date(p.endDate).toLocaleDateString('id-ID')}</td>
                    <td>
                      <span className={`status-badge ${p.status}`}>
                        {p.status}
                      </span>
                    </td>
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
