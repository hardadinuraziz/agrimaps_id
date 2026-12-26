'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  FileText,
  RefreshCw,
  Search,
  Clock,
  Trash2,
} from 'lucide-react';
import { paymentsApi } from '../api';

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Konsep',
  OPEN: 'Terbuka',
  PAID: 'Lunas',
  VOID: 'Batalkan',
  UNCOLLECTIBLE: 'Tak Tertagih',
};

const STATUS_COLORS: Record<string, string> = {
  DRAFT: 'bg-gray-100 text-gray-800',
  OPEN: 'bg-yellow-100 text-yellow-800',
  PAID: 'bg-green-100 text-green-800',
  VOID: 'bg-red-100 text-red-800',
  UNCOLLECTIBLE: 'bg-gray-100 text-gray-600',
};

type Invoice = {
  id: string;
  number: string;
  status: string;
  amount: number;
  currency: string;
  taxAmount: number;
  totalAmount: number;
  paidAt?: string | null;
  dueAt?: string | null;
  createdAt: string;
  subscriptionId?: string | null;
};

export default function PaymentsInvoicesPage() {
  const [orgId, setOrgId] = useState<string>('');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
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
        const data = await paymentsApi.listInvoices(orgId || undefined, skip, take);
        if (active) {
          const items = (data.data ?? []) as Invoice[];
          setInvoices(items.filter((inv) => {
            if (statusFilter && inv.status !== statusFilter) return false;
            if (search && !(inv.number ?? '').toLowerCase().includes(search.toLowerCase())) return false;
            return true;
          }));
          setTotal(data.total ?? 0);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat faktur.');
          setLoading(false);
        }
      }
    };

    load();
    return () => { active = false; };
  }, [orgId, skip, take, statusFilter, search]);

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
        <p>Memuat faktur…</p>
      </div>
    );
  }

  return (
    <main className="payments-page">
      <section className="payments-hero">
        <div className="hero-content">
          <h1>Faktur Pembayaran</h1>
          <p>Kelola dan lacak faktur pembayaran AgriMap AI.</p>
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
                placeholder="Cari nomor faktur…"
                className="w-full pl-10 pr-3 py-2 border rounded-lg"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border rounded-lg"
            >
              <option value="">Semua Status</option>
              <option value="DRAFT">Konsep</option>
              <option value="OPEN">Terbuka</option>
              <option value="PAID">Lunas</option>
              <option value="VOID">Dibatalkan</option>
              <option value="UNCOLLECTIBLE">Tak Tertagih</option>
            </select>
          </section>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
              <p className="text-red-800">{error}</p>
            </div>
          )}

          <section className="invoice-section">
            <div className="table-header flex justify-between items-center mb-4">
              <div>
                <FileText size={20} />
                <span className="ml-2 font-medium">Daftar Faktur</span>
              </div>
              <div className="text-sm text-gray-500">
                {total} total
              </div>
            </div>

            {invoices.length === 0 ? (
              <div className="empty-state">
                <FileText size={40} className="empty-icon" />
                <p>Tidak ada faktur yang ditemukan.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="invoice-table w-full">
                    <thead>
                      <tr>
                        <th className="text-left">Nomor Faktur</th>
                        <th className="text-left">Status</th>
                        <th className="text-right">Jumlah</th>
                        <th className="text-left">Jatuh Tempo</th>
                        <th className="text-left">Dibuat</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.map((inv) => (
                        <tr key={inv.id} className="border-b">
                          <td className="font-medium">{inv.number}</td>
                          <td>
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[inv.status] ?? 'bg-gray-100 text-gray-800'}`}
                            >
                              {STATUS_LABELS[inv.status] ?? inv.status}
                            </span>
                          </td>
                          <td className="text-right font-medium">
                            {formatMoney(inv.totalAmount, inv.currency)}
                          </td>
                          <td>
                            {inv.dueAt ? new Date(inv.dueAt).toLocaleDateString('id-ID') : '-'}
                          </td>
                          <td className="text-sm text-gray-500">
                            {new Date(inv.createdAt).toLocaleDateString('id-ID')}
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




