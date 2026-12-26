'use client';

import { useEffect, useState } from 'react';
import {
  Activity,
  Calendar,
  Search,
  Plus,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type CropCycle = {
  id: string;
  organizationId: string;
  farmId: string;
  fieldId: string;
  cropVarietyId?: string;
  name: string;
  plantingDate?: string;
  expectedHarvest?: string;
  actualHarvest?: string;
  status: string;
  lifecycleStage?: string;
  areaHectares?: number;
  expectedYield?: number;
  yieldKg?: number;
  responsibleUserId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  field?: { id: string; name: string; fieldCode?: string };
  cropVariety?: { id: string; name: string; scientificName?: string };
};

type CropCyclesResponse = {
  cropCycles?: CropCycle[];
} & Record<string, unknown>;

export default function CropCyclesPage() {
  const [cycles, setCycles] = useState<CropCycle[]>([]);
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

    fetch(`${API_BASE}/agriculture/crop-cycles?organizationId=${encodeURIComponent(orgId)}`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Gagal memuat siklus tanam: ${r.status}`);
        return (await r.json()) as CropCyclesResponse;
      })
      .then((data) => {
        if (active) {
          setCycles((data.cropCycles ?? []) as CropCycle[]);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat siklus tanam.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [orgId]);

  if (loading) {
    return (
      <div className="cycles-empty">
        <Activity size={24} className="spin" />
        <p>Memuat siklus tanam…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="cycles-empty">
        <Calendar size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="crop-cycles-page">
      <section className="cycles-hero">
        <h1>Manajemen Siklus Tanam</h1>
        <p>Kelola siklus tanam, varietas, dan tahap siklus untuk setiap ladang.</p>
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
          <button
            className="btn-add"
            onClick={() => window.location.href = '/farms'}
          >
            <Plus size={16} /> Kembali ke Farm
          </button>
        </div>
      </section>

      {cycles.length === 0 ? (
        <p className="empty-state">
          Belum ada siklus tanam. Buat siklus tanam baru melalui API atau
          tambahkan melalui backend.
        </p>
      ) : (
        <div className="cycle-list">
          {cycles.map((c) => (
            <div key={c.id} className="cycle-item">
              <div className="cycle-info">
                <div className="cycle-name">{c.name}</div>
                <div className="cycle-meta">
                  <span>Ladang: {c.field?.name ?? c.fieldId}</span>
                  {c.field?.fieldCode && <span>({c.field.fieldCode})</span>}
                  <span>Varietas: {c.cropVariety?.name ?? 'Belum ditentukan'}</span>
                  <span>Tahap: {c.lifecycleStage ?? 'Belum ditentukan'}</span>
                  <span>Status: {c.status}</span>
                </div>
                {c.plantingDate && (
                  <div className="cycle-date">
                    Tanam: {new Date(c.plantingDate).toLocaleDateString('id-ID')}
                  </div>
                )}
                {c.expectedHarvest && (
                  <div className="cycle-date">
                    Panen: {new Date(c.expectedHarvest).toLocaleDateString('id-ID')}
                  </div>
                )}
                {c.areaHectares !== undefined && (
                  <div className="cycle-area">
                    {c.areaHectares.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ha
                  </div>
                )}
                {c.expectedYield !== undefined && (
                  <div className="cycle-yield">
                    Target: {c.expectedYield.toLocaleString('id-ID')} kg
                  </div>
                )}
                {c.yieldKg !== undefined && (
                  <div className="cycle-actual">
                    Aktual: {c.yieldKg.toLocaleString('id-ID')} kg
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
