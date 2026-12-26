'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Compass,
} from 'lucide-react';
import { digitalTwinApi, type TerrainElevation } from '../api';

export default function TerrainPage() {
  const [records, setRecords] = useState<TerrainElevation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ fieldId: '', longitude: '', latitude: '', elevationM: '', source: 'SRTM', capturedAt: '' });

  useEffect(() => {
    let active = true;
    digitalTwinApi.listTerrainElevation()
      .then((data) => { if (active) setRecords(data); setLoading(false); })
      .catch((err) => { if (active) { setError(err instanceof Error ? err.message : 'Gagal memuat elevasi.'); setLoading(false); } });
    return () => { active = false; };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await digitalTwinApi.createTerrainElevation({
        fieldId: form.fieldId || undefined,
        longitude: Number(form.longitude),
        latitude: Number(form.latitude),
        elevationM: Number(form.elevationM),
        source: form.source,
        capturedAt: form.capturedAt || undefined,
      });
      setShowCreate(false);
      setForm({ fieldId: '', longitude: '', latitude: '', elevationM: '', source: 'SRTM', capturedAt: '' });
      const data = await digitalTwinApi.listTerrainElevation();
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat elevasi.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Yakin ingin menghapus titik elevasi?')) return;
    try {
      // No delete endpoint exposed; skip
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus.');
    }
  };

  if (loading) {
    return (
      <div className="dt-empty"><RefreshCw size={24} className="spin" /><p>Memuat elevasi…</p></div>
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
          <h1>Elevasi Lahan</h1>
          <p>Data elevasi titik lahan untuk model ketinggian digital.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> Tambah Titik
        </button>
      </section>

      {error && <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4"><p className="text-red-800">{error}</p></div>}

      {records.length === 0 ? (
        <div className="dt-empty-state"><Compass size={48} className="mb-2 opacity-50" /><p>Belum ada data elevasi.</p></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <th className="pb-2 text-sm font-semibold text-gray-600">Longitude</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Latitude</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Elevasi (m)</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Sumber</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Field</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-b">
                  <td className="py-3 text-sm">{r.longitude}</td>
                  <td className="py-3 text-sm">{r.latitude}</td>
                  <td className="py-3 text-sm">{r.elevationM}</td>
                  <td className="py-3 text-sm">{r.source}</td>
                  <td className="py-3 text-sm">{r.fieldId ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Tambah Titik Elevasi</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="form-group">
                <label className="block text-sm font-medium">Field ID</label>
                <input value={form.fieldId} onChange={(e) => setForm({ ...form, fieldId: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Longitude</label>
                <input value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" required />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Latitude</label>
                <input value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" required />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Elevasi (m)</label>
                <input value={form.elevationM} onChange={(e) => setForm({ ...form, elevationM: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" required />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Sumber</label>
                <input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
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




