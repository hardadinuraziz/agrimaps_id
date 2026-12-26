'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Edit3,
  User,
} from 'lucide-react';
import { mdmApi } from '../api';

const KIND = 'customer';

export default function CustomersPage() {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '', taxId: '', category: '', status: 'ACTIVE' });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', address: '', taxId: '', category: '', status: 'ACTIVE' });

  useEffect(() => {
    let active = true;
    mdmApi.listRecords(KIND)
      .then((data) => { if (active) setRecords(data); setLoading(false); })
      .catch((err) => { if (active) { setError(err instanceof Error ? err.message : 'Gagal memuat pelanggan.'); setLoading(false); } });
    return () => { active = false; };
  }, [KIND]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await mdmApi.createRecord(KIND, form);
      setShowCreate(false);
      setForm({ name: '', email: '', phone: '', address: '', taxId: '', category: '', status: 'ACTIVE' });
      const data = await mdmApi.listRecords(KIND);
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat pelanggan.');
    }
  };

  const handleUpdate = async (id: string, e: React.FormEvent) => {
    e.preventDefault();
    try {
      await mdmApi.updateRecord(KIND, id, editForm);
      setEditingId(null);
      const data = await mdmApi.listRecords(KIND);
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal memperbarui pelanggan.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Yakin ingin menghapus pelanggan ini?')) return;
    try {
      await mdmApi.deleteRecord(KIND, id);
      const data = await mdmApi.listRecords(KIND);
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus pelanggan.');
    }
  };

  const handleEditClick = (r: any) => {
    setEditForm({ name: r.name || '', email: r.email || '', phone: r.phone || '', address: r.address || '', taxId: r.taxId || '', category: r.category || '', status: r.status || 'ACTIVE' });
    setEditingId(r.id);
  };

  const handleCancelEdit = () => setEditingId(null);

  if (loading) {
    return (
      <div className="mdm-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat pelanggan…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mdm-empty">
        <ShieldAlert size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="mdm-page">
      <section className="mdm-hero">
        <div className="hero-content">
          <h1>Pelanggan</h1>
          <p>Kelola data master pelanggan organisasi.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> Tambah Pelanggan
        </button>
      </section>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {records.length === 0 ? (
        <div className="mdm-empty-state">
          <User size={48} className="mb-2 opacity-50" />
          <p>Belum ada pelanggan. Tambah pelanggan pertama Anda.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <th className="pb-2 text-sm font-semibold text-gray-600">Kode</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Nama</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Email</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Telepon</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Kategori</th>
                <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Status</th>
                <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-b hover:bg-gray-50">
                  {editingId === r.id ? (
                    <td colSpan={7} className="py-3">
                      <form onSubmit={(e) => handleUpdate(r.id, e)} className="space-y-2">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                          <div className="form-group">
                            <label className="block text-xs font-medium mb-1">Nama</label>
                            <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="w-full pl-2 py-1.5 border rounded" required />
                          </div>
                          <div className="form-group">
                            <label className="block text-xs font-medium mb-1">Email</label>
                            <input value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
                          </div>
                          <div className="form-group">
                            <label className="block text-xs font-medium mb-1">Telepon</label>
                            <input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
                          </div>
                          <div className="form-group">
                            <label className="block text-xs font-medium mb-1">Status</label>
                            <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })} className="w-full pl-2 py-1.5 border rounded">
                              <option value="ACTIVE">Aktif</option>
                              <option value="INACTIVE">Tidak Aktif</option>
                              <option value="BLACKLISTED">Dihitamkan</option>
                            </select>
                          </div>
                        </div>
                        <div className="form-group">
                          <label className="block text-xs font-medium mb-1">Alamat</label>
                          <input value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
                        </div>
                        <div className="form-group">
                          <label className="block text-xs font-medium mb-1">Tax ID</label>
                          <input value={editForm.taxId} onChange={(e) => setEditForm({ ...editForm, taxId: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
                        </div>
                        <div className="form-group">
                          <label className="block text-xs font-medium mb-1">Kategori</label>
                          <input value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
                        </div>
                        <div className="flex gap-3 justify-end">
                          <button type="button" onClick={handleCancelEdit} className="px-3 py-1.5 border rounded hover:bg-gray-50">Batal</button>
                          <button type="submit" className="px-3 py-1.5 bg-green-600 text-white rounded hover:bg-green-700">Simpan</button>
                        </div>
                      </form>
                    </td>
                  ) : (
                    <>
                      <td className="py-3 text-sm">{r.customerCode ?? '-'}</td>
                      <td className="py-3 text-sm font-medium">{r.name}</td>
                      <td className="py-3 text-sm">{r.email ?? '-'}</td>
                      <td className="py-3 text-sm">{r.phone ?? '-'}</td>
                      <td className="py-3 text-sm">{r.category ?? '-'}</td>
                      <td className="py-3 text-sm text-right">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${r.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3 text-sm text-right">
                        <button type="button" onClick={() => handleEditClick(r)} className="px-3 py-1.5 border rounded text-sm hover:bg-gray-50">
                          <Edit3 size={14} /> Ubah
                        </button>
                        <button type="button" onClick={() => handleDelete(r.id)} className="px-3 py-1.5 border border-red-200 text-red-600 rounded text-sm hover:bg-red-50">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Tambah Pelanggan</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="form-group">
                <label className="block text-sm font-medium">Nama Pelanggan</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" required />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Email</label>
                <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Telepon</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Alamat</label>
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Tax ID</label>
                <input value={form.taxId} onChange={(e) => setForm({ ...form, taxId: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Kategori</label>
                <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Batal</button>
                <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">Tambah</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}




