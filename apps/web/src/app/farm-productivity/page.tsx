'use client';

import { useEffect, useState } from 'react';
import {
  BarChart3,
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  MapPin,
  Leaf,
  Droplets,
  Sun,
  Microscope,
  TrendingUp,
  TrendingDown,
  PieChart,
} from 'lucide-react';
import { agricultureApi } from '../agriculture/api';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type FarmProductivity = {
  farmId: string;
  farmName: string;
  totalAreaHectares: number | null;
  fieldCount: number;
  activeCropCycles: number;
  completedCropCycles: number;
  totalHarvestKg: number | null;
  totalRevenueMinor: number | null;
  totalCostMinor: number | null;
  profitMinor: number | null;
  profitPerHectare: number | null;
  yieldPerHectare: number | null;
  activityCount: number;
  activitiesByCategory: Array<{ category: string; count: number }>;
  recentActivities: Array<{
    id: string;
    category: string;
    activityDate: Date;
    fieldName?: string;
    description?: string;
  }>;
};

type FieldProductivity = {
  fieldId: string;
  fieldName: string;
  fieldCode: string | null;
  cropType: string | null;
  areaHectares: number | null;
  status: string;
  cropCycles: Array<{
    id: string;
    name: string;
    status: string;
    plantingDate: Date | null;
    expectedHarvest: Date | null;
    actualHarvest: Date | null;
    expectedYield: number | null;
    yieldKg: number | null;
    yieldPerHectare: number | null;
  }>;
  totalHarvestKg: number | null;
  avgYieldPerHectare: number | null;
  activityCount: number;
  lastActivityDate: Date | null;
  soilAnalysisCount: number;
  lastSoilAnalysisDate: Date | null;
};

type OrgProductivity = {
  organizationId: string;
  farmCount: number;
  fieldCount: number;
  totalAreaHectares: number | null;
  totalHarvestKg: number | null;
  totalRevenueMinor: number | null;
  totalCostMinor: number | null;
  profitMinor: number | null;
  farms: FarmProductivity[];
  generatedAt: Date;
};

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: 'text-green-600',
  INACTIVE: 'text-gray-600',
  SUSPENDED: 'text-red-600',
  PLANNED: 'text-blue-600',
  PLANTING: 'text-blue-600',
  GROWING: 'text-emerald-600',
  HARVESTING: 'text-amber-600',
  COMPLETED: 'text-green-600',
  CANCELLED: 'text-red-600',
  FALLOW: 'text-gray-600',
  HARVESTED: 'text-gray-600',
};

export default function FarmProductivityPage() {
  const [orgId, setOrgId] = useState<string>('');
  const [selectedFarmId, setSelectedFarmId] = useState<string>('');
  const [farms, setFarms] = useState<Array<{ id: string; name: string }>>([]);
  const [orgProductivity, setOrgProductivity] = useState<OrgProductivity | null>(null);
  const [farmProductivity, setFarmProductivity] = useState<FarmProductivity | null>(null);
  const [fieldProductivity, setFieldProductivity] = useState<FieldProductivity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'org' | 'farm' | 'field'>('org');

  useEffect(() => {
    const stored = localStorage.getItem('agri_org_id');
    if (stored) setOrgId(stored);
  }, []);

  useEffect(() => {
    if (!orgId) {
      setLoading(false);
      return;
    }

    let active = true;

    fetch(`${API_BASE}/agriculture/organizations/${encodeURIComponent(orgId)}/productivity`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to load organization productivity');
        return r.json();
      })
      .then((data: OrgProductivity) => {
        if (active) {
          setOrgProductivity(data);
          setFarms(
            data.farms.map((f) => ({ id: f.farmId, name: f.farmName })),
          );
          if (data.farms.length > 0) {
            setSelectedFarmId(data.farms[0].farmId);
          }
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load productivity data.');
          setLoading(false);
        }
      });

    return () => { active = false; };
  }, [orgId]);

  const loadFarmProductivity = (farmId: string) => {
    setSelectedFarmId(farmId);
    let active = true;

    fetch(`${API_BASE}/agriculture/farms/${encodeURIComponent(farmId)}/productivity`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to load farm productivity');
        return r.json();
      })
      .then((data: FarmProductivity) => { if (active) setFarmProductivity(data); })
      .catch(() => {});

    return () => { active = false; };
  };

  const loadFieldProductivity = (fieldId: string) => {
    let active = true;

    fetch(`${API_BASE}/agriculture/fields/${encodeURIComponent(fieldId)}/productivity`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to load field productivity');
        return r.json();
      })
      .then((data: FieldProductivity) => { if (active) setFieldProductivity(data); })
      .catch(() => {});

    return () => { active = false; };
  };

  useEffect(() => {
    if (selectedFarmId) loadFarmProductivity(selectedFarmId);
  }, [selectedFarmId]);

  if (loading) {
    return (
      <main className="farm-productivity-loading">
        <Activity size={32} className="spin" />
        <p>Loading farm productivity…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="farm-productivity-loading">
        <AlertTriangle size={32} />
        <p>{error}</p>
      </main>
    );
  }

  return (
    <main className="farm-productivity-page">
      <section className="farm-productivity-hero">
        <h1>Farm Productivity</h1>
        <p className="subtitle">Track farm performance, yields, costs, and profitability</p>
        {!orgId && (
          <div className="org-picker">
            <label>Organization:</label>
            <input
              type="text"
              placeholder="Enter organization ID"
              onChange={(e) => {
                setOrgId(e.target.value);
                localStorage.setItem('agri_org_id', e.target.value);
              }}
            />
          </div>
        )}
      </section>

      {orgId && (
        <>
          <nav className="productivity-tabs">
            <button
              className={activeTab === 'org' ? 'active' : ''}
              onClick={() => setActiveTab('org')}
            >
              Organization Overview
            </button>
            {orgProductivity && orgProductivity.farms.length > 0 && (
              <button
                className={activeTab === 'farm' ? 'active' : ''}
                onClick={() => setActiveTab('farm')}
              >
                Farm Details
              </button>
            )}
          </nav>

          {activeTab === 'org' && orgProductivity && (
            <section className="org-summary">
              <h2>Organization Summary</h2>
              <div className="org-stats">
                <div className="stat-card">
                  <MapPin size={20} />
                  <div>
                    <div className="stat-value">{orgProductivity.farmCount}</div>
                    <div className="stat-label">Farms</div>
                  </div>
                </div>
                <div className="stat-card">
                  <BarChart3 size={20} />
                  <div>
                    <div className="stat-value">{orgProductivity.fieldCount}</div>
                    <div className="stat-label">Fields</div>
                  </div>
                </div>
                <div className="stat-card">
                  <Leaf size={20} />
                  <div>
                    <div className="stat-value">
                      {orgProductivity.totalAreaHectares?.toFixed(2) ?? 'N/A'}
                    </div>
                    <div className="stat-label">Total Hectares</div>
                  </div>
                </div>
                <div className="stat-card">
                  <Droplets size={20} />
                  <div>
                    <div className="stat-value">
                      {orgProductivity.totalHarvestKg?.toFixed(0) ?? 'N/A'} kg
                    </div>
                    <div className="stat-label">Total Harvest</div>
                  </div>
                </div>
                <div className="stat-card">
                  <PieChart size={20} />
                  <div>
                    <div className="stat-value">
                      {orgProductivity.profitMinor !== null ? `${orgProductivity.profitMinor}` : 'N/A'}
                    </div>
                    <div className="stat-label">Profit (minor units)</div>
                  </div>
                </div>
              </div>

              <h3>Farm Breakdown</h3>
              <div className="farms-list">
                {orgProductivity.farms.map((farm) => (
                  <article key={farm.farmId} className="farm-card">
                    <div className="farm-header">
                      <h4>{farm.farmName}</h4>
                      <button
                        className="btn btn-secondary"
                        onClick={() => {
                          setSelectedFarmId(farm.farmId);
                          setActiveTab('farm');
                        }}
                      >
                        View Details
                      </button>
                    </div>
                    <div className="farm-stats">
                      <span>Fields: {farm.fieldCount}</span>
                      <span>Active Cycles: {farm.activeCropCycles}</span>
                      <span>Completed Cycles: {farm.completedCropCycles}</span>
                      <span>Activities: {farm.activityCount}</span>
                      {farm.totalHarvestKg !== null && (
                        <span>Harvest: {farm.totalHarvestKg.toFixed(0)} kg</span>
                      )}
                      {farm.profitMinor !== null && (
                        <span>Profit: {farm.profitMinor} minor</span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {activeTab === 'farm' && farmProductivity && (
            <section className="farm-details">
              <h2>{farmProductivity.farmName}</h2>
              <div className="farm-stats-grid">
                <div className="stat-card">
                  <Leaf size={20} />
                  <div>
                    <div className="stat-value">{farmProductivity.fieldCount}</div>
                    <div className="stat-label">Fields</div>
                  </div>
                </div>
                <div className="stat-card">
                  <Activity size={20} />
                  <div>
                    <div className="stat-value">{farmProductivity.activeCropCycles}</div>
                    <div className="stat-label">Active Cycles</div>
                  </div>
                </div>
                <div className="stat-card">
                  <CheckCircle size={20} />
                  <div>
                    <div className="stat-value">{farmProductivity.completedCropCycles}</div>
                    <div className="stat-label">Completed Cycles</div>
                  </div>
                </div>
                <div className="stat-card">
                  <Droplets size={20} />
                  <div>
                    <div className="stat-value">
                      {farmProductivity.totalHarvestKg?.toFixed(0) ?? 'N/A'} kg
                    </div>
                    <div className="stat-label">Total Harvest</div>
                  </div>
                </div>
                <div className="stat-card">
                  <Sun size={20} />
                  <div>
                    <div className="stat-value">
                      {farmProductivity.yieldPerHectare?.toFixed(2) ?? 'N/A'}
                    </div>
                    <div className="stat-label">Yield / Hectare</div>
                  </div>
                </div>
                <div className="stat-card">
                  <PieChart size={20} />
                  <div>
                    <div className="stat-value">
                      {farmProductivity.profitPerHectare?.toFixed(2) ?? 'N/A'}
                    </div>
                    <div className="stat-label">Profit / Hectare</div>
                  </div>
                </div>
              </div>

              <h3>Activities by Category</h3>
              <div className="category-list">
                {farmProductivity.activitiesByCategory.map((cat) => (
                  <div key={cat.category} className="category-item">
                    <span>{cat.category}</span>
                    <span>{cat.count}</span>
                  </div>
                ))}
              </div>

              <h3>Recent Activities</h3>
              <div className="activities-list">
                {farmProductivity.recentActivities.map((a) => (
                  <article key={a.id} className="activity-item">
                    <div className="activity-header">
                      <span className={`category-badge ${STATUS_COLORS[a.category] ?? 'text-gray-600'}`}>
                        {a.category}
                      </span>
                      <span>{a.fieldName ?? 'No field'}</span>
                    </div>
                    <p>{a.description}</p>
                    <span className="activity-date">
                      {new Date(a.activityDate).toLocaleDateString()}
                    </span>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}




