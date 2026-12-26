'use client';

import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle,
  CloudRain,
  Droplets,
  Leaf,
  Microscope,
  Monitor,
  Sun,
  Thermometer,
  TrendingUp,
  Users,
  Watch,
} from 'lucide-react';
import { agricultureApi } from './api';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type VegetationHealth = {
  fieldId: string;
  fieldName: string;
  healthLevel: string;
  healthScore: number;
  ndvi: number | null;
  trend: string;
  confidence: number;
  limitations: string[];
  explanation: string;
  recommendations: string[];
};

type CropRecommendation = {
  fieldId: string;
  fieldName: string;
  recommendedCrops: Array<{
    cropName: string;
    suitabilityScore: number;
    confidence: string;
    reasoning: string;
  }>;
  limitations: string[];
  explanation: string;
};

type WeatherIntelligence = {
  organizationId: string;
  provider: string;
  currentConditions: {
    temperature: number | null;
    humidity: number | null;
    precipitation: number | null;
    condition: string | null;
  } | null;
  limitations: string[];
  explanation: string;
};

type DiseaseDetection = {
  fieldId: string;
  fieldName: string;
  diseaseRisk: string;
  riskScore: number;
  confidence: number;
  detectedConditions: Array<{ condition: string; likelihood: string }>;
  limitations: string[];
  explanation: string;
  recommendations: string[];
};

type PestDetection = {
  fieldId: string;
  fieldName: string;
  pestRisk: string;
  riskScore: number;
  confidence: number;
  detectedPests: Array<{ pest: string; likelihood: string }>;
  limitations: string[];
  explanation: string;
  recommendations: string[];
};

type IrrigationRecommendation = {
  fieldId: string;
  fieldName: string;
  urgency: string;
  waterRequirementMm: number | null;
  confidence: number;
  soilMoisture: number | null;
  limitations: string[];
  explanation: string;
  recommendations: string[];
};

type DecisionInsight = {
  id: string;
  fieldId: string;
  fieldName: string;
  type: string;
  title: string;
  description: string;
  priority: string;
  confidence: number | null;
  dataSource: string;
  actionRequired: boolean;
  recommendedAction: string;
};

type DecisionCenter = {
  totalInsights: number;
  urgentCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  insights: DecisionInsight[];
  dataSources: string[];
};

export default function AgriculturePage() {
  const [orgId, setOrgId] = useState<string>('');
  const [selectedFieldId, setSelectedFieldId] = useState<string>('');
  const [fields, setFields] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [vegHealth, setVegHealth] = useState<VegetationHealth | null>(null);
  const [cropRec, setCropRec] = useState<CropRecommendation | null>(null);
  const [weather, setWeather] = useState<WeatherIntelligence | null>(null);
  const [disease, setDisease] = useState<DiseaseDetection | null>(null);
  const [pest, setPest] = useState<PestDetection | null>(null);
  const [irrigation, setIrrigation] = useState<IrrigationRecommendation | null>(null);
  const [decisionCenter, setDecisionCenter] = useState<DecisionCenter | null>(null);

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
    fetch(`${API_BASE}/agriculture/vegetation-health/list?organizationId=${encodeURIComponent(orgId)}`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to load vegetation health');
        return r.json();
      })
      .then((data: any) => {
        if (active && data.length > 0) {
          setFields(
            data.map((d: VegetationHealth) => ({ id: d.fieldId, name: d.fieldName })),
          );
          setVegHealth(data[0]);
          setSelectedFieldId(data[0].fieldId);
        }
        if (active) setLoading(false);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load data.');
          setLoading(false);
        }
      });

    return () => { active = false; };
  }, [orgId]);

  const loadFieldDetails = (fieldId: string) => {
    setSelectedFieldId(fieldId);
    let active = true;

    fetch(`${API_BASE}/agriculture/vegetation-health/${fieldId}`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to load vegetation health');
        return r.json();
      })
      .then((data: VegetationHealth) => { if (active) setVegHealth(data); })
      .catch(() => {});

    fetch(`${API_BASE}/agriculture/crop-recommendation`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fieldId }),
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to load crop recommendations');
        return r.json();
      })
      .then((data: CropRecommendation) => { if (active) setCropRec(data); })
      .catch(() => {});

    fetch(`${API_BASE}/agriculture/weather-intelligence/${fieldId}`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to load weather intelligence');
        return r.json();
      })
      .then((data: WeatherIntelligence) => { if (active) setWeather(data); })
      .catch(() => {});

    fetch(`${API_BASE}/agriculture/disease-detection/${fieldId}`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to load disease detection');
        return r.json();
      })
      .then((data: DiseaseDetection) => { if (active) setDisease(data); })
      .catch(() => {});

    fetch(`${API_BASE}/agriculture/pest-detection/${fieldId}`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to load pest detection');
        return r.json();
      })
      .then((data: PestDetection) => { if (active) setPest(data); })
      .catch(() => {});

    fetch(`${API_BASE}/agriculture/irrigation-recommendation/${fieldId}`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to load irrigation recommendation');
        return r.json();
      })
      .then((data: IrrigationRecommendation) => { if (active) setIrrigation(data); })
      .catch(() => {});

    return () => { active = false; };
  };

  useEffect(() => {
    if (selectedFieldId) loadFieldDetails(selectedFieldId);
  }, [selectedFieldId]);

  useEffect(() => {
    if (!orgId) return;
    fetch(`${API_BASE}/agriculture/ai-decision-center?organizationId=${encodeURIComponent(orgId)}`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to load decision center');
        return r.json();
      })
      .then((data: DecisionCenter) => { setDecisionCenter(data); })
      .catch(() => {});
  }, [orgId]);

  const healthColor = (level: string) => {
    switch (level) {
      case 'EXCELLENT': return 'text-green-600';
      case 'GOOD': return 'text-emerald-600';
      case 'FAIR': return 'text-amber-600';
      case 'POOR': return 'text-orange-600';
      case 'CRITICAL': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const riskColor = (level: string) => {
    switch (level) {
      case 'CRITICAL': return 'text-red-600';
      case 'HIGH': return 'text-orange-600';
      case 'MEDIUM': return 'text-amber-600';
      case 'LOW': return 'text-green-600';
      default: return 'text-gray-600';
    }
  };

  const urgencyColor = (level: string) => {
    switch (level) {
      case 'CRITICAL': return 'text-red-600';
      case 'HIGH': return 'text-orange-600';
      case 'MEDIUM': return 'text-amber-600';
      case 'LOW': return 'text-emerald-600';
      case 'NONE': return 'text-green-600';
      default: return 'text-gray-600';
    }
  };

  if (loading) {
    return (
      <main className="agriculture-loading">
        <Monitor size={32} className="spin" />
        <p>Loading Agricultural Intelligence Center…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="agriculture-loading">
        <AlertTriangle size={32} />
        <p>{error}</p>
      </main>
    );
  }

  return (
    <main className="agriculture-page">
      <section className="agriculture-hero">
        <h1>Agricultural Intelligence Center</h1>
        <p className="subtitle">AI-powered insights for crop health, weather, disease, pest, and irrigation management</p>
        {!orgId && (
          <div className="org-picker">
            <label>Organization:</label>
            <input
              type="text"
              placeholder="Enter organization ID"
              onChange={(e) => setOrgId(e.target.value)}
              onBlur={() => localStorage.setItem('agri_org_id', orgId)}
            />
          </div>
        )}
      </section>

      {orgId && fields.length === 0 && (
        <section className="no-fields">
          <Watch size={48} />
          <p>No fields with satellite data found for this organization.</p>
        </section>
      )}

      {orgId && fields.length > 0 && (
        <>
          <section className="field-selector">
            <label>Select Field:</label>
            <select
              value={selectedFieldId}
              onChange={(e) => setSelectedFieldId(e.target.value)}
            >
              <option value="">Choose a field</option>
              {fields.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </section>

          <section className="decision-center">
            <h2>AI Decision Center</h2>
            {decisionCenter && (
              <div className="dc-stats">
                <div className="stat-card urgent">
                  <AlertTriangle size={20} />
                  <div>
                    <div className="stat-value">{decisionCenter.urgentCount}</div>
                    <div className="stat-label">Urgent</div>
                  </div>
                </div>
                <div className="stat-card high">
                  <Activity size={20} />
                  <div>
                    <div className="stat-value">{decisionCenter.highCount}</div>
                    <div className="stat-label">High Priority</div>
                  </div>
                </div>
                <div className="stat-card medium">
                  <Microscope size={20} />
                  <div>
                    <div className="stat-value">{decisionCenter.mediumCount}</div>
                    <div className="stat-label">Medium</div>
                  </div>
                </div>
                <div className="stat-card low">
                  <CheckCircle size={20} />
                  <div>
                    <div className="stat-value">{decisionCenter.lowCount}</div>
                    <div className="stat-label">Low</div>
                  </div>
                </div>
                <div className="stat-card total">
                  <BarChart3 size={20} />
                  <div>
                    <div className="stat-value">{decisionCenter.totalInsights}</div>
                    <div className="stat-label">Total Insights</div>
                  </div>
                </div>
              </div>
            )}
            {decisionCenter && decisionCenter.insights.slice(0, 5).map((insight) => (
              <article key={insight.id} className={`insight-card ${insight.priority.toLowerCase()}`}>
                <h3>{insight.title}</h3>
                <p>{insight.description}</p>
                <div className="insight-meta">
                  <span className={`priority-badge ${insight.priority.toLowerCase()}`}>{insight.priority}</span>
                  <span>Field: {insight.fieldName}</span>
                  <span>Source: {insight.dataSource}</span>
                </div>
                <p className="recommended-action"><strong>Action:</strong> {insight.recommendedAction}</p>
              </article>
            ))}
          </section>

          <section className="field-insights">
            <h2>Field Insights</h2>
            <div className="insights-grid">
              {vegHealth && (
                <article className="insight-card veg-health">
                  <h3><Leaf size={20} /> Vegetation Health</h3>
                  <div className="health-score">
                    <span className={`score-badge ${healthColor(vegHealth.healthLevel)}`}>
                      {vegHealth.healthLevel}
                    </span>
                    <span className="score-value">{vegHealth.healthScore}/100</span>
                  </div>
                  <p>NDVI: {vegHealth.ndvi?.toFixed(4) ?? 'N/A'}</p>
                  <p>Trend: {vegHealth.trend}</p>
                  <p className="explanation">{vegHealth.explanation}</p>
                  {vegHealth.recommendations.length > 0 && (
                    <ul>
                      {vegHealth.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  )}
                </article>
              )}
              {cropRec && (
                <article className="insight-card crop-rec">
                  <h3><Monitor size={20} /> Crop Recommendations</h3>
                  <p>{cropRec.explanation}</p>
                  <div className="crop-list">
                    {cropRec.recommendedCrops.slice(0, 3).map((c, i) => (
                      <div key={i} className="crop-item">
                        <strong>{c.cropName}</strong> - {c.suitabilityScore}/100 ({c.confidence})
                      </div>
                    ))}
                  </div>
                </article>
              )}
              {weather && (
                <article className="insight-card weather">
                  <h3><Sun size={20} /> Weather Intelligence</h3>
                  <p>{weather.explanation}</p>
                  {weather.currentConditions && (
                    <div className="weather-conditions">
                      <span>Temp: {weather.currentConditions.temperature ?? 'N/A'}°C</span>
                      <span>Humidity: {weather.currentConditions.humidity ?? 'N/A'}%</span>
                      <span>Condition: {weather.currentConditions.condition ?? 'N/A'}</span>
                    </div>
                  )}
                  <span>Provider: {weather.provider}</span>
                </article>
              )}
              {disease && (
                <article className="insight-card disease">
                  <h3><Microscope size={20} /> Disease Risk</h3>
                  <div className="risk-score">
                    <span className={`risk-badge ${riskColor(disease.diseaseRisk)}`}>
                      {disease.diseaseRisk}
                    </span>
                    <span className="score-value">{disease.riskScore}/100</span>
                  </div>
                  <p>{disease.explanation}</p>
                  {disease.recommendations.length > 0 && (
                    <ul>
                      {disease.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  )}
                </article>
              )}
              {pest && (
                <article className="insight-card pest">
                  <h3><AlertTriangle size={20} /> Pest Risk</h3>
                  <div className="risk-score">
                    <span className={`risk-badge ${riskColor(pest.pestRisk)}`}>
                      {pest.pestRisk}
                    </span>
                    <span className="score-value">{pest.riskScore}/100</span>
                  </div>
                  <p>{pest.explanation}</p>
                  {pest.recommendations.length > 0 && (
                    <ul>
                      {pest.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  )}
                </article>
              )}
              {irrigation && (
                <article className="insight-card irrigation">
                  <h3><Droplets size={20} /> Irrigation</h3>
                  <div className="urgency-score">
                    <span className={`urgency-badge ${urgencyColor(irrigation.urgency)}`}>
                      {irrigation.urgency}
                    </span>
                    {irrigation.waterRequirementMm !== null && (
                      <span className="water-value">{irrigation.waterRequirementMm}mm</span>
                    )}
                  </div>
                  <p>{irrigation.explanation}</p>
                  {irrigation.recommendations.length > 0 && (
                    <ul>
                      {irrigation.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  )}
                </article>
              )}
            </div>
          </section>
        </>
      )}
    </main>
  );
}




