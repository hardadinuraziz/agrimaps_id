'use client';

import { useEffect, useState } from 'react';
import {
  Package,
  AlertTriangle,
  ArrowUpCircle,
  ArrowDownCircle,
  Search,
  Plus,
  Trash2,
  Edit3,
  RefreshCw,
} from 'lucide-react';
import { agricultureApi } from '../agriculture/api';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type InventoryItem = {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  minThreshold?: number | null;
  costPerUnit?: number | null;
  fieldId?: string | null;
  supplierId?: string | null;
};

type InventoryMovement = {
  id: string;
  inventoryItemId: string;
  type: string;
  quantity: number;
  unitCost?: number | null;
  purchaseOrderId?: string | null;
  createdAt: string;
};

type InventoryResponse = {
  items: InventoryItem[];
  lowStockCount: number;
  lowStockItems: Array<{
    id: string;
    name: string;
    quantity: number;
    unit: string;
    minThreshold?: number | null;
  }>;
  pagination?: { page: number; limit: number; total: number; totalPages: number };
};

type MovementsResponse = {
  movements: InventoryMovement[];
  pagination?: { page: number; limit: number; total: number; totalPages: number };
};

const CATEGORIES = ['SEEDS', 'FERTILIZER', 'PESTICIDE', 'FUEL', 'EQUIPMENT', 'OTHER'];
const MOVEMENT_TYPES = ['IN', 'OUT', 'ADJUSTMENT'];

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [lowStockItems, setLowStockItems] = useState<InventoryItem[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orgId, setOrgId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'items' | 'movements' | 'valuation'>('items');
  const [showCreateItem, setShowCreateItem] = useState(false);
  const [showCreateMovement, setShowCreateMovement] = useState(false);
  const [createItemForm, setCreateItemForm] = useState({
    name: '',
    category: 'FERTILIZER',
    quantity: '',
    unit: 'kg',
    minThreshold: '',
    costPerUnit: '',
    fieldId: '',
    supplierId: '',
  });
  const [createMovementForm, setCreateMovementForm] = useState<{
    inventoryItemId: string;
    type: 'IN' | 'OUT' | 'ADJUSTMENT';
    quantity: string;
    unitCost: string;
    referenceId: string;
    notes: string;
  }>({
    inventoryItemId: '',
    type: 'IN',
    quantity: '',
    unitCost: '',
    referenceId: '',
    notes: '',
  });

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
        const [inv, mov] = await Promise.all([
          agricultureApi.listInventoryItems(orgId),
          agricultureApi.listInventoryMovements(orgId),
        ]);
        if (active) {
          setItems((inv.items ?? []) as InventoryItem[]);
          setLowStockItems((inv.lowStockItems ?? []) as InventoryItem[]);
          setMovements((mov.movements ?? []) as InventoryMovement[]);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat inventaris.');
          setLoading(false);
        }
      }
    };

    loadData();

    return () => { active = false; };
  }, [orgId, activeTab]);

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !createItemForm.name) return;

    try {
      await agricultureApi.createInventoryItem({
        organizationId: orgId,
        name: createItemForm.name,
        category: createItemForm.category,
        quantity: Number(createItemForm.quantity) || 0,
        unit: createItemForm.unit,
        minThreshold: createItemForm.minThreshold ? Number(createItemForm.minThreshold) : undefined,
        costPerUnit: createItemForm.costPerUnit ? Number(createItemForm.costPerUnit) : undefined,
        fieldId: createItemForm.fieldId || undefined,
        supplierId: createItemForm.supplierId || undefined,
      });
      setShowCreateItem(false);
      setCreateItemForm({
        name: '', category: 'FERTILIZER', quantity: '', unit: 'kg',
        minThreshold: '', costPerUnit: '', fieldId: '', supplierId: '',
      });
      // Refresh data
      window.location.reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat item inventaris.');
    }
  };

  const handleCreateMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !createMovementForm.inventoryItemId || !createMovementForm.quantity) return;

    try {
      await agricultureApi.createInventoryMovement({
        organizationId: orgId,
        inventoryItemId: createMovementForm.inventoryItemId,
        type: createMovementForm.type,
        quantity: Number(createMovementForm.quantity),
        unitCost: createMovementForm.unitCost ? Number(createMovementForm.unitCost) : undefined,
        referenceId: createMovementForm.referenceId || undefined,
        notes: createMovementForm.notes || undefined,
      });
      setShowCreateMovement(false);
      setCreateMovementForm({
        inventoryItemId: '', type: 'IN', quantity: '', unitCost: '', referenceId: '', notes: '',
      });
      window.location.reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat pergerakan inventaris.');
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm('Yakin ingin menghapus item ini?')) return;
    try {
      await agricultureApi.deleteInventoryItem(itemId);
      window.location.reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus item.');
    }
  };

  if (loading) {
    return (
      <div className="inventory-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat inventaris…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="inventory-empty">
        <AlertTriangle size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="inventory-page">
      <section className="inventory-hero">
        <h1>Manajemen Inventaris</h1>
        <p>Kelola stok, pergerakan, dan peringatan stok rendah.</p>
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

      <div className="inventory-tabs">
        <button
          className={`tab-btn ${activeTab === 'items' ? 'active' : ''}`}
          onClick={() => setActiveTab('items')}
        >
          <Package size={18} /> Stok ({items.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'movements' ? 'active' : ''}`}
          onClick={() => setActiveTab('movements')}
        >
          <ArrowUpCircle size={18} /> Pergerakan ({movements.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'valuation' ? 'active' : ''}`}
          onClick={() => setActiveTab('valuation')}
        >
          <Package size={18} /> Nilai Inventaris
        </button>
      </div>

      {activeTab === 'items' && (
        <>
          {lowStockItems.length > 0 && (
            <div className="low-stock-alert">
              <AlertTriangle size={20} />
              <strong>Peringatan Stok Rendah ({lowStockItems.length}):</strong>
              {lowStockItems.map((item) => (
                <div key={item.id} className="low-stock-item">
                  {item.name}: {item.quantity} {item.unit} (min: {item.minThreshold})
                </div>
              ))}
            </div>
          )}

          <div className="inventory-actions">
            <button
              className="btn btn-primary"
              onClick={() => setShowCreateItem(!showCreateItem)}
            >
              <Plus size={16} /> Tambah Item
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => setShowCreateMovement(!showCreateMovement)}
            >
              <ArrowUpCircle size={16} /> Pergerakan Stok
            </button>
          </div>

          {showCreateItem && (
            <div className="create-form">
              <h3>Tambah Item Inventaris</h3>
              <form onSubmit={handleCreateItem}>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Nama Item:</label>
                    <input
                      type="text"
                      value={createItemForm.name}
                      onChange={(e) => setCreateItemForm({ ...createItemForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Kategori:</label>
                    <select
                      value={createItemForm.category}
                      onChange={(e) => setCreateItemForm({ ...createItemForm, category: e.target.value })}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Kuantitas:</label>
                    <input
                      type="number"
                      value={createItemForm.quantity}
                      onChange={(e) => setCreateItemForm({ ...createItemForm, quantity: e.target.value })}
                      placeholder="0"
                    />
                  </div>
                  <div className="form-group">
                    <label>Unit:</label>
                    <input
                      type="text"
                      value={createItemForm.unit}
                      onChange={(e) => setCreateItemForm({ ...createItemForm, unit: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Min Threshold (opsional):</label>
                    <input
                      type="number"
                      value={createItemForm.minThreshold}
                      onChange={(e) => setCreateItemForm({ ...createItemForm, minThreshold: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Biaya per Unit (opsional):</label>
                    <input
                      type="number"
                      value={createItemForm.costPerUnit}
                      onChange={(e) => setCreateItemForm({ ...createItemForm, costPerUnit: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Field ID (opsional):</label>
                    <input
                      type="text"
                      value={createItemForm.fieldId}
                      onChange={(e) => setCreateItemForm({ ...createItemForm, fieldId: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Supplier ID (opsional):</label>
                    <input
                      type="text"
                      value={createItemForm.supplierId}
                      onChange={(e) => setCreateItemForm({ ...createItemForm, supplierId: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-actions">
                  <button type="submit" className="btn btn-primary">Simpan</button>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreateItem(false)}>Batal</button>
                </div>
              </form>
            </div>
          )}

          {showCreateMovement && (
            <div className="create-form">
              <h3>Buat Pergerakan Stok</h3>
              <form onSubmit={handleCreateMovement}>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Item ID:</label>
                    <input
                      type="text"
                      value={createMovementForm.inventoryItemId}
                      onChange={(e) => setCreateMovementForm({ ...createMovementForm, inventoryItemId: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Tipe:</label>
                    <select
                      value={createMovementForm.type}
                      onChange={(e) => setCreateMovementForm({ ...createMovementForm, type: e.target.value as 'IN' | 'OUT' | 'ADJUSTMENT' })}
                    >
                      {MOVEMENT_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Kuantitas:</label>
                    <input
                      type="number"
                      value={createMovementForm.quantity}
                      onChange={(e) => setCreateMovementForm({ ...createMovementForm, quantity: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Biaya per Unit (opsional):</label>
                    <input
                      type="number"
                      value={createMovementForm.unitCost}
                      onChange={(e) => setCreateMovementForm({ ...createMovementForm, unitCost: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Referensi (opsional):</label>
                    <input
                      type="text"
                      value={createMovementForm.referenceId}
                      onChange={(e) => setCreateMovementForm({ ...createMovementForm, referenceId: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Catatan (opsional):</label>
                    <textarea
                      value={createMovementForm.notes}
                      onChange={(e) => setCreateMovementForm({ ...createMovementForm, notes: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-actions">
                  <button type="submit" className="btn btn-primary">Simpan</button>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreateMovement(false)}>Batal</button>
                </div>
              </form>
            </div>
          )}

          {items.length === 0 ? (
            <p className="empty-state">Belum ada item inventaris.</p>
          ) : (
            <div className="inventory-list">
              {items.map((item) => {
                const isLow =
                  item.minThreshold !== undefined &&
                  item.minThreshold !== null &&
                  item.quantity <= item.minThreshold;
                return (
                  <div
                    key={item.id}
                    className={`inventory-item ${isLow ? 'low-stock' : ''}`}
                  >
                    <div className="inventory-info">
                      <div className="inventory-name">{item.name}</div>
                      <div className="inventory-meta">
                        <span>Kategori: {item.category}</span>
                        <span>Stok: {item.quantity} {item.unit}</span>
                        {item.costPerUnit !== undefined && item.costPerUnit !== null && (
                          <span>Harga: Rp {item.costPerUnit.toLocaleString('id-ID')}</span>
                        )}
                        {item.minThreshold !== undefined && item.minThreshold !== null && (
                          <span>Min: {item.minThreshold} {item.unit}</span>
                        )}
                      </div>
                    </div>
                    <div className="inventory-actions-row">
                      {isLow && (
                        <div className="stock-status warning">
                          <AlertTriangle size={14} /> Stok Rendah
                        </div>
                      )}
                      {!isLow && (
                        <div className="stock-status ok">
                          <ArrowUpCircle size={14} /> Aman
                        </div>
                      )}
                      <button
                        className="btn btn-danger btn-small"
                        onClick={() => handleDeleteItem(item.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {activeTab === 'movements' && (
        <>
          {movements.length === 0 ? (
            <p className="empty-state">Belum ada pergerakan inventaris.</p>
          ) : (
            <div className="movement-list">
              {movements.map((m) => (
                <div key={m.id} className="movement-item">
                  <div className="movement-info">
                    <div className="movement-type">
                      {m.type === 'IN' ? (
                        <span className="type-in"><ArrowUpCircle size={16} /> Masuk</span>
                      ) : m.type === 'OUT' ? (
                        <span className="type-out"><ArrowDownCircle size={16} /> Keluar</span>
                      ) : (
                        <span className="type-adjustment">Penyesuaian</span>
                      )}
                    </div>
                    <div className="movement-date">
                      {new Date(m.createdAt).toLocaleDateString('id-ID')}
                    </div>
                    {m.unitCost !== undefined && m.unitCost !== null && (
                      <div className="movement-cost">Rp {m.unitCost.toLocaleString('id-ID')}</div>
                    )}
                    {m.purchaseOrderId && (
                      <div className="movement-po">PO: {m.purchaseOrderId}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === 'valuation' && (
        <section className="valuation-section">
          <h3>Nilai Inventaris</h3>
          <button
            className="btn btn-secondary"
            onClick={async () => {
              try {
                const val = await agricultureApi.getInventoryValuation(orgId);
                alert(`Total Nilai: ${val.totalValue}\nJumlah Item: ${val.itemCount}`);
              } catch (err) {
                alert(err instanceof Error ? err.message : 'Gagal memuat valuasi.');
              }
            }}
          >
            <RefreshCw size={16} /> Muat Valuasi
          </button>
        </section>
      )}
    </main>
  );
}




