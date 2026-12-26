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
import { digitalTwinApi, type SoilZone } from '../api';

export default function SoilZonesPage() {
  const [records, setRecords] = useState<SoilZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ fieldId: '', zoneCode: '', soilType: '', phLevel: '', organicMatter: '', areaHectares: '' });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ zoneCode: '', soilType: '', phLevel: '', organicMatter: '', areaHectares: '' });

  useEffect(() => {
    let active = true;
    digitalTwinApi.listSoilZones()
      .then((data) => { if (active) setRecords(data); setLoading(false); })
      .catch((err) => { if (active) { setError(err instanceof Error ? err.message : 'Gagal memuat zona tanah.'); setLoading(false); } });
    return () => { active = false; };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await digitalTwinApi.createSoilZone({
        fieldId: form.fieldId,
        zoneCode: form.zoneCode,
        soilType: form.soilType,
        phLevel: form.phLevel ? Number(form.phLevel) : undefined,
        organicMatter: form.organicMatter ? Number(form.organicMatter) : undefined,
        areaHectares: form.areaHectares ? Number(form.areaHectares) : undefined,
      });
      setShowCreate(false);
      setForm({ fieldId: '', zoneCode: '', soilType: '', phLevel: '', organicMatter: '', areaHectares: '' });
      const data = await digitalTwinApi.listSoilZones();
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat zona tanah.');
    }
  };

  const handleUpdate = async (id: string, e: React.FormEvent) => {
    e.preventDefault();
    try {
      await digitalTwinApi.updateSoilZone(id, editForm);
      setEditingId(null);
      const data = await digitalTwinApi.listSoilZones();
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal memperbarui zona tanah.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Yakin ingin menghapus zona tanah?')) return;
    try {
      await digitalTwinApi.deleteSoilZone(id);
      const data = await digitalTwinApi.listSoilZones();
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus zona tanah.');
    }
  };

  const handleEditClick = (r: SoilZone) => {
    setEditForm({ zoneCode: r.zoneCode ?? '', soilType: r.soilType ?? '', phLevel: r.phLevel?.toString() ?? '', organicMatter: r.organicMatter?.toString() ?? '', areaHectares: r.areaHectares?.toString() ?? '' });
    setEditingId(r.id);
  };

  const handleCancelEdit = () => setEditingId(null);

  if (loading) {
    return (
      <div className="dt-empty"><RefreshCw size={24} className="spin" /><p>Memuat zona tanah…</p></div>
    );
  }
  if (error) {
    return (
      <div className="dt-empty"><ShieldAlert size={24} /><p>{error}</p></div>
    );
  }

  return (
    <main className="dt-page">
      <section className="dt-hero">
        <div className="hero-content">
          <h1>Zona Tanah</h1>
          <p>Zonasi jenis tanah dan karakteristik kimia tanah per lahan.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> Tambah Zona
        </button>
      </section>

      {error && <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4"><p className="text-red-800">{error}</p></div>}

      {records.length === 0 ? (
        <div className="dt-empty-state"><Leaf size={48} className="mb-2 opacity-50" /><p>Belum ada zona tanah.</p></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <th className="pb-2 text-sm font-semibold text-gray-600">Kode</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Jenis Tanah</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">pH</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Organic Matter</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Luas (ha)</th>
                <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-b hover:bg-gray-50">
                  {editingId === r.id ? (
                    <td colSpan={6} className="py-3">
                      <form onSubmit={(e) => handleUpdate(r.id, e)} className="space-y-2">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                          <div className="form-group">
                            <label className="block text-xs font-medium mb-1">Kode</label>
                            <input value={editForm.zoneCode} onChange={(e) => setEditForm({ ...editForm, zoneCode: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
                          </div>
                          <div className="form-group">
                            <label className="block text-xs font-medium mb-1">Jenis Tanah</label>
                            <input value={editForm.soilType} onChange={(e) => setEditForm({ ...editForm, soilType: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
                          </div>
                          <div className="form-group">
                            <label className="block text-xs font-medium mb-1">pH</label>
                            <input value={editForm.phLevel} onChange={(e) => setEditForm({ ...editForm, phLevel: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
                          </div>
                          <div className="form-group">
                            <label className="block text-xs font-medium mb-1">Organic Matter</label>
                            <input value={editForm.organicMatter} onChange={(e) => setEditForm({ ...editForm, organicMatter: e.target.value })} className="w-full pl-2 py-1.5 border rounded" />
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
                      <td className="py-3 text-sm">{r.zoneCode ?? '-'}</td>
                      <td className="py-3 text-sm">{r.soilType ?? '-'}</td>
                      <td className="py-3 text-sm">{r.phLevel ?? '-'}</td>
                      <td className="py-3 text-sm">{r.organicMatter ?? '-'}</td>
                      <td className="py-3 text-sm">{r.areaHectares ?? '-'}</td>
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
            <h3 className="text-xl font-bold mb-4">Tambah Zona Tanah</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="form-group">
                <label className="block text-sm font-medium">Field ID</label>
                <input value={form.fieldId} onChange={(e) => setForm({ ...form, fieldId: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" required />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Kode Zona</label>
                <input value={form.zoneCode} onChange={(e) => setForm({ ...form, zoneCode: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Jenis Tanah</label>
                <input value={form.soilType} onChange={(e) => setForm({ ...form, soilType: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">pH</label>
                <input value={form.phLevel} onChange={(e) => setForm({ ...form, phLevel: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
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




