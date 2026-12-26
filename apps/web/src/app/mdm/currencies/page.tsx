'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Edit3,
  CreditCard,
} from 'lucide-react';
import { mdmApi } from '../api';

const KIND = 'currency';

export default function CurrenciesPage() {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', symbol: '', numericCode: '', minorUnits: 2, isActive: true, isBase: false });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ code: '', name: '', symbol: '', numericCode: '', minorUnits: 2, isActive: true, isBase: false });

  useEffect(() => {
    let active = true;
    mdmApi.listRecords(KIND)
      .then((data) => { if (active) setRecords(data); setLoading(false); })
      .catch((err) => { if (active) { setError(err instanceof Error ? err.message : 'Gagal memuat mata uang.'); setLoading(false); } });
    return () => { active = false; };
  }, [KIND]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await mdmApi.createRecord(KIND, form);
      setShowCreate(false);
      setForm({ code: '', name: '', symbol: '', numericCode: '', minorUnits: 2, isActive: true, isBase: false });
      const data = await mdmApi.listRecords(KIND);
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat mata uang.');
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
      alert(err instanceof Error ? err.message : 'Gagal memperbarui mata uang.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Yakin ingin menghapus mata uang ini?')) return;
    try {
      await mdmApi.deleteRecord(KIND, id);
      const data = await mdmApi.listRecords(KIND);
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus mata uang.');
    }
  };

  const handleEditClick = (r: any) => {
    setEditForm({ code: r.code || '', name: r.name || '', symbol: r.symbol || '', numericCode: r.numericCode || '', minorUnits: r.minorUnits ?? 2, isActive: r.isActive !== false, isBase: !!r.isBase });
    setEditingId(r.id);
  };

  const handleCancelEdit = () => setEditingId(null);

  if (loading) {
    return (
      <div className="mdm-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat mata uang…</p>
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
          <h1>Mata Uang</h1>
          <p>Kelola data master mata uang untuk transaksi keuangan.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> Tambah Mata Uang
        </button>
      </section>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {records.length === 0 ? (
        <div className="mdm-empty-state">
          <CreditCard size={48} className="mb-2 opacity-50" />
          <p>Belum ada mata uang. Tambah mata uang pertama Anda.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <th className="pb-2 text-sm font-semibold text-gray-600">Kode</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Nama</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Simbol</th>
                <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Unit Terkecil</th>
                <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Dasar</th>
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
                            <label className="block text-xs font-medium mb-1">Simbol</label>
                            <input value={editForm.symbol} onChange={(e) => setEditForm({ ...editForm, symbol: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
                          </div>
                          <div className="form-group">
                            <label className="block text-xs font-medium mb-1">Unit Terkecil</label>
                            <input type="number" value={editForm.minorUnits} onChange={(e) => setEditForm({ ...editForm, minorUnits: Number(e.target.value) || 0 })} className="w-full pl-2 py-1.5 border rounded" />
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
                      <td className="py-3 text-sm">{r.symbol ?? '-'}</td>
                      <td className="py-3 text-sm text-right">{r.minorUnits}</td>
                      <td className="py-3 text-sm text-right">{r.isBase ? 'Ya' : 'Tidak'}</td>
                      <td className="py-3 text-sm text-right">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${r.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                          {r.isActive ? 'Ya' : 'Tidak'}
                        </span>
                      </td>
                      <td className="py-3 text-sm text-right">
                        <button type="button" onClick={() => handleEditClick(r)} className="px-3 py-1.5 border rounded text-sm hover:bg-gray-50">
                          <Edit3 size={14} /> Ubah
                        </button>
                        {!r.isBase && (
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
            <h3 className="text-xl font-bold mb-4">Tambah Mata Uang</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="form-group">
                <label className="block text-sm font-medium">Kode (ISO 4217)</label>
                <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" required />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Nama</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" required />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Simbol</label>
                <input value={form.symbol} onChange={(e) => setForm({ ...form, symbol: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Unit Terkecil (desimal)</label>
                <input type="number" value={form.minorUnits} onChange={(e) => setForm({ ...form, minorUnits: Number(e.target.value) || 0 })} className="w-full pl-3 py-2 border rounded-lg" />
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




