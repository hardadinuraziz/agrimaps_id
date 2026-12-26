'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Edit3,
  Compass,
} from 'lucide-react';
import { mdmApi } from '../api';

const KIND = 'unit-of-measure';

export default function UnitOfMeasurePage() {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', type: '', symbol: '', isSystem: false, isActive: true });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ code: '', name: '', type: '', symbol: '', isSystem: false, isActive: true });

  useEffect(() => {
    let active = true;
    mdmApi.listRecords(KIND)
      .then((data) => { if (active) setRecords(data); setLoading(false); })
      .catch((err) => { if (active) { setError(err instanceof Error ? err.message : 'Gagal memuat satuan ukuran.'); setLoading(false); } });
    return () => { active = false; };
  }, [KIND]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await mdmApi.createRecord(KIND, form);
      setShowCreate(false);
      setForm({ code: '', name: '', type: '', symbol: '', isSystem: false, isActive: true });
      const data = await mdmApi.listRecords(KIND);
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat satuan ukuran.');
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
      alert(err instanceof Error ? err.message : 'Gagal memperbarui satuan ukuran.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Yakin ingin menghapus satuan ukuran ini?')) return;
    try {
      await mdmApi.deleteRecord(KIND, id);
      const data = await mdmApi.listRecords(KIND);
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus satuan ukuran.');
    }
  };

  const handleEditClick = (r: any) => {
    setEditForm({ code: r.code || '', name: r.name || '', type: r.type || '', symbol: r.symbol || '', isSystem: !!r.isSystem, isActive: r.isActive !== false });
    setEditingId(r.id);
  };

  const handleCancelEdit = () => setEditingId(null);

  if (loading) {
    return (
      <div className="mdm-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat satuan ukuran…</p>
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
          <h1>Satuan Ukuran</h1>
          <p>Kelola satuan pengukuran standar untuk inventaris dan transaksi.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> Tambah Satuan
        </button>
      </section>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {records.length === 0 ? (
        <div className="mdm-empty-state">
          <Compass size={48} className="mb-2 opacity-50" />
          <p>Belum ada satuan ukuran. Tambah satuan pertama Anda.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <th className="pb-2 text-sm font-semibold text-gray-600">Kode</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Nama</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Tipe</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Simbol</th>
                <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Sistem</th>
                <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Aktif</th>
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
                            <label className="block text-xs font-medium mb-1">Kode</label>
                            <input value={editForm.code} onChange={(e) => setEditForm({ ...editForm, code: e.target.value })} className="w-full pl-2 py-1.5 border rounded" required />
                          </div>
                          <div className="form-group">
                            <label className="block text-xs font-medium mb-1">Nama</label>
                            <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="w-full pl-2 py-1.5 border rounded" required />
                          </div>
                          <div className="form-group">
                            <label className="block text-xs font-medium mb-1">Tipe</label>
                            <input value={editForm.type} onChange={(e) => setEditForm({ ...editForm, type: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
                          </div>
                          <div className="form-group">
                            <label className="block text-xs font-medium mb-1">Simbol</label>
                            <input value={editForm.symbol} onChange={(e) => setEditForm({ ...editForm, symbol: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
                          </div>
                        </div>
                        <div className="flex gap-3 justify-end">
                          <button type="button" onClick={handleCancelEdit} className="px-3 py-1.5 border rounded hover:bg-gray-50">Batal</button>
                          <button type="submit" className="px-3 py-1.5 bg-green-600 text-white rounded hover:bg-green-700">Simpan</button>
                        </div>
                      </form>
                    </td>
                  ) : (
                    <>
                      <td className="py-3 text-sm">{r.code}</td>
                      <td className="py-3 text-sm font-medium">{r.name}</td>
                      <td className="py-3 text-sm">{r.type}</td>
                      <td className="py-3 text-sm">{r.symbol ?? '-'}</td>
                      <td className="py-3 text-sm text-right">{r.isSystem ? 'Ya' : 'Tidak'}</td>
                      <td className="py-3 text-sm text-right">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${r.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                          {r.isActive ? 'Ya' : 'Tidak'}
                        </span>
                      </td>
                      <td className="py-3 text-sm text-right">
                        {!r.isSystem && (
                          <button type="button" onClick={() => handleEditClick(r)} className="px-3 py-1.5 border rounded text-sm hover:bg-gray-50">
                            <Edit3 size={14} /> Ubah
                          </button>
                        )}
                        {!r.isSystem && (
                          <button type="button" onClick={() => handleDelete(r.id)} className="px-3 py-1.5 border border-red-200 text-red-600 rounded text-sm hover:bg-red-50">
                            <Trash2 size={14} />
                          </button>
                        )}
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
            <h3 className="text-xl font-bold mb-4">Tambah Satuan Ukuran</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="form-group">
                <label className="block text-sm font-medium">Kode</label>
                <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" required />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Nama</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" required />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Tipe</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full pl-3 py-2 border rounded-lg">
                  <option value="WEIGHT">Berat</option>
                  <option value="VOLUME">Volume</option>
                  <option value="AREA">Luas</option>
                  <option value="COUNT">Hitung</option>
                  <option value="LENGTH">Panjang</option>
                </select>
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Simbol</label>
                <input value={form.symbol} onChange={(e) => setForm({ ...form, symbol: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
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




