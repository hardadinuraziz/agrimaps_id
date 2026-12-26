'use client';

import { useEffect, useState } from 'react';
import {
  FileText,
  RefreshCw,
  ShieldAlert,
  CreditCard,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type Invoice = {
  id: string;
  invoiceNumber: string;
  customerName: string;
  amount: number;
  currency: string;
  status: string;
  dueDate: string;
};

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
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
        <p>Memuat faktur…</p>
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
        <h1>Invoices</h1>
        <p>Kelola faktur penjualan dan tagihan.</p>
      </section>

      <section className="finance-table-section">
        <h2>Daftar Faktur</h2>
        {invoices.length === 0 ? (
          <p className="empty-state">
            Belum ada faktur.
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
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td>{inv.invoiceNumber}</td>
                    <td>{inv.customerName}</td>
                    <td>{inv.amount.toLocaleString('id-ID')}</td>
                    <td>{inv.currency}</td>
                    <td>{new Date(inv.dueDate).toLocaleDateString('id-ID')}</td>
                    <td>
                      <span className={`status-badge ${inv.status}`}>
                        {inv.status}
                      </span>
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
          <a href="/billing/invoices" className="action-btn">
            <CreditCard size={18} />
            Lihat Semua Faktur
          </a>
        </div>
      </section>
    </main>
  );
}
