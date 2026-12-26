'use client';

import { useEffect, useState } from 'react';
import {
  Building2,
  Search,
  AlertTriangle,
  Plus,
  Trash2,
  Edit3,
  RefreshCw,
} from 'lucide-react';
import { agricultureApi } from '../agriculture/api';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type Supplier = {
  id: string;
  name: string;
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  taxId?: string | null;
  status: string;
  notes?: string | null;
  _count?: {
    inventoryItems: number;
    purchaseOrders: number;
  };
};

type SuppliersResponse = {
  suppliers?: Supplier[];
  pagination?: { page: number; limit: number; total: number; totalPages: number };
};

const SUPPLIER_STATUSES = ['ACTIVE', 'INACTIVE', 'BLACKLISTED'];

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orgId, setOrgId] = useState<string>('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState<{
    name: string;
    contactPerson: string;
    phone: string;
    email: string;
    address: string;
    taxId: string;
    status: 'ACTIVE' | 'INACTIVE' | 'BLACKLISTED';
    notes: string;
  }>({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    taxId: '',
    status: 'ACTIVE',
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
        const data = await agricultureApi.listSuppliers(orgId);
        if (active) {
          setSuppliers((data.suppliers ?? []) as Supplier[]);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat supplier.');
          setLoading(false);
        }
      }
    };

    loadData();

    return () => { active = false; };
  }, [orgId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !createForm.name) return;

    try {
      await agricultureApi.createSupplier({
        organizationId: orgId,
        name: createForm.name,
        contactPerson: createForm.contactPerson || undefined,
        phone: createForm.phone || undefined,
        email: createForm.email || undefined,
        address: createForm.address || undefined,
        taxId: createForm.taxId || undefined,
        status: createForm.status,
        notes: createForm.notes || undefined,
      });
      setShowCreateForm(false);
      setCreateForm({
        name: '', contactPerson: '', phone: '', email: '', address: '',
        taxId: '', status: 'ACTIVE', notes: '',
      });
      window.location.reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat supplier.');
    }
  };

  const handleDelete = async (supplierId: string) => {
    if (!confirm('Yakin ingin menghapus supplier ini?')) return;
    try {
      await agricultureApi.deleteSupplier(supplierId);
      window.location.reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus supplier.');
    }
  };

  if (loading) {
    return (
      <div className="suppliers-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat supplier…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="suppliers-empty">
        <AlertTriangle size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="suppliers-page">
      <section className="suppliers-hero">
        <h1>Manajemen Supplier</h1>
        <p>Kelola supplier, kontak, dan peringkat untuk pengadaan.</p>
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
            <Plus size={16} /> Tambah Supplier
          </button>
        </div>
      </section>

      {showCreateForm && (
        <div className="create-form">
          <h3>Tambah Supplier Baru</h3>
          <form onSubmit={handleCreate}>
            <div className="form-grid">
              <div className="form-group">
                <label>Nama Supplier:</label>
                <input
                  type="text"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Kontak Person:</label>
                <input
                  type="text"
                  value={createForm.contactPerson}
                  onChange={(e) => setCreateForm({ ...createForm, contactPerson: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Telepon:</label>
                <input
                  type="text"
                  value={createForm.phone}
                  onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Email:</label>
                <input
                  type="email"
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Alamat:</label>
                <input
                  type="text"
                  value={createForm.address}
                  onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Tax ID (NPWP):</label>
                <input
                  type="text"
                  value={createForm.taxId}
                  onChange={(e) => setCreateForm({ ...createForm, taxId: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Status:</label>
                <select
                  value={createForm.status}
                  onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as 'ACTIVE' | 'INACTIVE' | 'BLACKLISTED' })}
                >
                  {SUPPLIER_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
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
              <button type="submit" className="btn btn-primary">Simpan</button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowCreateForm(false)}>Batal</button>
            </div>
          </form>
        </div>
      )}

      {suppliers.length === 0 ? (
        <p className="empty-state">
          Belum ada supplier. Tambahkan supplier baru di atas.
        </p>
      ) : (
        <div className="supplier-list">
          {suppliers.map((s) => (
            <div key={s.id} className="supplier-item">
              <div className="supplier-info">
                <div className="supplier-name">{s.name}</div>
                {s.contactPerson && (
                  <div className="supplier-contact">Kontak: {s.contactPerson}</div>
                )}
                {s.phone && <div className="supplier-phone">Telepon: {s.phone}</div>}
                {s.email && <div className="supplier-email">Email: {s.email}</div>}
                {s.address && <div className="supplier-address">Alamat: {s.address}</div>}
                {s.taxId && <div className="supplier-tax">NPWP: {s.taxId}</div>}
              </div>
              <div className="supplier-meta">
                <div className={`supplier-status status-${s.status.toLowerCase()}`}>
                  {s.status}
                </div>
                {s._count && (
                  <div className="supplier-counts">
                    <span>Inventaris: {s._count.inventoryItems}</span>
                    <span>PO: {s._count.purchaseOrders}</span>
                  </div>
                )}
              </div>
              <div className="supplier-actions">
                <button
                  className="btn btn-danger btn-small"
                  onClick={() => handleDelete(s.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}




