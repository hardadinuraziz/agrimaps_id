'use client';

import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type ARItem = {
  id: string;
  invoiceNumber: string;
  customerName: string;
  amount: number;
  currency: string;
  dueDate: string;
  status: string;
};

export default function AccountsReceivablePage() {
  const [items, setItems] = useState<ARItem[]>([]);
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
        <p>Memuat piutang…</p>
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

  const totalAR = items.reduce((sum, i) => sum + i.amount, 0);

  return (
    <main className="finance-page">
      <section className="finance-hero">
        <h1>Accounts Receivable</h1>
        <p>Piutang usaha dari pelanggan.</p>
      </section>

      <section className="finance-overview">
        <div className="overview-card">
          <div className="overview-icon">
            <ArrowUpRight size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">{totalAR.toLocaleString('id-ID')}</div>
            <div className="overview-label">Total Piutang</div>
          </div>
        </div>
      </section>

      <section className="finance-table-section">
        <h2>Daftar Piutang</h2>
        {items.length === 0 ? (
          <p className="empty-state">
            Belum ada data piutang.
          </p>
        ) : (
          <div className="finance-table">
            <table>
              <thead>
                <tr>
                  <th>Nomor Faktur</th>
                  <th>Pelanggan</th>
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
                    <td>{i.customerName}</td>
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
