'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  RefreshCw,
  ShieldAlert,
  BarChart3,
} from 'lucide-react';
import { digitalTwinApi, type Simulation } from '../api';

const SIM_TYPES = [
  { key: 'LAND_ALLOCATION', label: 'Alokasi Lahan' },
  { key: 'FERTILIZER_REQUIREMENT', label: 'Kebutuhan Pupuk' },
  { key: 'WATER_REQUIREMENT', label: 'Kebutuhan Air' },
  { key: 'OPERATIONAL_COST', label: 'Biaya Operasional' },
  { key: 'EXPECTED_HARVEST', label: 'Panen Diharapkan' },
];

export default function SimulationsPage() {
  const [records, setRecords] = useState<Simulation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ fieldId: '', farmId: '', simulationType: 'LAND_ALLOCATION', inputParameters: '{}', assumptions: '{}' });

  useEffect(() => {
    let active = true;
    digitalTwinApi.listSimulations()
      .then((data) => { if (active) setRecords(data); setLoading(false); })
      .catch((err) => { if (active) { setError(err instanceof Error ? err.message : 'Gagal memuat simulasi.'); setLoading(false); } });
    return () => { active = false; };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let params: any = {};
      let assumptions: any = {};
      try { params = JSON.parse(form.inputParameters || '{}'); } catch {}
      try { assumptions = JSON.parse(form.assumptions || '{}'); } catch {}
      await digitalTwinApi.createSimulation({
        fieldId: form.fieldId || undefined,
        farmId: form.farmId || undefined,
        simulationType: form.simulationType,
        inputParameters: params,
        assumptions,
      });
      setShowCreate(false);
      setForm({ fieldId: '', farmId: '', simulationType: 'LAND_ALLOCATION', inputParameters: '{}', assumptions: '{}' });
      const data = await digitalTwinApi.listSimulations();
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menjalankan simulasi.');
    }
  };

  const handleApprove = async (id: string) => {
    if (!window.confirm('Setujui simulasi ini?')) return;
    try {
      await digitalTwinApi.approveSimulation(id);
      const data = await digitalTwinApi.listSimulations();
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menyetujui simulasi.');
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Alasan penolakan:') ?? '';
    if (!window.confirm('Tolak simulasi ini?')) return;
    try {
      await digitalTwinApi.rejectSimulation(id, { rejectionReason: reason });
      const data = await digitalTwinApi.listSimulations();
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menolak simulasi.');
    }
  };

  if (loading) {
    return (
      <div className="dt-empty"><RefreshCw size={24} className="spin" /><p>Memuat simulasi…</p></div>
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
          <h1>Simulasi Digital Twin</h1>
          <p>Simulasi what-if untuk alokasi lahan, pupuk, air, biaya, dan panen.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> Jalankan Simulasi
        </button>
      </section>

      {error && <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4"><p className="text-red-800">{error}</p></div>}

      {records.length === 0 ? (
        <div className="dt-empty-state"><BarChart3 size={48} className="mb-2 opacity-50" /><p>Belum ada simulasi.</p></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <th className="pb-2 text-sm font-semibold text-gray-600">Tipe</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Status</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Field</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Hasil</th>
                <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-b">
                  <td className="py-3 text-sm">{r.simulationType}</td>
                  <td className="py-3 text-sm">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${r.status === 'APPROVED' ? 'bg-green-100 text-green-700' : r.status === 'PENDING' || r.status === 'DRAFT' ? 'bg-amber-100 text-amber-700' : r.status === 'REJECTED' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3 text-sm">{r.field?.name ?? r.farm?.name ?? '-'}</td>
                  <td className="py-3 text-sm">
                    {r.results ? JSON.stringify(r.results).slice(0, 60) + '…' : '-'}
                  </td>
                  <td className="py-3 text-sm text-right">
                    {r.status === 'COMPLETED' && (
                      <button type="button" onClick={() => handleApprove(r.id)} className="px-3 py-1.5 border border-green-200 text-green-600 rounded text-sm hover:bg-green-50">
                        Setujui
                      </button>
                    )}
                    {r.status === 'COMPLETED' && (
                      <button type="button" onClick={() => handleReject(r.id)} className="px-3 py-1.5 border border-red-200 text-red-600 rounded text-sm hover:bg-red-50 ml-1">
                        Tolak
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Jalankan Simulasi</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="form-group">
                <label className="block text-sm font-medium">Tipe Simulasi</label>
                <select value={form.simulationType} onChange={(e) => setForm({ ...form, simulationType: e.target.value })} className="w-full pl-3 py-2 border rounded-lg">
                  {SIM_TYPES.map((t) => (
                    <option key={t.key} value={t.key}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Field ID</label>
                <input value={form.fieldId} onChange={(e) => setForm({ ...form, fieldId: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Farm ID</label>
                <input value={form.farmId} onChange={(e) => setForm({ ...form, farmId: e.target.value })} className="w-full pl-3 py-2 border rounded-lg" />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Input Parameters (JSON)</label>
                <textarea value={form.inputParameters} onChange={(e) => setForm({ ...form, inputParameters: e.target.value })} rows={3} className="w-full pl-3 py-2 border rounded-lg monospace" placeholder='{"areaHectares": 10}' />
              </div>
              <div className="form-group">
                <label className="block text-sm font-medium">Assumptions (JSON)</label>
                <textarea value={form.assumptions} onChange={(e) => setForm({ ...form, assumptions: e.target.value })} rows={3} className="w-full pl-3 py-2 border rounded-lg monospace" placeholder='{}' />
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Batal</button>
                <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">Jalankan</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}




