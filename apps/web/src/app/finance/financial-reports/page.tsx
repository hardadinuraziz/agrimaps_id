'use client';

import { useEffect, useState } from 'react';
import {
  FileText,
  RefreshCw,
  ShieldAlert,
  BarChart,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

export default function FinancialReportsPage() {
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
        <p>Memuat laporan keuangan…</p>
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
        <h1>Financial Reports</h1>
        <p>Laporan keuangan dan standar akuntansi.</p>
      </section>

      <section className="finance-empty-state">
        <BarChart size={48} />
        <h2>Belum ada laporan</h2>
        <p>Buat laporan keuangan baru untuk memulai.</p>
      </section>
    </main>
  );
}
