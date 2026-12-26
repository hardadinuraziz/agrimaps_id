'use client';

import { useEffect, useState } from 'react';
import {
  Activity,
  Clock,
  Search,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type FarmActivity = {
  id: string;
  organizationId: string;
  farmId: string;
  fieldId?: string;
  cropCycleId?: string;
  category: string;
  activityDate: string;
  responsibleUserId: string;
  description?: string;
  inputMaterials?: any;
  quantity?: number;
  unit?: string;
  laborHours?: number;
  laborCost?: number;
  attachments?: any;
  evidenceUrl?: string;
  createdAt: string;
  updatedAt: string;
};

type ActivitiesResponse = {
  activities?: FarmActivity[];
  pagination?: { page: number; limit: number; total: number; totalPages: number };
} & Record<string, unknown>;

export default function FarmActivitiesPage() {
  const [activities, setActivities] = useState<FarmActivity[]>([]);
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

    fetch(`${API_BASE}/agriculture/farm-activities?organizationId=${encodeURIComponent(orgId)}`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Gagal memuat aktivitas: ${r.status}`);
        return (await r.json()) as ActivitiesResponse;
      })
      .then((data) => {
        if (active) {
          setActivities((data.activities ?? []) as FarmActivity[]);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat aktivitas.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [orgId]);

  if (loading) {
    return (
      <div className="activities-empty">
        <Activity size={24} className="spin" />
        <p>Memuat riwayat aktivitas…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="activities-empty">
        <Clock size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="farm-activities-page">
      <section className="activities-hero">
        <h1>Timeline Aktivitas Farm</h1>
        <p>Catatan audit aktivitas pertanian di setiap ladang.</p>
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

      {activities.length === 0 ? (
        <p className="empty-state">
          Belum ada aktivitas tercatat.
        </p>
      ) : (
        <div className="activity-timeline">
          {activities.map((a) => (
            <div key={a.id} className="timeline-item">
              <div className="timeline-date">
                {new Date(a.activityDate).toLocaleDateString('id-ID')}
              </div>
              <div className="timeline-content">
                <div className="timeline-category">{a.category}</div>
                {a.description && <div className="timeline-desc">{a.description}</div>}
                <div className="timeline-meta">
                  {a.fieldId && <span>Ladang: {a.fieldId}</span>}
                  {a.cropCycleId && <span>Siklus: {a.cropCycleId}</span>}
                  {a.quantity !== undefined && <span>{a.quantity} {a.unit ?? ''}</span>}
                  {a.laborHours !== undefined && <span>{a.laborHours} jam kerja</span>}
                  {a.laborCost !== undefined && <span>Biaya: Rp {a.laborCost.toLocaleString('id-ID')}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
