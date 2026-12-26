'use client';

import { useEffect, useState } from 'react';
import { BarChart3, Users, AlertTriangle, Clock, Activity, RefreshCw } from 'lucide-react';
import { executiveApi, integrationApi } from '../../api';

type DashboardData = {
  organizationId: string;
  totalCustomers: number;
  activeCustomers: number;
  atRiskCustomers: number;
  churnedCustomers: number;
  averageHealthScore: number;
  churnRiskDistribution: Record<string, number>;
  engagementScoreDistribution: Record<string, number>;
  slaComplianceRate: number;
  totalSupportTickets: number;
  openSupportTickets: number;
  averageResponseTimeMinutes: number;
  slaBreachCount: number;
  aiAnalysisCount: number;
  aiFallbackCount: number;
  totalIntegrations: number;
  connectedIntegrations: number;
  errorIntegrations: number;
  totalSuccessPlans: number;
  activeSuccessPlans: number;
  overdueTasks: number;
  generatedAt: string;
};

const STAT_CARDS: Array<{
  key: keyof DashboardData;
  label: string;
  icon: any;
  color: string;
}> = [
  { key: 'totalCustomers', label: 'Total Pelanggan', icon: Users, color: 'text-blue-600' },
  { key: 'activeCustomers', label: 'Pelanggan Aktif', icon: Users, color: 'text-green-600' },
  { key: 'atRiskCustomers', label: 'Berisiko Churn', icon: AlertTriangle, color: 'text-amber-600' },
  { key: 'churnedCustomers', label: 'Churned', icon: AlertTriangle, color: 'text-red-600' },
  { key: 'totalSupportTickets', label: 'Tiket Dukungan', icon: Activity, color: 'text-purple-600' },
  { key: 'openSupportTickets', label: 'Tiket Terbuka', icon: Clock, color: 'text-orange-600' },
  { key: 'slaBreachCount', label: 'Pelanggaran SLA', icon: AlertTriangle, color: 'text-red-600' },
  { key: 'aiAnalysisCount', label: 'Analisis AI', icon: BarChart3, color: 'text-indigo-600' },
  { key: 'totalIntegrations', label: 'Integrasi', icon: Activity, color: 'text-teal-600' },
  { key: 'totalSuccessPlans', label: 'Rencana Sukses', icon: BarChart3, color: 'text-emerald-600' },
];

export default function ExecutiveCommandCenterPage() {
  const [orgId, setOrgId] = useState<string>('');
  const [data, setData] = useState<DashboardData | null>(null);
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

    const loadDashboard = async () => {
      try {
        setLoading(true);
        const dashboard = await executiveApi.getDashboard();
        if (active) {
          setData(dashboard as DashboardData);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat command center.');
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => { active = false; };
  }, [orgId]);

  if (loading) {
    return (
      <main className="p-6">
        <div className="flex items-center gap-2">
          <RefreshCw size={20} className="animate-spin" />
          <p>Memuat executive command center…</p>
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

  if (!data) {
    return null;
  }

  return (
    <main className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Executive Command Center</h1>
          <p className="text-gray-600">Ringkasan kinerja organisasi untuk pengambilan keputusan eksekutif.</p>
          <p className="text-xs text-gray-400">Diperbarui: {new Date(data.generatedAt).toLocaleString('id-ID')}</p>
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {STAT_CARDS.map(({ key, label, icon: Icon, color }) => (
          <article key={key} className="bg-white border rounded-lg p-5">
            <div className="flex items-center justify-between mb-2">
              <div className={`p-2 rounded-lg ${color}20`}>
                <Icon size={18} />
              </div>
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</span>
            </div>
            <div className="text-2xl font-bold">
              {typeof data[key] === 'object' ? Object.values(data[key] as Record<string, number>).reduce((a, b) => a + b, 0) : data[key]}
            </div>
          </article>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border rounded-lg p-5">
          <h2 className="text-lg font-bold mb-4">Distribusi Risiko Churn</h2>
          <div className="space-y-2">
            {Object.entries(data.churnRiskDistribution).map(([level, count]) => (
              <div key={level} className="flex items-center justify-between">
                <span className="text-sm">{level}</span>
                <span className="text-sm font-mono">{count}</span>
              </div>
            ))}
            {Object.keys(data.churnRiskDistribution).length === 0 && (
              <p className="text-sm text-gray-500">Belum ada data.</p>
            )}
          </div>
        </section>

        <section className="bg-white border rounded-lg p-5">
          <h2 className="text-lg font-bold mb-4">Distribusi Skor Engagement</h2>
          <div className="space-y-2">
            {Object.entries(data.engagementScoreDistribution).map(([level, count]) => (
              <div key={level} className="flex items-center justify-between">
                <span className="text-sm">{level}</span>
                <span className="text-sm font-mono">{count}</span>
              </div>
            ))}
            {Object.keys(data.engagementScoreDistribution).length === 0 && (
              <p className="text-sm text-gray-500">Belum ada data.</p>
            )}
          </div>
        </section>
      </div>

      <section className="mt-6 bg-white border rounded-lg p-5">
        <h2 className="text-lg font-bold mb-4">Integrasi Perusahaan</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-900">Total: {data.totalIntegrations}</p>
            <p className="text-sm text-gray-500">Terhubung: {data.connectedIntegrations} &bull; Error: {data.errorIntegrations}</p>
          </div>
        </div>
      </section>
    </main>
  );
}
