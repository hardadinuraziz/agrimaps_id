'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  CreditCard,
  FileText,
  RefreshCw,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { paymentsApi } from './api';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type Summary = {
  ok: boolean;
  invoiceCount: number;
  transactionCount: number;
  auditCount: number;
  totalRevenue: number;
  recentEvents: any[];
  activePlans: string[];
};

type Provider = {
  name: string;
  provider: string;
  capabilities: string[];
  configured: boolean;
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Menunggu',
  PAID: 'Lunas',
  FAILED: 'Gagal',
  REFUNDED: 'Dikembalikan',
  CANCELLED: 'Dibatalkan',
};

const STATUS_COLORS: Record<string, string> = {
  PENDING: '#b45309',
  PAID: 'var(--green-dark)',
  FAILED: '#dc2626',
  REFUNDED: '#6b7280',
  CANCELLED: '#6b7280',
};

export default function PaymentsPage() {
  const [orgId, setOrgId] = useState<string>('');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('agri_org_id');
    if (stored) setOrgId(stored);
  }, []);

  useEffect(() => {
    let active = true;

    const loadSummary = async () => {
      try {
        const data = await paymentsApi.paymentSummary();
        if (active) setSummary(data as Summary);
      } catch {
        // summary requires ADMIN; ignore for non-admin
      }
    };

    const loadProviders = async () => {
      try {
        const data = await paymentsApi.listProviders();
        if (active) setProviders((data.providers ?? []) as Provider[]);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load providers.');
      }
    };

    const loadInvoices = async () => {
      try {
        const data = await paymentsApi.listMyInvoices(orgId || undefined);
        if (active) setInvoices((data.invoices ?? []) as any[]);
      } catch {
        // ignore invoice load errors on dashboard
      }

      if (active) setLoading(false);
    };

    loadSummary();
    loadProviders();
    loadInvoices();

    return () => { active = false; };
  }, [orgId]);

  const formatMoney = (amount: number, currency = 'IDR') => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="payments-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat pembayaran…</p>
      </div>
    );
  }

  return (
    <main className="payments-page">
      <section className="payments-hero">
        <div className="hero-content">
          <h1>Pembayaran</h1>
          <p>Kelola checkout, transaksi, dan faktur pembayaran AgriMap AI.</p>
        </div>
        <div className="org-selector">
          <label>Organisasi:</label>
          <input
            type="text"
            placeholder="Masukkan ID organisasi"
            value={orgId}
            onChange={(e) => {
              setOrgId(e.target.value);
              localStorage.setItem('agri_org_id', e.target.value);
            }}
          />
        </div>
      </section>

      {!orgId && (
        <div className="org-picker-note">
          <AlertTriangle size={16} /> Masukkan ID organisasi untuk memulai.
        </div>
      )}

      {orgId && summary && (
        <section className="stats-grid">
          <div className="stat-card">
            <Wallet size={24} className="stat-icon" />
            <div className="stat-value">{formatMoney(summary.totalRevenue)}</div>
            <div className="stat-label">Total Pendapatan</div>
          </div>
          <div className="stat-card">
            <FileText size={24} className="stat-icon" />
            <div className="stat-value">{summary.invoiceCount}</div>
            <div className="stat-label">Faktur</div>
          </div>
          <div className="stat-card">
            <CreditCard size={24} className="stat-icon" />
            <div className="stat-value">{summary.transactionCount}</div>
            <div className="stat-label">Transaksi</div>
          </div>
          <div className="stat-card">
            <TrendingUp size={24} className="stat-icon" />
            <div className="stat-value">{summary.activePlans.length}</div>
            <div className="stat-label">Aktif Paket</div>
          </div>
        </section>
      )}

      {orgId && providers.length > 0 && (
        <section className="providers-section">
          <h3>Metode Pembayaran</h3>
          <div className="providers-grid">
            {providers.map((p) => (
              <div key={p.provider} className="provider-card">
                <div className="provider-header">
                  <span>{p.name}</span>
                  <span
                    className={`badge ${p.configured ? 'badge-configured' : 'badge-unconfigured'}`}
                  >
                    {p.configured ? 'Aktif' : 'Tidak dikonfigurasi'}
                  </span>
                </div>
                <p className="provider-desc">{p.provider}</p>
                <div className="provider-caps">
                  {p.capabilities.map((cap) => (
                    <span key={cap} className="chip">{cap}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {orgId && (
        <section className="recent-invoices">
          <h3>Faktur Terbaru</h3>
          {invoices.length === 0 ? (
            <div className="empty-state">
              <FileText size={32} className="empty-icon" />
              <p>Belum ada faktur pembayaran.</p>
            </div>
          ) : (
            <div className="invoice-table-wrap">
              <table className="invoice-table">
                <thead>
                  <tr>
                    <th>Nomor</th>
                    <th>Status</th>
                    <th>Jumlah</th>
                    <th>Tanggal</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.slice(0, 5).map((inv) => (
                    <tr key={inv.id}>
                      <td>{inv.number ?? inv.id}</td>
                      <td>
                        <span
                          className={`status-chip ${STATUS_COLORS[inv.status] ?? '#6b7280'}`}
                        >
                          {STATUS_LABELS[inv.status] ?? inv.status}
                        </span>
                      </td>
                      <td>{formatMoney(inv.amount ?? 0, inv.currency)}</td>
                      <td>{inv.createdAt ? new Date(inv.createdAt).toLocaleDateString('id-ID') : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}




