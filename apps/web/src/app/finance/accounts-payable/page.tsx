'use client';

import { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type APItem = {
  id: string;
  invoiceNumber: string;
  vendorName: string;
  amount: number;
  currency: string;
  dueDate: string;
  status: string;
};

export default function AccountsPayablePage() {
  const [items, setItems] = useState<APItem[]>([]);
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
        <p>Memuat utang…</p>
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

  const totalAP = items.reduce((sum, i) => sum + i.amount, 0);

  return (
    <main className="finance-page">
      <section className="finance-hero">
        <h1>Accounts Payable</h1>
        <p>Utang usaha kepada vendor.</p>
      </section>

      <section className="finance-overview">
        <div className="overview-card">
          <div className="overview-icon">
            <ArrowDownLeft size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">{totalAP.toLocaleString('id-ID')}</div>
            <div className="overview-label">Total Utang</div>
          </div>
        </div>
      </section>

      <section className="finance-table-section">
        <h2>Daftar Utang</h2>
        {items.length === 0 ? (
          <p className="empty-state">
            Belum ada data utang.
          </p>
        ) : (
          <div className="finance-table">
            <table>
              <thead>
                <tr>
                  <th>Nomor Faktur</th>
                  <th>Vendor</th>
                  <th>Jumlah</th>
                  <th>Mata Uang</th>
                  <th>Jatuh Tempo</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.id}>
                    <td>{i.invoiceNumber}</td>
                    <td>{i.vendorName}</td>
                    <td>{i.amount.toLocaleString('id-ID')}</td>
                    <td>{i.currency}</td>
                    <td>{new Date(i.dueDate).toLocaleDateString('id-ID')}</td>
                    <td>
                      <span className={`status-badge ${i.status}`}>
                        {i.status}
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
