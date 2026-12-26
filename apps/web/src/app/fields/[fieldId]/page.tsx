'use client';

import { useEffect, useState } from 'react';
import {
  MapPin,
  BarChart3,
  Activity,
  Package,
  Cloud,
  Sun,
  Leaf,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type FieldOverview = {
  fieldId: string;
  name: string;
  fieldCode?: string;
  farmId: string;
  farmName: string;
  cropType?: string;
  plantingDate?: string;
  harvestDate?: string;
  status: string;
  areaHectares?: number;
  perimeterMeters?: number;
  boundaryGeoJson?: string;
  currentCycle?: {
    id: string;
    name: string;
    cropVariety?: { id: string; name: string; scientificName?: string };
    status: string;
    lifecycleStage?: string;
    plantingDate?: string;
    expectedHarvest?: string;
    actualHarvest?: string;
    areaHectares?: number;
    expectedYield?: number;
    yieldKg?: number;
    responsibleUserId?: string;
  };
  soilAnalysis?: {
    id: string;
    sampleDate: string;
    soilType?: string;
    phLevel?: number;
    nitrogen?: number;
    phosphorus?: number;
    potassium?: number;
    organicMatter?: number;
    moistureContent?: number;
    status: string;
  };
  activities: Array<{
    id: string;
    category: string;
    activityDate: string;
    responsibleUserId: string;
    description?: string;
    quantity?: number;
    unit?: string;
    laborHours?: number;
    laborCost?: number;
  }>;
  harvests: Array<{
    id: string;
    harvestDate: string;
    harvestQuantity: number;
    unit: string;
    qualityGrade: string;
    rejectedQuantity?: number;
    acceptedQuantity?: number;
    responsibleUserId: string;
  }>;
  satelliteObservations: Array<{
    id: string;
    source: string;
    observationType: string;
    captureDate: string;
    cloudCover?: number;
    ndvi?: number;
    evi?: number;
    imageUrl?: string;
    status: string;
  }>;
};

export default function FieldDetailPage({
  params,
}: {
  params: { fieldId: string };
}) {
  const [field, setField] = useState<FieldOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetch(`${API_BASE}/agriculture/fields/${params.fieldId}/overview`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Gagal memuat data ladang: ${r.status}`);
        return (await r.json()) as FieldOverview;
      })
      .then((data) => {
        if (active) {
          setField(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat data ladang.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [params.fieldId]);

  if (loading) {
    return (
      <div className="field-empty">
        <Activity size={24} className="spin" />
        <p>Memuat detail ladang…</p>
      </div>
    );
  }

  if (error || !field) {
    return (
      <div className="field-empty">
        <Cloud size={24} />
        <p>{error || 'Data ladang tidak tersedia.'}</p>
      </div>
    );
  }

  return (
    <main className="field-page">
      <section className="field-hero">
        <h1>{field.name}</h1>
        <p>Farm: {field.farmName}</p>
        {field.fieldCode && <p>Kode Ladang: {field.fieldCode}</p>}
      </section>

      <section className="field-overview">
        <div className="overview-card">
          <div className="overview-icon">
            <MapPin size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">{field.status}</div>
            <div className="overview-label">Status Ladang</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon">
            <BarChart3 size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">
              {field.areaHectares?.toLocaleString('id-ID', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })} ha
            </div>
            <div className="overview-label">Luas</div>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon">
            <Leaf size={20} />
          </div>
          <div className="overview-stat">
            <div className="overview-value">{field.cropType ?? 'Belum ditentukan'}</div>
            <div className="overview-label">Jenis Tanaman</div>
          </div>
        </div>
      </section>

      {field.currentCycle && (
        <section className="field-cycle-section">
          <h2>Siklus Tanam Saat Ini</h2>
          <div className="cycle-detail">
            <div className="cycle-field">
              <p><strong>Nama:</strong> {field.currentCycle.name}</p>
              <p><strong>Varietas:</strong> {field.currentCycle.cropVariety?.name ?? 'Belum ditentukan'}</p>
              {field.currentCycle.cropVariety?.scientificName && (
                <p><strong>Nama Ilmiah:</strong> {field.currentCycle.cropVariety.scientificName}</p>
              )}
              <p><strong>Tahap Siklus:</strong> {field.currentCycle.lifecycleStage ?? 'Belum ditentukan'}</p>
              <p><strong>Status:</strong> {field.currentCycle.status}</p>
              {field.currentCycle.plantingDate && (
                <p><strong>Tanggal Tanam:</strong> {new Date(field.currentCycle.plantingDate).toLocaleDateString('id-ID')}</p>
              )}
              {field.currentCycle.expectedHarvest && (
                <p><strong>Perkiraan Panen:</strong> {new Date(field.currentCycle.expectedHarvest).toLocaleDateString('id-ID')}</p>
              )}
              {field.currentCycle.actualHarvest && (
                <p><strong>Tanggal Panen Aktual:</strong> {new Date(field.currentCycle.actualHarvest).toLocaleDateString('id-ID')}</p>
              )}
              {field.currentCycle.areaHectares !== undefined && (
                <p><strong>Luas:</strong> {field.currentCycle.areaHectares.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ha</p>
              )}
              {field.currentCycle.expectedYield !== undefined && (
                <p><strong>Perkiraan Panen:</strong> {field.currentCycle.expectedYield.toLocaleString('id-ID')} kg</p>
              )}
              {field.currentCycle.yieldKg !== undefined && (
                <p><strong>Hasil Panen Aktual:</strong> {field.currentCycle.yieldKg.toLocaleString('id-ID')} kg</p>
              )}
            </div>
          </div>
        </section>
      )}

      {field.soilAnalysis && (
        <section className="field-soil-section">
          <h2>Informasi Tanah</h2>
          <div className="soil-detail">
            <p><strong>Tanggal Sampel:</strong> {new Date(field.soilAnalysis.sampleDate).toLocaleDateString('id-ID')}</p>
            <p><strong>Tipe Tanah:</strong> {field.soilAnalysis.soilType ?? 'Belum ditentukan'}</p>
            {field.soilAnalysis.phLevel !== undefined && (
              <p><strong>pH:</strong> {field.soilAnalysis.phLevel}</p>
            )}
            {field.soilAnalysis.nitrogen !== undefined && (
              <p><strong>Nitrogen:</strong> {field.soilAnalysis.nitrogen}</p>
            )}
            {field.soilAnalysis.phosphorus !== undefined && (
              <p><strong>Fosfor:</strong> {field.soilAnalysis.phosphorus}</p>
            )}
            {field.soilAnalysis.potassium !== undefined && (
              <p><strong>Kalium:</strong> {field.soilAnalysis.potassium}</p>
            )}
            {field.soilAnalysis.organicMatter !== undefined && (
              <p><strong>Materi Organik:</strong> {field.soilAnalysis.organicMatter}</p>
            )}
            {field.soilAnalysis.moistureContent !== undefined && (
              <p><strong>Kadar Air:</strong> {field.soilAnalysis.moistureContent}</p>
            )}
            <p><strong>Status:</strong> {field.soilAnalysis.status}</p>
          </div>
        </section>
      )}

      <section className="field-activities-section">
        <h2>Riwayat Aktivitas</h2>
        {field.activities.length === 0 ? (
          <p className="empty-state">Belum ada aktivitas tercatat.</p>
        ) : (
          <div className="activity-list">
            {field.activities.map((a) => (
              <div key={a.id} className="activity-item">
                <div className="activity-info">
                  <div className="activity-category">{a.category}</div>
                  <div className="activity-date">
                    {new Date(a.activityDate).toLocaleDateString('id-ID')}
                  </div>
                  {a.description && <div className="activity-desc">{a.description}</div>}
                </div>
                <div className="activity-meta">
                  {a.quantity !== undefined && <span>{a.quantity} {a.unit ?? ''}</span>}
                  {a.laborHours !== undefined && <span>{a.laborHours} jam</span>}
                  {a.laborCost !== undefined && <span>Rp {a.laborCost.toLocaleString('id-ID')}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="field-harvests-section">
        <h2>Riwayat Panen</h2>
        {field.harvests.length === 0 ? (
          <p className="empty-state">Belum ada catatan panen.</p>
        ) : (
          <div className="harvest-list">
            {field.harvests.map((h) => (
              <div key={h.id} className="harvest-item">
                <div className="harvest-info">
                  <div className="harvest-date">
                    {new Date(h.harvestDate).toLocaleDateString('id-ID')}
                  </div>
                  <div className="harvest-grade">Grade: {h.qualityGrade}</div>
                </div>
                <div className="harvest-meta">
                  <span>{h.harvestQuantity} {h.unit}</span>
                  {h.rejectedQuantity !== undefined && <span>Ditolak: {h.rejectedQuantity} {h.unit}</span>}
                  {h.acceptedQuantity !== undefined && <span>Terima: {h.acceptedQuantity} {h.unit}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="field-satellite-section">
        <h2>Observasi Satelit</h2>
        {field.satelliteObservations.length === 0 ? (
          <p className="empty-state">Belum ada observasi satelit.</p>
        ) : (
          <div className="satellite-list">
            {field.satelliteObservations.map((s) => (
              <div key={s.id} className="satellite-item">
                <div className="satellite-info">
                  <div className="satellite-source">{s.source} ({s.observationType})</div>
                  <div className="satellite-date">
                    {new Date(s.captureDate).toLocaleDateString('id-ID')}
                  </div>
                  {s.ndvi !== undefined && <div className="satellite-ndvi">NDVI: {s.ndvi.toFixed(4)}</div>}
                  {s.cloudCover !== undefined && <div className="satellite-cloud">Cloud: {s.cloudCover}%</div>}
                  <div className="satellite-status">{s.status}</div>
                </div>
                {s.imageUrl && <img src={s.imageUrl} alt="Satelit" className="satellite-img" />}
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
