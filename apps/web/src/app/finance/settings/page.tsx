'use client';

import { useEffect, useState } from 'react';
import {
  RefreshCw,
  ShieldAlert,
  Settings,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

export default function FinanceSettingsPage() {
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
        <p>Memuat pengaturan keuangan…</p>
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
        <h1>Finance Settings</h1>
        <p>Konfigurasi sistem keuangan.</p>
      </section>

      <section className="finance-empty-state">
        <Settings size={48} />
        <h2>Pengaturan Keuangan</h2>
        <p>Konfigurasi akan tersedia setelah modul keuangan diinisialisasi.</p>
      </section>
    </main>
  );
}
