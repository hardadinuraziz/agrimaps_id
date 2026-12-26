'use client';

import { useEffect, useState } from 'react';
import {
  MapPin,
  BarChart3,
  Activity,
  Clock,
  Package,
  Sun,
  Cloud,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type FarmOverview = {
  farmId: string;
  name: string;
  description?: string;
  address?: string;
  location?: string;
  areaHectares?: number;
  status: string;
  organizationId: string;
  organizationName?: string;
  totalFields: number;
  activeFields: number;
  totalAreaHectares?: number;
  activeCropCycles: number;
  completedCropCycles: number;
  totalActivities: number;
  totalHarvests: number;
  totalHarvestQuantity?: number;
  latestSatelliteObservation?: {
    captureDate: string;
    ndvi?: number;
    source: string;
  };
  fields: Array<{
    id: string;
    name: string;
    fieldCode?: string;
    areaHectares?: number;
    perimeterMeters?: number;
    status: string;
    cropType?: string;
    currentCycle?: {
      id: string;
      name: string;
      status: string;
      lifecycleStage?: string;
      plantingDate?: string;
      expectedHarvest?: string;
    };
    latestActivity?: {
      id: string;
      category: string;
      activityDate: string;
      description?: string;
    };
    latestHarvest?: {
      id: string;
      harvestDate: string;
      harvestQuantity: number;
      unit: string;
      qualityGrade: string;
    };
    latestSatellite?: {
      captureDate: string;
      ndvi?: number;
      source: string;
    };
  }>;
};

export default function FarmsPage() {
  const [overview, setOverview] = useState<FarmOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetch(`${API_BASE}/agriculture/farms/:farmId/overview`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Gagal memuat data farm: ${r.status}`);
        return (await r.json()) as FarmOverview;
      })
      .then((data) => {
        if (active) {
          setOverview(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat data farm.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="farms-empty">
        <Activity size={24} className="spin" />
        <p>Memuat data twin digital farm…</p>
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="farms-empty">
        <Cloud size={24} />
        <p>{error || 'Data twin digital farm tidak tersedia.'}</p>
      </div>
    );
  }

  return (
    <main className="farms-page">
      <section className="farms-hero">
        <h1>Twin Digital Farm</h1>
        <p>
          Pantau kinerja farm, siklus tanam, aktivitas, dan observasi satelit
          secara terintegrasi.
        </p>
      </section>

      <section className="farms-overview">
        <div className="overview-card">
          <div className="overview-icon">
            <MapPin size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">{overview.totalFields}</div>
            <div className="overview-label">Ladang</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon">
            <BarChart3 size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">
              {overview.totalAreaHectares?.toLocaleString('id-ID', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })} ha
            </div>
            <div className="overview-label">Luas Total</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon">
            <Activity size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">{overview.activeCropCycles}</div>
            <div className="overview-label">Siklus Tanam Aktif</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon">
            <Package size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">
              {overview.totalHarvestQuantity?.toLocaleString('id-ID')} kg
            </div>
            <div className="overview-label">Total Panen</div>
          </div>
        </div>
      </section>

      <section className="farms-fields">
        <h2>Ladang</h2>
        {overview.fields.length === 0 ? (
          <p className="empty-state">
            Belum ada ladang. Tambahkan ladang baru untuk memulai.
          </p>
        ) : (
          <div className="field-list">
            {overview.fields.map((f) => (
              <div key={f.id} className="field-item">
                <div className="field-info">
                  <div className="field-name">{f.name}</div>
                  <div className="field-meta">
                    {f.fieldCode && <span>Kode: {f.fieldCode}</span>}
                    {f.areaHectares !== undefined && (
                      <span>{f.areaHectares.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ha</span>
                    )}
                    <span>Status: {f.status}</span>
                  </div>
                  {f.currentCycle && (
                    <div className="field-cycle">
                      <span>Siklus: {f.currentCycle.name}</span>
                      <span>Tahap: {f.currentCycle.lifecycleStage ?? 'Belum ditentukan'}</span>
                      <span>Status: {f.currentCycle.status}</span>
                    </div>
                  )}
                  {f.latestActivity && (
                    <div className="field-activity">
                      <span>Terakhir: {f.latestActivity.category}</span>
                      <span>{new Date(f.latestActivity.activityDate).toLocaleDateString('id-ID')}</span>
                    </div>
                  )}
                  {f.latestHarvest && (
                    <div className="field-harvest">
                      <span>Panen: {f.latestHarvest.harvestQuantity} {f.latestHarvest.unit}</span>
                      <span>Grade: {f.latestHarvest.qualityGrade}</span>
                    </div>
                  )}
                  {f.latestSatellite && (
                    <div className="field-satellite">
                      <span>Satelit: {f.latestSatellite.source}</span>
                      {f.latestSatellite.ndvi !== undefined && (
                        <span>NDVI: {f.latestSatellite.ndvi.toFixed(4)}</span>
                      )}
                    </div>
                  )}
                </div>
                <a
                  href={`/fields/${f.id}`}
                  className="field-detail-btn"
                >
                  <Sun size={16} /> Detail Ladang
                </a>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="farms-actions">
        <h2>Tindakan Cepat</h2>
        <div className="action-grid">
          <a href="/crop-cycles" className="action-btn">
            <Activity size={18} />
            Kelola Siklus Tanam
          </a>
          <a href="/farm-activities" className="action-btn">
            <Clock size={18} />
            Riwayat Aktivitas
          </a>
          <a href="/harvests" className="action-btn">
            <Package size={18} />
            Riwayat Panen
          </a>
          <a href="/satellite-observations" className="action-btn">
            <Cloud size={18} />
            Observasi Satelit
          </a>
        </div>
      </section>
    </main>
  );
}
