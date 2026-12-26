'use client';

import { useEffect, useState } from 'react';
import {
  RefreshCw,
  ShieldAlert,
  Trash2,
  ShieldAlert as ShieldIcon,
} from 'lucide-react';
import { digitalTwinApi, type PolygonOverlap } from '../api';

export default function OverlapsPage() {
  const [records, setRecords] = useState<PolygonOverlap[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detecting, setDetecting] = useState(false);

  useEffect(() => {
    let active = true;
    digitalTwinApi.listOverlaps()
      .then((data) => { if (active) setRecords(data); setLoading(false); })
      .catch((err) => { if (active) { setError(err instanceof Error ? err.message : 'Gagal memuat overlap.'); setLoading(false); } });
    return () => { active = false; };
  }, []);

  const handleDetect = async () => {
    setDetecting(true);
    try {
      await digitalTwinApi.detectOverlaps();
      const data = await digitalTwinApi.listOverlaps();
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal mendeteksi overlap.');
    } finally {
      setDetecting(false);
    }
  };

  const handleResolve = async (id: string) => {
    try {
      await digitalTwinApi.resolveOverlap(id);
      const data = await digitalTwinApi.listOverlaps();
      setRecords(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menyelesaikan overlap.');
    }
  };

  if (loading) {
    return (
      <div className="dt-empty"><RefreshCw size={24} className="spin" /><p>Memuat overlap…</p></div>
    );
  }
  if (error) {
    return (
      <div className="dt-empty"><ShieldIcon size={24} /><p>{error}</p></div>
    );
  }

  return (
    <main className="dt-page">
      <section className="dt-hero">
        <div className="hero-content">
          <h1>Deteksi Overlap Poligon</h1>
          <p>Deteksi tumpang tindih batas lahan antar field.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={handleDetect}
          disabled={detecting}
        >
          {detecting ? (
            <span><RefreshCw size={14} className="spin" /> Mendeteksi…</span>
          ) : (
            <span><ShieldIcon size={14} /> Deteksi Overlap</span>
          )}
        </button>
      </section>

      {error && <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4"><p className="text-red-800">{error}</p></div>}

      {records.length === 0 ? (
        <div className="dt-empty-state"><ShieldIcon size={48} className="mb-2 opacity-50" /><p>Tidak ada overlap terdeteksi.</p></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <th className="pb-2 text-sm font-semibold text-gray-600">Field A</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Field B</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Luas Overlap (ha)</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Persentase</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Severity</th>
                <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Status</th>
                <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-b">
                  <td className="py-3 text-sm">{r.fieldA?.name ?? r.fieldIdA}</td>
                  <td className="py-3 text-sm">{r.fieldB?.name ?? r.fieldIdB}</td>
                  <td className="py-3 text-sm">{r.overlapAreaHectares}</td>
                  <td className="py-3 text-sm">{r.overlapPercent?.toFixed(1) ?? '0'}%</td>
                  <td className="py-3 text-sm">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${r.severity === 'CRITICAL' ? 'bg-red-100 text-red-700' : r.severity === 'HIGH' ? 'bg-orange-100 text-orange-700' : r.severity === 'MEDIUM' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>
                      {r.severity}
                    </span>
                  </td>
                  <td className="py-3 text-sm text-right">{r.status}</td>
                  <td className="py-3 text-sm text-right">
                    <button type="button" onClick={() => handleResolve(r.id)} className="px-3 py-1.5 border border-green-200 text-green-600 rounded text-sm hover:bg-green-50">
                      Tandai Selesai
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}




