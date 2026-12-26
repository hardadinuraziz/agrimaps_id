'use client';

import { useEffect, useState } from 'react';
import {
  RefreshCw,
  ShieldAlert,
  Bot,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

export default function FinanceAIPage() {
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
        <p>Memuat Finance AI…</p>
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
        <h1>Finance AI</h1>
        <p>Fitur AI untuk analisis keuangan.</p>
      </section>

      <section className="finance-empty-state">
        <Bot size={48} />
        <h2>Finance AI</h2>
        <p>
          Fitur AI tersedia berdasarkan entitlement langganan Anda.
          Output AI adalah rekomendasi dan tidak secara otomatis
          memposting entri jurnal atau menyetujui pembayaran.
        </p>
      </section>
    </main>
  );
}
