'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CreditCard,
  RefreshCw,
  Search,
  Clock,
  TrendingUp,
} from 'lucide-react';
import { paymentsApi } from '../api';

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Menunggu',
  PAID: 'Lunas',
  FAILED: 'Gagal',
  REFUNDED: 'Dikembalikan',
  CANCELLED: 'Dibatalkan',
};

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  PAID: 'bg-green-100 text-green-800',
  FAILED: 'bg-red-100 text-red-800',
  REFUNDED: 'bg-gray-100 text-gray-600',
  CANCELLED: 'bg-gray-100 text-gray-600',
};

type Transaction = {
  id: string;
  provider: string;
  providerPaymentId?: string | null;
  amount: number;
  currency: string;
  status: string;
  paymentMethod?: string | null;
  paidAt?: string | null;
  refundAmount?: number | null;
  createdAt: string;
  subscriptionId?: string | null;
};

export default function PaymentsTransactionsPage() {
  const [orgId, setOrgId] = useState<string>('');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);
  const [skip, setSkip] = useState(0);
  const [take, setTake] = useState(20);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('agri_org_id');
    if (stored) setOrgId(stored);
  }, []);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        const data = await paymentsApi.listTransactions(orgId || undefined, skip, take);
        if (active) {
          const items = (data.data ?? []) as Transaction[];
          setItems(items, statusFilter, search);
          setTotal(data.total ?? 0);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat transaksi.');
          setLoading(false);
        }
      }
    };

    load();
    return () => { active = false; };
  }, [orgId, skip, take, statusFilter, search]);

  const setItems = (items: Transaction[], statusFilter: string, search: string) => {
    setTransactions(items.filter((tx) => {
      if (statusFilter && tx.status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          (tx.providerPaymentId ?? '').toLowerCase().includes(q) ||
          (tx.provider ?? '').toLowerCase().includes(q) ||
          (tx.paymentMethod ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    }));
  };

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
        <p>Memuat transaksi…</p>
      </div>
    );
  }

  return (
    <main className="payments-page">
      <section className="payments-hero">
        <div className="hero-content">
          <h1>Transaksi Pembayaran</h1>
          <p>Pantau semua transaksi pembayaran AgriMap AI.</p>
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

      {orgId && (
        <>
          <section className="filters mb-6 flex gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={18} className="absolute left-3 top-2.5 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari transaksi atau penyedia…"
                className="w-full pl-10 pr-3 py-2 border rounded-lg"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border rounded-lg"
            >
              <option value="">Semua Status</option>
              <option value="PENDING">Menunggu</option>
              <option value="PAID">Lunas</option>
              <option value="FAILED">Gagal</option>
              <option value="REFUNDED">Dikembalikan</option>
              <option value="CANCELLED">Dibatalkan</option>
            </select>
          </section>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
              <p className="text-red-800">{error}</p>
            </div>
          )}

          <section className="transaction-section">
            <div className="table-header flex justify-between items-center mb-4">
              <div>
                <CreditCard size={20} />
                <span className="ml-2 font-medium">Daftar Transaksi</span>
              </div>
              <div className="text-sm text-gray-500">
                {total} total
              </div>
            </div>

            {transactions.length === 0 ? (
              <div className="empty-state">
                <Clock size={40} className="empty-icon" />
                <p>Tidak ada transaksi yang ditemukan.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="invoice-table w-full">
                    <thead>
                      <tr>
                        <th className="text-left">ID Transaksi</th>
                        <th className="text-left">Penyedia</th>
                        <th className="text-left">Metode</th>
                        <th className="text-right">Jumlah</th>
                        <th className="text-left">Status</th>
                        <th className="text-left">Tanggal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((tx) => (
                        <tr key={tx.id} className="border-b">
                          <td className="font-medium text-sm">
                            {tx.providerPaymentId ?? tx.id}
                          </td>
                          <td>{tx.provider}</td>
                          <td className="text-sm text-gray-600">
                            {tx.paymentMethod ?? '-'}
                          </td>
                          <td className="text-right font-medium">
                            {formatMoney(tx.amount, tx.currency)}
                          </td>
                          <td>
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[tx.status] ?? 'bg-gray-100 text-gray-800'}`}
                            >
                              {STATUS_LABELS[tx.status] ?? tx.status}
                            </span>
                          </td>
                          <td className="text-sm text-gray-500">
                            {new Date(tx.createdAt).toLocaleDateString('id-ID')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="pagination mt-4 flex items-center gap-4">
                  <button
                    disabled={skip === 0}
                    onClick={() => setSkip(Math.max(0, skip - take))}
                    className="px-4 py-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Sebelumnya
                  </button>
                  <span className="text-sm text-gray-500">
                    Menampilkan {skip + 1} – {Math.min(skip + take, total)} dari {total}
                  </span>
                  <button
                    disabled={skip + take >= total}
                    onClick={() => setSkip(skip + take)}
                    className="px-4 py-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Berikutnya
                  </button>
                </div>
              </>
            )}
            </section>
          </>
        )}
      </main>
    );
}




