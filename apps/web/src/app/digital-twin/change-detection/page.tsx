'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  RefreshCw,
  ShieldAlert,
  MapPinned,
} from 'lucide-react';
import { digitalTwinApi, type ChangeDetection } from '../api';

export default function ChangeDetectionPage() {
  const [records, setRecords] = useState<ChangeDetection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ fieldId: '', changeType: '', detectionDate: '', changeAreaHectares: '', confidence: '', description: '' });

  useEffect(() => {
    let active = true;
    digitalTwinApi.listChangeDetection()
      .then((data) => { if (active) setRecords(data); setLoading(false); })
      .catch((err) => { if (active) { setError(err instanceof Error ? err.message : 'Gagal memuat deteksi perubahan.'); setLoading(false); } });
    return () => { active = false; };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await digitalTwinApi.createChangeDetection({
        fieldId: form.fieldId,
        changeType: form.changeType,
        detectionDate: form.detectionDate,
        changeAreaHectares: form.changeAreaHectares ? Number(form.changeAreaHectares) : undefined,
        confidence: form.confidence ? Number(form.confidence) : undefined,
        description: form.description,
      });
      setShowCreate(false);
      setForm({ fieldId: '', changeType: '', detectionDate: '', changeAreaHectares: '', confidence: '', description: '' });
      const data = await digitalTwinApi.listChangeDetection();
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat deteksi perubahan.');
    }
  };

  if (loading) {
    return (
      <div className="dt-empty"><RefreshCw size={24} className="spin" /><p>Memuat deteksi perubahan…</p></div>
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
          <h1>Deteksi Perubahan Spasial</h1>
          <p>Deteksi perubahan lahan (vegetasi, tubuh air, tanah, infrastruktur, batas).</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> Tambah Deteksi
        </button>
      </section>

      {error && <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4"><p className="text-red-800">{error}</p></div>}

      {records.length === 0 ? (
        <div className="dt-empty-state"><MapPinned size={48} className="mb-2 opacity-50" /><p>Belum ada deteksi perubahan.</p></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <th className="pb-2 text-sm font-semibold text-gray-600">Field</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Tipe Perubahan</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Tanggal Deteksi</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Luas (ha)</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Keyakinan</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Deskripsi</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-b">
                  <td className="py-3 text-sm">{r.field?.name ?? r.fieldId}</td>
                  <td className="py-3 text-sm">{r.changeType}</td>
                  <td className="py-3 text-sm">{new Date(r.detectionDate).toLocaleDateString('id-ID')}</td>
                  <td className="py-3 text-sm">{r.changeAreaHectares ?? '-'}</td>
                  <td className="py-3 text-sm">{r.confidence?.toFixed(2) ?? '-'}</td>
                  <td className="py-3 text-sm">{r.description ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Tambah Deteksi Perubahan</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="form-group">
                <label className="block text-sm font-medium">Field ID</label>
                <input value={form.fieldId} onChange={(e) => setForm({ ...form, fieldId: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" required />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Tipe Perubahan</label>
                <select value={form.changeType} onChange={(e) => setForm({ ...form, changeType: e.target.value })} className="w-full pl-3 py-2 border rounded-lg">
                  <option value="VEGETATION">Vegetasi</option>
                  <option value="WATER_BODY">Tubuh Air</option>
                  <option value="SOIL">Tanah</option>
                  <option value="INFRASTRUCTURE">Infrastruktur</option>
                  <option value="BOUNDARY">Batas Lahan</option>
                </select>
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Tanggal Deteksi</label>
                <input type="datetime-local" value={form.detectionDate} onChange={(e) => setForm({ ...form, detectionDate: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" required />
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




