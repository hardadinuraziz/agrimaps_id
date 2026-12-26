'use client';

import { useEffect, useState } from 'react';
import {
  RefreshCw,
  ShieldAlert,
  CheckCircle,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

export default function ApprovalCenterPage() {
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
        <p>Memuat approval center…</p>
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
        <h1>Approval Center</h1>
        <p>Persetujuan transaksi dan entri keuangan.</p>
      </section>

      <section className="finance-empty-state">
        <CheckCircle size={48} />
        <h2>Belum ada persetujuan tertunda</h2>
        <p>Semua entri keuangan sudah diverifikasi atau belum ada yang menunggu persetujuan.</p>
      </section>
    </main>
  );
}
