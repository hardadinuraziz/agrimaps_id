'use client';

import { useEffect, useState } from 'react';
import { BarChart3, Activity, Users, AlertTriangle, Clock, RefreshCw } from 'lucide-react';
import { analyticsApi } from '../../api';

type KpiStat = {
  label: string;
  value: string | number;
  delta?: string;
  icon: any;
};

const STAT_ICONS: Record<string, any> = {
  customers: Users,
  revenue: BarChart3,
  tickets: Activity,
  sla: Clock,
  integrations: AlertTriangle,
  jobs: RefreshCw,
};

export default function AnalyticsDashboardPage() {
  const [orgId, setOrgId] = useState<string>('');
  const [stats, setStats] = useState<KpiStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

    const loadSnapshots = async () => {
      try {
        setLoading(true);
        const data = await analyticsApi.listSnapshots({ take: 20, skip: 0 });
        if (active) {
          const items = (data.items ?? []).slice(0, 6);
          setStats(
            items.map((s: any) => ({
              label: s.metricName ?? s.metricKey,
              value: s.value,
              icon: STAT_ICONS[s.category?.toLowerCase()] || BarChart3,
            })),
          );
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat analitik.');
          setLoading(false);
        }
      }
    };

    loadSnapshots();

    return () => { active = false; };
  }, [orgId]);

  if (loading) {
    return (
      <main className="p-6">
        <div className="flex items-center gap-2">
          <RefreshCw size={20} className="animate-spin" />
          <p>Memuat analitik…</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <AlertTriangle size={18} className="mr-2" />
          <p className="text-red-800">{error}</p>
        </div>
      </main>
    );
  }

  if (!orgId) {
    return (
      <main className="p-6">
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <AlertTriangle size={18} className="mr-2" />
          <p className="text-amber-800">Masukkan ID organisasi di halaman utama untuk memulai.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Analytics Dashboard</h1>
          <p className="text-gray-600">Metrik bisnis dan KPI organisasi Anda.</p>
        </div>
        <input
          type="text"
          placeholder="ID organisasi"
          value={orgId}
          onChange={(e) => {
            setOrgId(e.target.value);
            localStorage.setItem('agri_org_id', e.target.value);
          }}
          className="border rounded-lg px-3 py-2"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((s, i) => (
          <article key={i} className="bg-white border rounded-lg p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-blue-50 rounded-lg">
                <s.icon size={20} />
              </div>
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">{s.label}</span>
            </div>
            <div className="text-3xl font-bold">{s.value}</div>
          </article>
        ))}
        {stats.length === 0 && (
          <article className="bg-white border rounded-lg p-5 flex flex-col items-center justify-center h-32">
            <p className="text-gray-500">Belum ada data analitik.</p>
          </article>
        )}
      </div>
    </main>
  );
}
