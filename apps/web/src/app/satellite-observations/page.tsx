'use client';

import { useEffect, useState } from 'react';
import {
  Cloud,
  Search,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type SatelliteObservation = {
  id: string;
  fieldId: string;
  source: string;
  observationType: string;
  captureDate: string;
  cloudCover?: number;
  ndvi?: number;
  evi?: number;
  imageUrl?: string;
  metadata?: any;
  status: string;
  createdAt: string;
  updatedAt: string;
};

type ObservationsResponse = {
  observations?: SatelliteObservation[];
  pagination?: { page: number; limit: number; total: number; totalPages: number };
} & Record<string, unknown>;

export default function SatelliteObservationsPage() {
  const [observations, setObservations] = useState<SatelliteObservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orgId, setOrgId] = useState<string>('');

  useEffect(() => {
    let active = true;

    const storedOrg = localStorage.getItem('agri_org_id');
    if (storedOrg) setOrgId(storedOrg);

    if (!orgId) {
      setLoading(false);
      return;
    }

    fetch(`${API_BASE}/agriculture/satellite-observations?organizationId=${encodeURIComponent(orgId)}`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Gagal memuat observasi satelit: ${r.status}`);
        return (await r.json()) as ObservationsResponse;
      })
      .then((data) => {
        if (active) {
          setObservations((data.observations ?? []) as SatelliteObservation[]);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat observasi satelit.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [orgId]);

  if (loading) {
    return (
      <div className="satellite-empty">
        <Cloud size={24} className="spin" />
        <p>Memuat observasi satelit…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="satellite-empty">
        <Cloud size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="satellite-observations-page">
      <section className="satellite-hero">
        <h1>Observasi Satelit</h1>
        <p>Riwayat citra satelit dan metrik vegetasi (NDVI/EVI) per ladang.</p>
        <div className="org-selector">
          <label>Organisasi:</label>
          <input
            type="text"
            placeholder="Masukkan ID organisasi"
            value={orgId}
            onChange={(e) => {
              setOrgId(e.target.value);
              localStorage.setItem('agri_org_id', e.target.value);
            }}
          />
        </div>
      </section>

      {observations.length === 0 ? (
        <p className="empty-state">
          Belum ada observasi satelit. Data diisi melalui integrasi GIS
          atau entri manual.
        </p>
      ) : (
        <div className="observation-list">
          {observations.map((o) => (
            <div key={o.id} className="observation-item">
              <div className="observation-info">
                <div className="observation-source">
                  {o.source} ({o.observationType})
                </div>
                <div className="observation-date">
                  {new Date(o.captureDate).toLocaleDateString('id-ID')}
                </div>
                <div className="observation-status">{o.status}</div>
                {o.ndvi !== undefined && (
                  <div className="observation-ndvi">NDVI: {o.ndvi.toFixed(4)}</div>
                )}
                {o.evi !== undefined && (
                  <div className="observation-evi">EVI: {o.evi.toFixed(4)}</div>
                )}
                {o.cloudCover !== undefined && (
                  <div className="observation-cloud">Cloud: {o.cloudCover}%</div>
                )}
              </div>
              {o.imageUrl && (
                <img src={o.imageUrl} alt="Satelit" className="observation-img" />
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
