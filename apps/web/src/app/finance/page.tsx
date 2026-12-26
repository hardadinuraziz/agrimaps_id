'use client';

import { useEffect, useState } from 'react';
import {
  Banknote,
  CreditCard,
  FileText,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type FinanceOverview = {
  totalBankConnections: number;
  activeBankConnections: number;
  pendingReconciliations: number;
  totalBookBalance: number;
  totalStatementBalance: number;
  unreconciledAmount: number;
};

type BankConnectionSummary = {
  id: string;
  provider: string;
  connectionStatus: string;
  lastSyncAt: string | null;
  bankAccounts: Array<{
    accountNumber: string;
    accountName: string;
    currency: string;
    balance: number;
  }>;
};

export default function FinancePage() {
  const [overview, setOverview] = useState<FinanceOverview | null>(null);
  const [connections, setConnections] = useState<BankConnectionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    Promise.all([
      fetch(`${API_BASE}/finance/overview`, {
        credentials: 'include',
      }).then(async (r) => {
        if (!r.ok) throw new Error(`Gagal memuat overview: ${r.status}`);
        return (await r.json()) as FinanceOverview;
      }),
      fetch(`${API_BASE}/finance/bank-connections`, {
        credentials: 'include',
      }).then(async (r) => {
        if (!r.ok) throw new Error(`Gagal memuat koneksi bank: ${r.status}`);
        return (await r.json()) as BankConnectionSummary[];
      }),
    ])
      .then(([ov, conns]) => {
        if (active) {
          setOverview(ov);
          setConnections(conns);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat data keuangan.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="finance-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat data keuangan…</p>
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="finance-empty">
        <ShieldAlert size={24} />
        <p>{error || 'Data keuangan tidak tersedia.'}</p>
      </div>
    );
  }

  return (
    <main className="finance-page">
      <section className="finance-hero">
        <h1>Pusat Manajemen Keuangan</h1>
        <p>Kelola koneksi bank, buku besar, dan reconciliasi bank Anda.</p>
      </section>

      <section className="finance-overview">
        <div className="overview-card">
          <div className="overview-icon">
            <CreditCard size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">{overview.totalBankConnections}</div>
            <div className="overview-label">Koneksi Bank</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon">
            <TrendingUp size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">{overview.activeBankConnections}</div>
            <div className="overview-label">Aktif</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon">
            <FileText size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">{overview.pendingReconciliations}</div>
            <div className="overview-label">Reconciliasi Tertunda</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon">
            <Banknote size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">
              {overview.totalBookBalance.toLocaleString('id-ID')}
            </div>
            <div className="overview-label">Saldo Buku</div>
          </div>
        </div>
      </section>

      <section className="finance-bank-connections">
        <h2>Koneksi Bank</h2>
        <div className="bank-connection-list">
          {connections.length === 0 ? (
            <p className="empty-state">
              Belum ada koneksi bank. Tambahkan koneksi bank baru untuk memulai.
            </p>
          ) : (
            connections.map((conn) => (
              <div key={conn.id} className="bank-connection-item">
                <div className="bank-connection-info">
                  <div className="bank-connection-provider">{conn.provider}</div>
                  <div className="bank-connection-status">
                    {conn.connectionStatus}
                  </div>
                  <div className="bank-connection-last-sync">
                    Sinkronisasi terakhir:{' '}
                    {conn.lastSyncAt
                      ? new Date(conn.lastSyncAt).toLocaleDateString('id-ID')
                      : 'Belum pernah'}
                  </div>
                </div>
                <div className="bank-connection-accounts">
                  {conn.bankAccounts.map((acc) => (
                    <div key={acc.accountNumber} className="bank-account-summary">
                      <div className="bank-account-number">{acc.accountNumber}</div>
                      <div className="bank-account-name">{acc.accountName}</div>
                      <div className="bank-account-balance">
                        {acc.currency} {acc.balance.toLocaleString('id-ID')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="finance-actions">
        <h2>Tindakan Cepat</h2>
        <div className="action-grid">
          <a href="/finance/bank-connections" className="action-btn">
            <CreditCard size={18} />
            Kelola Koneksi Bank
          </a>
          <a href="/finance/ledger" className="action-btn">
            <FileText size={18} />
            Buku Besar
          </a>
          <a href="/finance/reconciliation" className="action-btn">
            <Users size={18} />
            Reconciliasi Bank
          </a>
          <button className="action-btn action-btn-refresh" onClick={() => window.location.reload()}>
            <RefreshCw size={18} />
            Segarkan Data
          </button>
        </div>
      </section>
    </main>
  );
}
