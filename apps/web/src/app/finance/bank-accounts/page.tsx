'use client';

import { useEffect, useState } from 'react';
import {
  Banknote,
  RefreshCw,
  ShieldAlert,
  CreditCard,
} from 'lucide-react';
import { bankApi, formatMoney } from '../api';

type BankAccountRow = {
  id: string;
  connectionId: string;
  provider: string;
  externalAccountId: string | null;
  accountNumber: string | null;
  accountName: string | null;
  currency: string;
  balance: number;
  balanceAsOf: string | null;
  isActive: boolean;
  connectionStatus: string;
};

export default function BankAccountsPage() {
  const [accounts, setAccounts] = useState<BankAccountRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    bankApi.listConnections()
      .then((connections) => {
        if (!active) return;
        const rows: BankAccountRow[] = [];
        for (const conn of connections) {
          for (const acc of conn.bankAccounts) {
            rows.push({
              id: acc.id,
              connectionId: conn.id,
              provider: conn.provider,
              externalAccountId: acc.externalAccountId,
              accountNumber: acc.accountNumber,
              accountName: acc.accountName,
              currency: acc.currency,
              balance: acc.balance,
              balanceAsOf: acc.balanceAsOf,
              isActive: acc.isActive,
              connectionStatus: conn.connectionStatus,
            });
          }
        }
        setAccounts(rows);
        setLoading(false);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat rekening bank.');
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="finance-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat rekening bank…</p>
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

  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);
  const activeAccounts = accounts.filter((a) => a.connectionStatus === 'ACTIVE').length;

  return (
    <main className="finance-page">
      <section className="finance-hero">
        <h1>Rekening Bank</h1>
        <p>Lihat semua rekening bank yang tersinkron dan saldo terkini.</p>
      </section>

      <section className="finance-overview">
        <div className="overview-card">
          <div className="overview-icon">
            <CreditCard size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">{accounts.length}</div>
            <div className="overview-label">Rekening Bank</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon">
            <Banknote size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">{activeAccounts}</div>
            <div className="overview-label">Aktif</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon">
            <RefreshCw size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">{formatMoney(totalBalance, 'IDR')}</div>
            <div className="overview-label">Total Saldo</div>
          </div>
        </div>
      </section>

      {accounts.length === 0 ? (
        <section className="finance-empty-state">
          <Banknote size={48} />
          <h2>Belum ada rekening bank</h2>
          <p>
            Hubungkan bank terlebih dahulu di halaman Koneksi Bank untuk
            melihat rekening Anda di sini.
          </p>
        </section>
      ) : (
        <section className="bank-accounts-section">
          <h2>Daftar Rekening</h2>
          <div className="overflow-x-auto">
            <table className="invoice-table w-full">
              <thead>
                <tr>
                  <th className="text-left">Bank</th>
                  <th className="text-left">Nomor Rekening</th>
                  <th className="text-left">Nama Rekening</th>
                  <th className="text-right">Saldo</th>
                  <th className="text-left">Status Koneksi</th>
                  <th className="text-left">Saldo Terakhir</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((acc) => (
                  <tr key={acc.id} className="border-b">
                    <td className="font-medium">{acc.provider}</td>
                    <td className="font-medium">{acc.accountNumber ?? '-'}</td>
                    <td>{acc.accountName ?? '-'}</td>
                    <td className="text-right font-medium">
                      {formatMoney(acc.balance, acc.currency)}
                    </td>
                    <td>
                      <span
                        className={`status-badge ${
                          acc.connectionStatus === 'ACTIVE'
                            ? 'bg-green-100 text-green-800'
                            : acc.connectionStatus === 'PENDING'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {acc.connectionStatus}
                      </span>
                    </td>
                    <td className="text-sm text-gray-500">
                      {acc.balanceAsOf
                        ? new Date(acc.balanceAsOf).toLocaleDateString('id-ID')
                        : '-'}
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




