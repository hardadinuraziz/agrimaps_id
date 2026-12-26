'use client';

import { useEffect, useState } from 'react';
import { BarChart3, Plus, RefreshCw } from 'lucide-react';
import { analyticsApi } from '../../api';

export default function BiKpiEnginePage() {
  const [orgId, setOrgId] = useState<string>('');
  const [metrics, setMetrics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [computing, setComputing] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('agri_org_id');
    if (stored) setOrgId(stored);
  }, []);

  useEffect(() => {
    let active = true;

    if (!orgId) {
      setLoading(false);
      return;
    }

    const loadMetrics = async () => {
      try {
        setLoading(true);
        const data = await analyticsApi.listMetricDefinitions({ take: 50, skip: 0 });
        if (active) {
          setMetrics(data.items ?? []);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat definisi metrik.');
          setLoading(false);
        }
      }
    };

    loadMetrics();

    return () => { active = false; };
  }, [orgId]);

  const handleCreateMetric = async () => {
    const key = prompt('Masukkan kunci metrik (contoh: monthly_revenue):');
    if (!key) return;
    const name = prompt('Masukkan nama metrik:');
    if (!name) return;

    try {
      setComputing('creating');
      await analyticsApi.createMetricDefinition({
        key,
        name,
        formula: 'COUNT(*)',
        aggregation: 'COUNT',
        unit: 'COUNT',
        sourceEntity: 'SupportTicket',
        category: 'general',
      });
      setComputing(null);
      window.location.reload();
    } catch (err) {
      setComputing(null);
      alert(err instanceof Error ? err.message : 'Gagal membuat metrik.');
    }
  };

  const handleCompute = async (metric: any) => {
    try {
      setComputing(metric.id);
      const result = await analyticsApi.computeKpi({
        metricDefinitionId: metric.id,
        granularity: 'DAILY',
      });
      alert(`KPI berhasil dihitung: ${result.snapshot?.value ?? result.snapshot?.value}`);
      setComputing(null);
    } catch (err) {
      setComputing(null);
      alert(err instanceof Error ? err.message : 'Gagal menghitung KPI.');
    }
  };

  if (loading) {
    return (
      <main className="p-6">
        <div className="flex items-center gap-2">
          <RefreshCw size={20} className="animate-spin" />
          <p>Memuat definisi metrik…</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      </main>
    );
  }

  if (!orgId) {
    return (
      <main className="p-6">
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <p className="text-amber-800">Masukkan ID organisasi di halaman utama untuk memulai.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">BI / KPI Engine</h1>
          <p className="text-gray-600">Definisikan dan hitung metrik KPI dari data warehouse.</p>
        </div>
        <button
          onClick={handleCreateMetric}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          disabled={computing === 'creating'}
        >
          <Plus size={16} /> Definisi Metrik Baru
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="pb-3 text-left text-xs font-semibold text-gray-500 uppercase">Kunci</th>
              <th className="pb-3 text-left text-xs font-semibold text-gray-500 uppercase">Nama</th>
              <th className="pb-3 text-left text-xs font-semibold text-gray-500 uppercase">Aggregasi</th>
              <th className="pb-3 text-left text-xs font-semibold text-gray-500 uppercase">Entitas Sumber</th>
              <th className="pb-3 text-left text-xs font-semibold text-gray-500 uppercase">Kategori</th>
              <th className="pb-3 text-right text-xs font-semibold text-gray-500 uppercase">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((m) => (
              <tr key={m.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="py-3 text-sm text-gray-900 font-medium">{m.key}</td>
                <td className="py-3 text-sm text-gray-900">{m.name}</td>
                <td className="py-3 text-sm">{m.aggregation}</td>
                <td className="py-3 text-sm">{m.sourceEntity}</td>
                <td className="py-3 text-sm">{m.category}</td>
                <td className="py-3 text-right">
                  <button
                    onClick={() => handleCompute(m)}
                    disabled={computing === m.id}
                    className="px-3 py-1.5 text-xs border rounded-lg text-blue-600 hover:bg-blue-50 disabled:opacity-50"
                  >
                    {computing === m.id ? 'Menghitung…' : 'Hitung KPI'}
                  </button>
                </td>
              </tr>
            ))}
            {metrics.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-gray-500">
                  Belum ada definisi metrik. Tambahkan yang baru di atas.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
