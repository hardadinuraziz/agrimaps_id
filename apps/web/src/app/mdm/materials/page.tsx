'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Edit3,
  Leaf,
} from 'lucide-react';
import { mdmApi } from '../api';

const KIND = 'material';

export default function MaterialsPage() {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ materialCode: '', name: '', category: '', unitOfMeasureId: '', specification: '', minStockLevel: '', reorderPoint: '', status: 'ACTIVE', notes: '' });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ materialCode: '', name: '', category: '', unitOfMeasureId: '', specification: '', minStockLevel: '', reorderPoint: '', status: 'ACTIVE', notes: '' });

  useEffect(() => {
    let active = true;
    mdmApi.listRecords(KIND)
      .then((data) => { if (active) setRecords(data); setLoading(false); })
      .catch((err) => { if (active) { setError(err instanceof Error ? err.message : 'Gagal memuat bahan baku.'); setLoading(false); } });
    return () => { active = false; };
  }, [KIND]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await mdmApi.createRecord(KIND, form);
      setShowCreate(false);
      setForm({ materialCode: '', name: '', category: '', unitOfMeasureId: '', specification: '', minStockLevel: '', reorderPoint: '', status: 'ACTIVE', notes: '' });
      const data = await mdmApi.listRecords(KIND);
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat bahan baku.');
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
      alert(err instanceof Error ? err.message : 'Gagal memperbarui bahan baku.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Yakin ingin menghapus bahan baku ini?')) return;
    try {
      await mdmApi.deleteRecord(KIND, id);
      const data = await mdmApi.listRecords(KIND);
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus bahan baku.');
    }
  };

  const handleEditClick = (r: any) => {
    setEditForm({ materialCode: r.materialCode || '', name: r.name || '', category: r.category || '', unitOfMeasureId: r.unitOfMeasureId || '', specification: r.specification || '', minStockLevel: r.minStockLevel ?? '', reorderPoint: r.reorderPoint ?? '', status: r.status || 'ACTIVE', notes: r.notes || '' });
    setEditingId(r.id);
  };

  const handleCancelEdit = () => setEditingId(null);

  if (loading) {
    return (
      <div className="mdm-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat bahan baku…</p>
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
          <h1>Bahan Baku</h1>
          <p>Kelola data master bahan baku dan input pertanian.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> Tambah Bahan Baku
        </button>
      </section>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {records.length === 0 ? (
        <div className="mdm-empty-state">
          <Leaf size={48} className="mb-2 opacity-50" />
          <p>Belum ada bahan baku. Tambah bahan baku pertama Anda.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <th className="pb-2 text-sm font-semibold text-gray-600">Kode</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Nama</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Kategori</th>
                <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Stok Min</th>
                <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Reorder</th>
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
                            <label className="block text-xs font-medium mb-1">Kategori</label>
                            <input value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
                          </div>
                          <div className="form-group">
                            <label className="block text-xs font-medium mb-1">Status</label>
                            <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })} className="w-full pl-2 py-1.5 border rounded">
                              <option value="ACTIVE">Aktif</option>
                              <option value="INACTIVE">Tidak Aktif</option>
                            </select>
                          </div>
                          <div className="form-group">
                            <label className="block text-xs font-medium mb-1">Stok Min</label>
                            <input type="number" value={editForm.minStockLevel} onChange={(e) => setEditForm({ ...editForm, minStockLevel: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
                          </div>
                        </div>
                        <div className="form-group">
                          <label className="block text-xs font-medium mb-1">Reorder Point</label>
                          <input type="number" value={editForm.reorderPoint} onChange={(e) => setEditForm({ ...editForm, reorderPoint: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
                        </div>
                        <div className="form-group">
                          <label className="block text-xs font-medium mb-1">Spesifikasi</label>
                          <input value={editForm.specification} onChange={(e) => setEditForm({ ...editForm, specification: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
                        </div>
                        <div className="form-group">
                          <label className="block text-xs font-medium mb-1">Notes</label>
                          <input value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
                        </div>
                        <div className="flex gap-3 justify-end">
                          <button type="button" onClick={handleCancelEdit} className="px-3 py-1.5 border rounded hover:bg-gray-50">Batal</button>
                          <button type="submit" className="px-3 py-1.5 bg-green-600 text-white rounded hover:bg-green-700">Simpan</button>
                        </div>
                      </form>
                    </td>
                  ) : (
                    <>
                      <td className="py-3 text-sm">{r.materialCode ?? '-'}</td>
                      <td className="py-3 text-sm font-medium">{r.name}</td>
                      <td className="py-3 text-sm">{r.category ?? '-'}</td>
                      <td className="py-3 text-sm text-right">{r.minStockLevel ?? '-'}</td>
                      <td className="py-3 text-sm text-right">{r.reorderPoint ?? '-'}</td>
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
            <h3 className="text-xl font-bold mb-4">Tambah Bahan Baku</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="form-group">
                <label className="block text-sm font-medium">Nama Bahan Baku</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" required />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Kode Material</label>
                <input value={form.materialCode} onChange={(e) => setForm({ ...form, materialCode: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Kategori</label>
                <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full pl-3 py-2 border rounded-lg">
                  <option value="ACTIVE">Aktif</option>
                  <option value="INACTIVE">Tidak Aktif</option>
                </select>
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




