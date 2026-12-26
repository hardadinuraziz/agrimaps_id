'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  RefreshCw,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { digitalTwinApi, type DrainageZone } from '../api';

export default function DrainagePage() {
  const [records, setRecords] = useState<DrainageZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ fieldId: '', zoneCode: '', drainageType: '', areaHectares: '', slopePercent: '' });

  useEffect(() => {
    let active = true;
    digitalTwinApi.listDrainageZones()
      .then((data) => { if (active) setRecords(data); setLoading(false); })
      .catch((err) => { if (active) { setError(err instanceof Error ? err.message : 'Gagal memuat drainase.'); setLoading(false); } });
    return () => { active = false; };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await digitalTwinApi.createDrainageZone({
        fieldId: form.fieldId,
        zoneCode: form.zoneCode,
        drainageType: form.drainageType,
        areaHectares: form.areaHectares ? Number(form.areaHectares) : undefined,
        slopePercent: form.slopePercent ? Number(form.slopePercent) : undefined,
      });
      setShowCreate(false);
      setForm({ fieldId: '', zoneCode: '', drainageType: '', areaHectares: '', slopePercent: '' });
      const data = await digitalTwinApi.listDrainageZones();
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat zona drainase.');
    }
  };

  if (loading) {
    return (
      <div className="dt-empty"><RefreshCw size={24} className="spin" /><p>Memuat drainase…</p></div>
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
          <h1>Zona Drainase</h1>
          <p>Peta zonasi sistem drainase dan kelembaban tanah per lahan.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> Tambah Zona
        </button>
      </section>

      {error && <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4"><p className="text-red-800">{error}</p></div>}

      {records.length === 0 ? (
        <div className="dt-empty-state"><Truck size={48} className="mb-2 opacity-50" /><p>Belum ada zona drainase.</p></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <th className="pb-2 text-sm font-semibold text-gray-600">Kode</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Tipe</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Luas (ha)</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Slope (%)</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-b">
                  <td className="py-3 text-sm">{r.zoneCode ?? '-'}</td>
                  <td className="py-3 text-sm">{r.drainageType ?? '-'}</td>
                  <td className="py-3 text-sm">{r.areaHectares ?? '-'}</td>
                  <td className="py-3 text-sm">{r.slopePercent ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Tambah Zona Drainase</h3>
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
                <label className="block text-sm font-medium">Tipe Drainase</label>
                <select value={form.drainageType} onChange={(e) => setForm({ ...form, drainageType: e.target.value })} className="w-full pl-3 py-2 border rounded-lg">
                  <option value="surface">Permukaan</option>
                  <option value="subsurface">Bawah Permukaan</option>
                  <option value="tile">Tile Drain</option>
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




