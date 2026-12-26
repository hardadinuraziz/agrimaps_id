'use client';

import { useEffect, useState } from 'react';
import {
  Satellite,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  BarChart3,
  MapPin,
  Calendar,
  CheckCircle,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type NDVITrend = {
  fieldId: string;
  fieldName: string;
  observations: Array<{
    id: string;
    captureDate: string;
    ndvi: number;
    evi?: number;
    cloudCover?: number;
    source: string;
    observationType: string;
  }>;
  trend: 'improving' | 'stable' | 'declining';
  avgNDVI: number;
  minNDVI: number;
  maxNDVI: number;
};

type FarmSummary = {
  fields: Array<{
    fieldId: string;
    fieldName: string;
    latestNDVI: number | null;
    latestDate: string | null;
    observationCount: number;
    avgNDVI: number | null;
  }>;
  totalFields: number;
  fieldsWithData: number;
};

type Anomaly = {
  fieldId: string;
  fieldName: string;
  observationId: string;
  captureDate: string;
  ndvi: number;
  baselineNDVI: number;
  deviation: number;
  severity: 'low' | 'medium' | 'high';
  type: 'vegetation_stress' | 'vegetation_boost';
};

const TREND_ICONS: Record<string, any> = {
  improving: TrendingUp,
  stable: Minus,
  declining: TrendingDown,
};

const SEVERITY_COLORS: Record<string, string> = {
  low: 'severity-low',
  medium: 'severity-medium',
  high: 'severity-high',
};

export default function SatelliteAnalyticsPage() {
  const [farmSummary, setFarmSummary] = useState<FarmSummary | null>(null);
  const [selectedFieldId, setSelectedFieldId] = useState<string>('');
  const [ndviTrend, setNdviTrend] = useState<NDVITrend | null>(null);
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orgId, setOrgId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'overview' | 'trends' | 'anomalies'>('overview');

  useEffect(() => {
    let active = true;

    const storedOrg = localStorage.getItem('agri_org_id');
    if (storedOrg) setOrgId(storedOrg);

    if (!orgId) {
      setLoading(false);
      return;
    }

    fetch(`${API_BASE}/agriculture/satellite-analytics/farm-summary?organizationId=${encodeURIComponent(orgId)}`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Failed to load satellite data: ${r.status}`);
        return await r.json();
      })
      .then((data) => {
        if (active) {
          setFarmSummary(data as FarmSummary);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load satellite data.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [orgId]);

  useEffect(() => {
    if (!selectedFieldId || !orgId) return;

    let active = true;

    fetch(`${API_BASE}/agriculture/satellite-analytics/ndvi-trend/${selectedFieldId}?days=90`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Failed to load NDVI trend: ${r.status}`);
        return await r.json();
      })
      .then((data) => {
        if (active) setNdviTrend(data as NDVITrend);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load NDVI trend.');
      });

    return () => {
      active = false;
    };
  }, [selectedFieldId, orgId]);

  useEffect(() => {
    if (!orgId) return;

    let active = true;

    fetch(`${API_BASE}/agriculture/satellite-analytics/ndvi-anomalies?organizationId=${encodeURIComponent(orgId)}`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Failed to load anomalies: ${r.status}`);
        return await r.json();
      })
      .then((data) => {
        if (active) setAnomalies((data as { anomalies: Anomaly[] }).anomalies);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load anomalies.');
      });

    return () => {
      active = false;
    };
  }, [orgId]);

  if (loading) {
    return (
      <div className="satellite-analytics-empty">
        <Satellite size={24} className="spin" />
        <p>Loading satellite analytics…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="satellite-analytics-empty">
        <AlertTriangle size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="satellite-analytics-page">
      <section className="satellite-analytics-hero">
        <h1>Satellite Analytics</h1>
        <p className="subtitle">Monitor vegetation health and field conditions</p>
      </section>

      <nav className="analytics-tabs">
        <button
          className={activeTab === 'overview' ? 'active' : ''}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={activeTab === 'trends' ? 'active' : ''}
          onClick={() => setActiveTab('trends')}
        >
          NDVI Trends
        </button>
        <button
          className={activeTab === 'anomalies' ? 'active' : ''}
          onClick={() => setActiveTab('anomalies')}
        >
          Anomalies ({anomalies.length})
        </button>
      </nav>

      {activeTab === 'overview' && farmSummary && (
        <section className="overview-stats">
          <div className="stat-card">
            <MapPin size={24} />
            <h3>Total Fields</h3>
            <p className="stat-value">{farmSummary.totalFields}</p>
          </div>
          <div className="stat-card">
            <Satellite size={24} />
            <h3>Fields with Data</h3>
            <p className="stat-value">{farmSummary.fieldsWithData}</p>
          </div>
          <div className="stat-card">
            <BarChart3 size={24} />
            <h3>Avg NDVI</h3>
            <p className="stat-value">
              {farmSummary.fields.reduce((sum, f) => sum + (f.avgNDVI ?? 0), 0) /
                farmSummary.fieldsWithData || 0}
            </p>
          </div>
        </section>
      )}

      {activeTab === 'overview' && farmSummary && (
        <section className="fields-list">
          <h2>Field Overview</h2>
          <div className="fields-grid">
            {farmSummary.fields.map((field) => (
              <article key={field.fieldId} className="field-card">
                <h3>{field.fieldName}</h3>
                <div className="field-stats">
                  <span className="ndvi-value">
                    Latest NDVI: {field.latestNDVI?.toFixed(4) ?? 'N/A'}
                  </span>
                  <span className="observation-count">
                    {field.observationCount} observations
                  </span>
                  {field.latestDate && (
                    <span className="date-info">
                      <Calendar size={14} />
                      {new Date(field.latestDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setSelectedFieldId(field.fieldId);
                    setActiveTab('trends');
                  }}
                >
                  View Trend
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'trends' && (
        <section className="ndvi-trend-section">
          <div className="field-selector">
            <label htmlFor="field-select">Select Field:</label>
            <select
              id="field-select"
              value={selectedFieldId}
              onChange={(e) => setSelectedFieldId(e.target.value)}
            >
              <option value="">Choose a field</option>
              {farmSummary?.fields.map((f) => (
                <option key={f.fieldId} value={f.fieldId}>
                  {f.fieldName}
                </option>
              ))}
            </select>
          </div>

          {ndviTrend && (
            <div className="trend-details">
              <div className="trend-header">
                <h2>{ndviTrend.fieldName}</h2>
                <span className={`trend-badge trend-${ndviTrend.trend}`}>
                  {(() => {
                    const Icon = TREND_ICONS[ndviTrend.trend] ?? Minus;
                    return <Icon size={16} />;
                  })()}
                  {ndviTrend.trend}
                </span>
              </div>

              <div className="trend-stats">
                <div className="stat-item">
                  <span>Average NDVI</span>
                  <strong>{ndviTrend.avgNDVI.toFixed(4)}</strong>
                </div>
                <div className="stat-item">
                  <span>Min NDVI</span>
                  <strong>{ndviTrend.minNDVI.toFixed(4)}</strong>
                </div>
                <div className="stat-item">
                  <span>Max NDVI</span>
                  <strong>{ndviTrend.maxNDVI.toFixed(4)}</strong>
                </div>
                <div className="stat-item">
                  <span>Observations</span>
                  <strong>{ndviTrend.observations.length}</strong>
                </div>
              </div>

              <div className="observations-list">
                <h3>Recent Observations</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>NDVI</th>
                      <th>EVI</th>
                      <th>Cloud Cover</th>
                      <th>Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ndviTrend.observations.slice(-10).map((obs) => (
                      <tr key={obs.id}>
                        <td>{new Date(obs.captureDate).toLocaleDateString()}</td>
                        <td>{obs.ndvi.toFixed(4)}</td>
                        <td>{obs.evi?.toFixed(4) ?? '—'}</td>
                        <td>{obs.cloudCover ? `${obs.cloudCover}%` : '—'}</td>
                        <td>{obs.source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {activeTab === 'anomalies' && (
        <section className="anomalies-section">
          <h2>Detected Anomalies</h2>
          {anomalies.length === 0 ? (
            <div className="no-anomalies">
              <CheckCircle size={48} />
              <p>No anomalies detected. Vegetation indices are within normal range.</p>
            </div>
          ) : (
            <div className="anomalies-list">
              {anomalies.map((anomaly) => (
                <article key={anomaly.observationId} className="anomaly-card">
                  <div className="anomaly-header">
                    <h3>{anomaly.fieldName}</h3>
                    <span className={`severity-badge ${SEVERITY_COLORS[anomaly.severity]}`}>
                      {anomaly.severity.toUpperCase()}
                    </span>
                  </div>
                  <div className="anomaly-details">
                    <span className="ndvi-current">
                      NDVI: {anomaly.ndvi.toFixed(4)}
                    </span>
                    <span className="ndvi-baseline">
                      Baseline: {anomaly.baselineNDVI.toFixed(4)}
                    </span>
                    <span className={`deviation ${anomaly.deviation > 0 ? 'positive' : 'negative'}`}>
                      Deviation: {anomaly.deviation > 0 ? '+' : ''}{anomaly.deviation.toFixed(4)}
                    </span>
                    <span className="anomaly-type">
                      Type: {anomaly.type.replace(/_/g, ' ')}
                    </span>
                    <span className="date-info">
                      <Calendar size={14} />
                      {new Date(anomaly.captureDate).toLocaleDateString()}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}