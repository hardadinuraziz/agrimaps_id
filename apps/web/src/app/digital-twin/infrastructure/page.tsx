'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  RefreshCw,
  ShieldAlert,
  Cpu,
} from 'lucide-react';
import { digitalTwinApi, type Infrastructure } from '../api';

export default function InfrastructurePage() {
  const [records, setRecords] = useState<Infrastructure[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ fieldId: '', farmId: '', elementType: 'INFRASTRUCTURE', name: '', description: '' });

  useEffect(() => {
    let active = true;
    digitalTwinApi.listInfrastructure()
      .then((data) => { if (active) setRecords(data); setLoading(false); })
      .catch((err) => { if (active) { setError(err instanceof Error ? err.message : 'Gagal memuat infrastruktur.'); setLoading(false); } });
    return () => { active = false; };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await digitalTwinApi.createInfrastructure({
        fieldId: form.fieldId || undefined,
        farmId: form.farmId || undefined,
        elementType: form.elementType,
        name: form.name,
        description: form.description,
      });
      setShowCreate(false);
      setForm({ fieldId: '', farmId: '', elementType: 'INFRASTRUCTURE', name: '', description: '' });
      const data = await digitalTwinApi.listInfrastructure();
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat infrastruktur.');
    }
  };

  if (loading) {
    return (
      <div className="dt-empty"><RefreshCw size={24} className="spin" /><p>Memuat infrastruktur…</p></div>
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
          <h1>Infrastruktur</h1>
          <p>Peta elemen infrastruktur lahan (jalan, gedung, irigasi, dll).</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> Tambah Elemen
        </button>
      </section>

      {error && <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4"><p className="text-red-800">{error}</p></div>}

      {records.length === 0 ? (
        <div className="dt-empty-state"><Cpu size={48} className="mb-2 opacity-50" /><p>Belum ada elemen infrastruktur.</p></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <th className="pb-2 text-sm font-semibold text-gray-600">Tipe</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Nama</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Deskripsi</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Field</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Farm</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-b">
                  <td className="py-3 text-sm">{r.elementType}</td>
                  <td className="py-3 text-sm">{r.name}</td>
                  <td className="py-3 text-sm">{r.description ?? '-'}</td>
                  <td className="py-3 text-sm">{r.field?.name ?? '-'}</td>
                  <td className="py-3 text-sm">{r.farm?.name ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Tambah Elemen Infrastruktur</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="form-group">
                <label className="block text-sm font-medium">Nama Elemen</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" required />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Tipe Elemen</label>
                <select value={form.elementType} onChange={(e) => setForm({ ...form, elementType: e.target.value })} className="w-full pl-3 py-2 border rounded-lg">
                  <option value="INFRASTRUCTURE">Infrastruktur Umum</option>
                  <option value="TERRAIN_ELEVATION">Elevasi</option>
                  <option value="IRRIGATION_ZONE">Pengairan</option>
                  <option value="DRAINAGE_ZONE">Drainase</option>
                </select>
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Deskripsi</label>
                <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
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




