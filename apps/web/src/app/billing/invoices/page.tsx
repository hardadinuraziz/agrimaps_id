'use client';

import { useEffect, useState } from 'react';
import { FileText, Clock } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type Invoice = {
  id: string;
  number: string;
  status: string;
  amount: number;
  currency: string;
  createdAt: string;
  paidAt?: string;
  dueAt?: string;
};

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/payments/invoices`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Gagal memuat faktur: ${r.status}`);
        return (await r.json()) as Invoice[];
      })
      .then((result) => {
        if (active) {
          setInvoices(result);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Faktur tidak dapat dimuat.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const STATUS_LABELS: Record<string, string> = {
    DRAFT: 'Konsep',
    OPEN: 'Terbuka',
    PAID: 'Dibayar',
    VOID: 'Dibatalkan',
    UNCOLLECTIBLE: 'Tidak Dapat Ditagihkan',
  };

  if (loading) {
    return (
      <div className="billing-empty">
        <Clock size={24} className="spin" />
        <p>Memuat faktur…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="billing-empty">
        <p>{error}</p>
      </div>
    );
  }

  const PRICE_FORMAT = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  });

  return (
    <main className="billing-page">
      <section className="billing-invoices-hero">
        <h1>Riwayat Faktur</h1>
        <p>Lihat dan kelola faktur pembayaran Anda.</p>
      </section>

      <section className="billing-invoices-table">
        <table className="billing-table">
          <thead>
            <tr>
              <th>Nomor Faktur</th>
              <th>Status</th>
              <th>Jumlah</th>
              <th>Mata Uang</th>
              <th>Tanggal Dibuat</th>
              <th>Tanggal Jatuh Tempo</th>
            </tr>
          </thead>
          <tbody>
            {invoices.length === 0 ? (
              <tr>
                <td colSpan={6} className="billing-empty-row">
                  Belum ada faktur.
                </td>
              </tr>
            ) : (
              invoices.map((inv) => (
                <tr key={inv.id}>
                  <td>
                    <FileText size={14} className="billing-table-icon" />
                    {inv.number}
                  </td>
                  <td>
                    <span className={`billing-status-badge ${inv.status.toLowerCase()}`}>
                      {STATUS_LABELS[inv.status] ?? inv.status}
                    </span>
                  </td>
                  <td>{PRICE_FORMAT.format(inv.amount)}</td>
                  <td>{inv.currency}</td>
                  <td>{new Date(inv.createdAt).toLocaleDateString('id-ID')}</td>
                  <td>{inv.dueAt ? new Date(inv.dueAt).toLocaleDateString('id-ID') : '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </main>
  );
}
