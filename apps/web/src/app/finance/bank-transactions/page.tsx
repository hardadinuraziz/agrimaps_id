'use client';

import { useEffect, useState } from 'react';
import {
  CreditCard,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { bankApi, formatMoney } from '../api';

type BankTransactionRow = {
  id: string;
  connectionId: string;
  connectionProvider: string;
  syncId: string;
  syncStatus: string;
  transactionsSynced: number;
  errorMessage: string | null;
  createdAt: string;
};

export default function BankTransactionsPage() {
  const [transactions, setTransactions] = useState<BankTransactionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    bankApi.listConnections()
      .then((connections) => {
        if (!active) return;
        const rows: BankTransactionRow[] = [];
        for (const conn of connections) {
          for (const sync of conn.recentSyncs) {
            rows.push({
              id: sync.id,
              connectionId: conn.id,
              connectionProvider: conn.provider,
              syncId: sync.id,
              syncStatus: sync.status,
              transactionsSynced: sync.transactionsSynced,
              errorMessage: sync.errorMessage,
              createdAt: sync.createdAt,
            });
          }
        }
        rows.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        setTransactions(rows);
        setLoading(false);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat transaksi bank.');
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="finance-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat transaksi bank…</p>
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

  const totalSynced = transactions.reduce(
    (sum, t) => sum + t.transactionsSynced,
    0,
  );
  const completedSyncs = transactions.filter(
    (t) => t.syncStatus === 'COMPLETED',
  ).length;

  return (
    <main className="finance-page">
      <section className="finance-hero">
        <h1>Transaksi Bank</h1>
        <p>Pantau aktivitas sinkronisasi transaksi dari semua koneksi bank.</p>
      </section>

      <section className="finance-overview">
        <div className="overview-card">
          <div className="overview-icon">
            <CreditCard size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">{transactions.length}</div>
            <div className="overview-label">Sinkronisasi</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon">
            <TrendingUp size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">{totalSynced}</div>
            <div className="overview-label">Total Transaksi Disinkronkan</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon">
            <RefreshCw size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">{completedSyncs}</div>
            <div className="overview-label">Selesai</div>
          </div>
        </div>
      </section>

      {transactions.length === 0 ? (
        <section className="finance-empty-state">
          <CreditCard size={48} />
          <h2>Belum ada transaksi bank</h2>
          <p>
            Hubungkan bank dan lakukan sinkronisasi pertama di halaman Koneksi
            Bank untuk melihat transaksi Anda di sini.
          </p>
        </section>
      ) : (
        <section className="bank-transactions-section">
          <h2>Aktivitas Sinkronisasi Terkini</h2>
          <div className="overflow-x-auto">
            <table className="invoice-table w-full">
              <thead>
                <tr>
                  <th className="text-left">Bank</th>
                  <th className="text-left">Status Sinkronisasi</th>
                  <th className="text-right">Jumlah Transaksi</th>
                  <th className="text-left">Tanggal</th>
                  <th className="text-left">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id} className="border-b">
                    <td className="font-medium">{tx.connectionProvider}</td>
                    <td>
                      <span
                        className={`status-badge ${
                          tx.syncStatus === 'COMPLETED'
                            ? 'bg-green-100 text-green-800'
                            : tx.syncStatus === 'PENDING'
                              ? 'bg-yellow-100 text-yellow-800'
                              : tx.syncStatus === 'FAILED'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {tx.syncStatus}
                      </span>
                    </td>
                    <td className="text-right font-medium">
                      {tx.transactionsSynced}
                    </td>
                    <td className="text-sm text-gray-500">
                      {new Date(tx.createdAt).toLocaleDateString('id-ID')}
                    </td>
                    <td className="text-sm text-gray-500">
                      {tx.errorMessage ?? '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}




