'use client';

import { useEffect, useState } from 'react';
import {
  RefreshCw,
  ShieldAlert,
  Activity,
} from 'lucide-react';
import { digitalTwinApi, type FieldHistory } from '../api';

export default function FieldHistoryPage() {
  const [records, setRecords] = useState<FieldHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fieldId, setFieldId] = useState('');

  useEffect(() => {
    let active = true;
    digitalTwinApi.listFieldHistory(fieldId || undefined)
      .then((data) => { if (active) setRecords(data); setLoading(false); })
      .catch((err) => { if (active) { setError(err instanceof Error ? err.message : 'Gagal memuat riwayat.'); setLoading(false); } });
    return () => { active = false; };
  }, [fieldId]);

  if (loading) {
    return (
      <div className="dt-empty"><RefreshCw size={24} className="spin" /><p>Memuat riwayat field…</p></div>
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
          <h1>Riwayat Field</h1>
          <p>Catatan perubahan lahan (batas, tanaman, status, luas).</p>
        </div>
        <div className="form-group" style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <label className="text-sm font-medium">Field ID:</label>
          <input
            value={fieldId}
            onChange={(e) => setFieldId(e.target.value)}
            className="pl-3 py-2 border rounded-lg w-48"
            placeholder="Masukkan Field ID"
          />
        </div>
      </section>

      {error && <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4"><p className="text-red-800">{error}</p></div>}

      {records.length === 0 ? (
        <div className="dt-empty-state"><Activity size={48} className="mb-2 opacity-50" /><p>Belum ada riwayat perubahan field.</p></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <th className="pb-2 text-sm font-semibold text-gray-600">Field</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Tipe Perubahan</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Nilai Lama</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Nilai Baru</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Waktu</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-b">
                  <td className="py-3 text-sm">{r.field?.name ?? r.fieldId}</td>
                  <td className="py-3 text-sm">{r.changeType}</td>
                  <td className="py-3 text-sm">{r.oldValues ? JSON.stringify(r.oldValues).slice(0, 40) : '-'}</td>
                  <td className="py-3 text-sm">{r.newValues ? JSON.stringify(r.newValues).slice(0, 40) : '-'}</td>
                  <td className="py-3 text-sm">{new Date(r.changedAt).toLocaleString('id-ID')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}




