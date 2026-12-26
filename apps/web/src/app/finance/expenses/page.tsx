'use client';

import { useEffect, useState } from 'react';
import {
  FileText,
  RefreshCw,
  ShieldAlert,
  ShoppingBag,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type Expense = {
  id: string;
  expenseNumber: string;
  vendorName: string;
  category: string;
  amount: number;
  currency: string;
  status: string;
  date: string;
};

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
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
        <p>Memuat pengeluaran…</p>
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

  const total = expenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <main className="finance-page">
      <section className="finance-hero">
        <h1>Expenses</h1>
        <p>Kelola pengeluaran dan biaya operasional.</p>
      </section>

      <section className="finance-overview">
        <div className="overview-card">
          <div className="overview-icon">
            <ShoppingBag size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">{total.toLocaleString('id-ID')}</div>
            <div className="overview-label">Total Pengeluaran</div>
          </div>
        </div>
      </section>

      <section className="finance-table-section">
        <h2>Daftar Pengeluaran</h2>
        {expenses.length === 0 ? (
          <p className="empty-state">
            Belum ada data pengeluaran.
          </p>
        ) : (
          <div className="finance-table">
            <table>
              <thead>
                <tr>
                  <th>Nomor</th>
                  <th>Vendor</th>
                  <th>Kategori</th>
                  <th>Jumlah</th>
                  <th>Mata Uang</th>
                  <th>Tanggal</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((e) => (
                  <tr key={e.id}>
                    <td>{e.expenseNumber}</td>
                    <td>{e.vendorName}</td>
                    <td>{e.category}</td>
                    <td>{e.amount.toLocaleString('id-ID')}</td>
                    <td>{e.currency}</td>
                    <td>{new Date(e.date).toLocaleDateString('id-ID')}</td>
                    <td>
                      <span className={`status-badge ${e.status}`}>
                        {e.status}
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
