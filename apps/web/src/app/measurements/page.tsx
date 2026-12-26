'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  ShieldAlert,
  Ruler,
  MapPin,
  Layout,
} from 'lucide-react';
import { measurementsApi, type FieldMeasurement } from './api';

const SAMPLE_POLYGON = JSON.stringify(
  [
    [
      [106.8, -6.2],
      [106.81, -6.2],
      [106.81, -6.19],
      [106.8, -6.19],
      [106.8, -6.2],
    ],
  ],
  null,
  2,
);

export default function MeasurementsPage() {
  const [polygonInput, setPolygonInput] = useState(SAMPLE_POLYGON);
  const [cropType, setCropType] = useState('padi');
  const [result, setResult] = useState<FieldMeasurement | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleMeasure = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const polygon = JSON.parse(polygonInput);
      const data = await measurementsApi.measureField({
        polygon,
        cropType: cropType || undefined,
      });
      setResult(data as FieldMeasurement);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal mengukur lahan.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSample = () => {
    setPolygonInput(SAMPLE_POLYGON);
    setCropType('padi');
    setResult(null);
    setError(null);
  };

  const areaHectares = result ? result.areaSqMeters / 10000 : 0;

  if (loading && !result) {
    return (
      <div className="measurements-empty">
        <RefreshCw size={24} className="spin" />
        <p>Menghitung ukuran lahan…</p>
      </div>
    );
  }

  return (
    <main className="measurements-page">
      <section className="measurements-hero">
        <div className="hero-content">
          <h1>Pengukuran Lahan</h1>
          <p>
            Hitung luas, keliling, dan centroid lahan dari poligon koordinat.
          </p>
        </div>
      </section>

      <section className="measurements-form">
        <form onSubmit={handleMeasure} className="space-y-4">
          <div className="form-group">
            <label>Poligon Koordinat (GeoJSON)</label>
            <textarea
              value={polygonInput}
              onChange={(e) => setPolygonInput(e.target.value)}
              rows={8}
              placeholder="Masukkan array koordinat poligon…"
              className="w-full pl-3 py-2 border rounded-lg font-mono text-sm"
              spellCheck={false}
            />
            <p className="text-xs text-gray-500 mt-1">
              Format: [[[lng, lat], [lng, lat], …]] (ring pertama dan terakhir
              harus sama).
            </p>
          </div>

          <div className="form-group">
            <label>Jenis Tanaman</label>
            <input
              type="text"
              value={cropType}
              onChange={(e) => setCropType(e.target.value)}
              placeholder="Contoh: padi, jagung, kedelai"
              className="w-full pl-3 py-2 border rounded-lg"
            />
          </div>

          <div className="form-actions">
            <button
              type="button"
              onClick={handleLoadSample}
              className="px-4 py-2 border rounded-lg hover:bg-gray-50"
            >
              <RefreshCw size={16} /> Muat Contoh
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {loading ? (
                <span>
                  <RefreshCw size={16} className="spin" /> Menghitung…
                </span>
              ) : (
                <span>
                  <Ruler size={16} /> Ukur Lahan
                </span>
              )}
            </button>
          </div>
        </form>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <AlertTriangle size={20} className="mr-2" />
            <span className="text-red-800 text-sm">{error}</span>
          </div>
        )}
      </section>

      {result && (
        <section className="measurements-result">
          <div className="result-header">
            <CheckCircle size={24} className="text-green-600" />
            <div>
              <h2>Hasil Pengukuran</h2>
              <p className="text-sm text-gray-500">
                Tanaman: {result.cropType}
              </p>
            </div>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <Layout size={24} />
              <div className="stat-value">{areaHectares.toLocaleString('id-ID', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })} ha</div>
              <div className="stat-label">Luas Lahan</div>
            </div>
            <div className="stat-card">
              <Ruler size={24} />
              <div className="stat-value">
                {result.perimeterMeters.toLocaleString('id-ID', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })} m
              </div>
              <div className="stat-label">Keliling</div>
            </div>
            <div className="stat-card">
              <MapPin size={24} />
              <div className="stat-value">
                {result.centroid.lat.toFixed(6)},{' '}
                {result.centroid.lng.toFixed(6)}
              </div>
              <div className="stat-label">Centroid</div>
            </div>
            <div className="stat-card">
              <ShieldAlert size={24} />
              <div className="stat-value">
                {result.valid ? 'Valid' : 'Tidak Valid'}
              </div>
              <div className="stat-label">Status Poligon</div>
            </div>
          </div>

          <div className="raw-result">
            <h3>Data Mentah</h3>
            <pre className="bg-gray-100 p-4 rounded-lg font-mono text-xs overflow-x-auto">
              {JSON.stringify(result, null, 2)}
            </pre>
          </div>
        </section>
      )}
    </main>
  );
}




