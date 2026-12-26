'use client';

import { useEffect, useState } from 'react';
import {
  FileText,
  Search,
  AlertTriangle,
  CheckCircle,
  Clock,
  Plus,
  Trash2,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { agricultureApi } from '../agriculture/api';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type PurchaseOrder = {
  id: string;
  supplierId: string;
  supplierName?: string;
  poNumber: string;
  status: string;
  orderDate: string;
  expectedDelivery?: string | null;
  receivedDate?: string | null;
  totalAmount?: number | null;
  notes?: string | null;
};

type PurchaseOrdersResponse = {
  purchaseOrders?: PurchaseOrder[];
  pagination?: { page: number; limit: number; total: number; totalPages: number };
};

type PoStats = {
  total: number;
  byStatus: Record<string, number>;
  totalReceivedValue: number;
};

const PO_STATUSES = ['DRAFT', 'SUBMITTED', 'APPROVED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED'];

export default function PurchaseOrdersPage() {
  const [pos, setPos] = useState<PurchaseOrder[]>([]);
  const [stats, setStats] = useState<PoStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orgId, setOrgId] = useState<string>('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showReceiveForm, setShowReceiveForm] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState({
    supplierId: '',
    poNumber: '',
    expectedDelivery: '',
    notes: '',
  });
  const [receiveItems, setReceiveItems] = useState<Array<{ itemId: string; quantityReceived: string }>>([]);
  const [receivePoId, setReceivePoId] = useState<string>('');
  const [receiving, setReceiving] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const storedOrg = localStorage.getItem('agri_org_id');
    if (storedOrg) setOrgId(storedOrg);

    if (!orgId) {
      setLoading(false);
      return;
    }

    const loadData = async () => {
      try {
        const [data, statData] = await Promise.all([
          agricultureApi.listPurchaseOrders(orgId),
          agricultureApi.getPurchaseOrderStats(orgId),
        ]);
        if (active) {
          setPos((data.purchaseOrders ?? []) as PurchaseOrder[]);
          setStats(statData as PoStats);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat purchase order.');
          setLoading(false);
        }
      }
    };

    loadData();

    return () => { active = false; };
  }, [orgId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !createForm.supplierId || !createForm.poNumber) return;

    try {
      await agricultureApi.createPurchaseOrder({
        organizationId: orgId,
        supplierId: createForm.supplierId,
        poNumber: createForm.poNumber,
        expectedDelivery: createForm.expectedDelivery || undefined,
        notes: createForm.notes || undefined,
      });
      setShowCreateForm(false);
      setCreateForm({ supplierId: '', poNumber: '', expectedDelivery: '', notes: '' });
      window.location.reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat purchase order.');
    }
  };

  const handleDelete = async (poId: string) => {
    if (!confirm('Yakin ingin menghapus PO ini?')) return;
    try {
      await agricultureApi.deletePurchaseOrder(poId);
      window.location.reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus PO.');
    }
  };

  const handleSubmit = async (poId: string) => {
    try {
      await agricultureApi.submitPurchaseOrder(poId);
      window.location.reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal submit PO.');
    }
  };

  const handleApprove = async (poId: string) => {
    try {
      await agricultureApi.approvePurchaseOrder(poId);
      window.location.reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal approve PO.');
    }
  };

  const handleCancel = async (poId: string) => {
    if (!confirm('Yakin ingin membatalkan PO ini?')) return;
    try {
      await agricultureApi.cancelPurchaseOrder(poId);
      window.location.reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membatalkan PO.');
    }
  };

  const handleReceive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receivePoId) return;
    setReceiving(receivePoId);

    try {
      const receivedItems = receiveItems.filter((i) => i.itemId && i.quantityReceived);
      await agricultureApi.receivePurchaseOrder(receivePoId, {
        receivedItems: receivedItems.map((i) => ({
          itemId: i.itemId,
          quantityReceived: Number(i.quantityReceived),
        })),
      });
      setShowReceiveForm(null);
      setReceiveItems([]);
      setReceivePoId('');
      setReceiving(null);
      window.location.reload();
    } catch (err) {
      setReceiving(null);
      alert(err instanceof Error ? err.message : 'Gagal menerima PO.');
    }
  };

  const addReceiveItem = () => {
    setReceiveItems([...receiveItems, { itemId: '', quantityReceived: '' }]);
  };

  const removeReceiveItem = (index: number) => {
    setReceiveItems(receiveItems.filter((_, i) => i !== index));
  };

  const statusColor = (status: string) => {
    switch (status) {
      case 'RECEIVED': return 'status-received';
      case 'PARTIALLY_RECEIVED': return 'status-partial';
      case 'APPROVED': return 'status-approved';
      case 'SUBMITTED': return 'status-submitted';
      case 'DRAFT': return 'status-draft';
      case 'CANCELLED': return 'status-cancelled';
      default: return 'status-unknown';
    }
  };

  if (loading) {
    return (
      <div className="purchase-orders-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat purchase order…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="purchase-orders-empty">
        <AlertTriangle size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="purchase-orders-page">
      <section className="purchase-orders-hero">
        <h1>Purchase Order</h1>
        <p>Kelola pesanan pembelian, status, dan penerimaan.</p>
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
        <div className="page-actions">
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateForm(!showCreateForm)}
          >
            <Plus size={16} /> Buat PO Baru
          </button>
        </div>
      </section>

      {stats && (
        <div className="po-stats">
          <div className="stat-card">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total PO</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.byStatus.RECEIVED || 0}</div>
            <div className="stat-label">Diterima</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">Rp {stats.totalReceivedValue.toLocaleString('id-ID')}</div>
            <div className="stat-label">Nilai Terima</div>
          </div>
        </div>
      )}

      {showCreateForm && (
        <div className="create-form">
          <h3>Buat Purchase Order Baru</h3>
          <form onSubmit={handleCreate}>
            <div className="form-grid">
              <div className="form-group">
                <label>Supplier ID:</label>
                <input
                  type="text"
                  value={createForm.supplierId}
                  onChange={(e) => setCreateForm({ ...createForm, supplierId: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Nomor PO:</label>
                <input
                  type="text"
                  value={createForm.poNumber}
                  onChange={(e) => setCreateForm({ ...createForm, poNumber: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Tanggal Pengiriman yang Diharapkan:</label>
                <input
                  type="date"
                  value={createForm.expectedDelivery}
                  onChange={(e) => setCreateForm({ ...createForm, expectedDelivery: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Catatan:</label>
                <textarea
                  value={createForm.notes}
                  onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                  rows={3}
                />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">Buat PO</button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowCreateForm(false)}>Batal</button>
            </div>
          </form>
        </div>
      )}

      {pos.length === 0 ? (
        <p className="empty-state">
          Belum ada purchase order. Buat PO baru di atas.
        </p>
      ) : (
        <div className="po-list">
          {pos.map((po) => (
            <div key={po.id} className="po-item">
              <div className="po-info">
                <div className="po-number">{po.poNumber}</div>
                <div className="po-supplier">Supplier: {po.supplierId}</div>
                <div className="po-date">
                  Tanggal: {new Date(po.orderDate).toLocaleDateString('id-ID')}
                </div>
                {po.expectedDelivery && (
                  <div className="po-delivery">
                    Target: {new Date(po.expectedDelivery).toLocaleDateString('id-ID')}
                  </div>
                )}
                {po.receivedDate && (
                  <div className="po-received">
                    Diterima: {new Date(po.receivedDate).toLocaleDateString('id-ID')}
                  </div>
                )}
                {po.totalAmount !== undefined && po.totalAmount !== null && (
                  <div className="po-amount">
                    Total: Rp {po.totalAmount.toLocaleString('id-ID')}
                  </div>
                )}
              </div>
              <div className={`po-status ${statusColor(po.status)}`}>
                {po.status === 'RECEIVED' && <CheckCircle size={16} />}
                {po.status === 'PARTIALLY_RECEIVED' && <Clock size={16} />}
                {po.status}
              </div>
              <div className="po-actions">
                {po.status === 'DRAFT' || po.status === 'SUBMITTED' && (
                  <button
                    className="btn btn-secondary btn-small"
                    onClick={() => setShowReceiveForm(po.id)}
                  >
                    <Loader2 size={16} /> Terima
                  </button>
                )}
                {po.status === 'SUBMITTED' && (
                  <button
                    className="btn btn-secondary btn-small"
                    onClick={() => handleApprove(po.id)}
                  >
                    Setujui
                  </button>
                )}
                {po.status === 'DRAFT' && (
                  <button
                    className="btn btn-secondary btn-small"
                    onClick={() => handleSubmit(po.id)}
                  >
                    Kirim
                  </button>
                )}
                {(po.status === 'DRAFT' || po.status === 'CANCELLED') && (
                  <button
                    className="btn btn-danger btn-small"
                    onClick={() => handleDelete(po.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
                {po.status !== 'RECEIVED' && po.status !== 'CANCELLED' && (
                  <button
                    className="btn btn-danger btn-small"
                    onClick={() => handleCancel(po.id)}
                  >
                    Batal
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showReceiveForm && (
        <div className="create-form">
          <h3>Terima Item PO</h3>
          <form onSubmit={handleReceive}>
            <div className="form-group">
              <label>PO ID:</label>
              <input
                type="text"
                value={receivePoId}
                onChange={(e) => setReceivePoId(e.target.value)}
                required
                readOnly
              />
            </div>
            <div className="form-group">
              <label>Item yang Diterima:</label>
              <div className="receive-items-list">
                {receiveItems.map((item, index) => (
                  <div key={index} className="receive-item-row">
                    <input
                      type="text"
                      value={item.itemId}
                      onChange={(e) => {
                        const items = [...receiveItems];
                        items[index].itemId = e.target.value;
                        setReceiveItems(items);
                      }}
                      placeholder="Item ID"
                    />
                    <input
                      type="number"
                      value={item.quantityReceived}
                      onChange={(e) => {
                        const items = [...receiveItems];
                        items[index].quantityReceived = e.target.value;
                        setReceiveItems(items);
                      }}
                      placeholder="Qty"
                    />
                    <button
                      type="button"
                      className="btn btn-danger btn-small"
                      onClick={() => removeReceiveItem(index)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn btn-secondary btn-small"
                  onClick={addReceiveItem}
                >
                  <Plus size={14} /> Tambah Item
                </button>
              </div>
            </div>
            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={receiving === receivePoId}
              >
                {receiving === receivePoId ? (
                  <>
                    <Loader2 size={16} /> Menerima…
                  </>
                ) : (
                  'Terima Item'
                )}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowReceiveForm(null)}>
                Batal
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}




