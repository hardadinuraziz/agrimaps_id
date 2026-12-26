'use client';

import { useEffect, useState } from 'react';
import {
  Activity,
  Plus,
  Search,
  AlertTriangle,
  Trash2,
  RefreshCw,
  CheckCircle,
  Clock,
} from 'lucide-react';
import { agricultureApi } from '../agriculture/api';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type Prediction = {
  id: string;
  organizationId: string;
  fieldId?: string | null;
  cropCycleId?: string | null;
  type: string;
  status: string;
  confidence?: number | null;
  evaluationScore?: number | null;
  inputData?: any;
  result?: any;
  modelVersionId?: string | null;
  predictedAt?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
};

const PREDICTION_TYPES = [
  { value: 'YIELD_FORECAST', label: 'Yield Forecast' },
  { value: 'DISEASE_RISK', label: 'Disease Risk' },
  { value: 'WATER_REQUIREMENT', label: 'Water Requirement' },
  { value: 'PRICE_FORECAST', label: 'Price Forecast' },
  { value: 'NDVI_ANOMALY', label: 'NDVI Anomaly' },
  { value: 'HARVEST_ESTIMATE', label: 'Harvest Estimate' },
  { value: 'IRRIGATION_RECOMMENDATION', label: 'Irrigation Recommendation' },
  { value: 'FERTILIZER_RECOMMENDATION', label: 'Fertilizer Recommendation' },
];

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  COMPLETED: 'bg-green-100 text-green-800',
  ERROR: 'bg-red-100 text-red-800',
};

export default function AIPredictionsPage() {
  const [orgId, setOrgId] = useState<string>('');
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [type, setType] = useState<string>('');
  const [status, setStatus] = useState<string>('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showEvalForm, setShowEvalForm] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState({
    fieldId: '',
    cropCycleId: '',
    type: 'YIELD_FORECAST' as const,
    inputData: '',
    modelVersionId: '',
    predictedAt: '',
    notes: '',
  });
  const [evalForm, setEvalForm] = useState({
    actualOutcome: '',
    evaluationScore: '',
  });
  const [stats, setStats] = useState<{ total: number; byType: Record<string, number>; byStatus: Record<string, number>; avgConfidence?: number | null; avgEvaluationScore?: number | null } | null>(null);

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

    const loadPredictions = async () => {
      try {
        setLoading(true);
        const data = await agricultureApi.listAIPredictions(
          orgId,
          undefined,
          undefined,
          type || undefined,
          status || undefined,
        );
        if (active) {
          setPredictions((data.predictions ?? []) as Prediction[]);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load predictions.');
          setLoading(false);
        }
      }
    };

    loadPredictions();

    return () => { active = false; };
  }, [orgId, type, status]);

  const loadStats = async () => {
    try {
      const data = await agricultureApi.getAIPredictionStats(orgId);
      setStats(data as any);
    } catch (err) {
      // stats optional
    }
  };

  const handleCreatePrediction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !createForm.type) return;

    try {
      await agricultureApi.createAIPrediction({
        organizationId: orgId,
        fieldId: createForm.fieldId || undefined,
        cropCycleId: createForm.cropCycleId || undefined,
        type: createForm.type,
        inputData: createForm.inputData ? JSON.parse(createForm.inputData) : {},
        modelVersionId: createForm.modelVersionId || undefined,
        predictedAt: createForm.predictedAt || undefined,
        notes: createForm.notes || undefined,
      });
      setShowCreateForm(false);
      setCreateForm({ fieldId: '', cropCycleId: '', type: 'YIELD_FORECAST', inputData: '', modelVersionId: '', predictedAt: '', notes: '' });
      const data = await agricultureApi.listAIPredictions(orgId);
      setPredictions((data.predictions ?? []) as Prediction[]);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create prediction.');
    }
  };

  const handleEvaluate = async (predictionId: string, e: React.FormEvent) => {
    e.preventDefault();
    try {
      await agricultureApi.evaluateAIPrediction(predictionId, {
        actualOutcome: evalForm.actualOutcome ? JSON.parse(evalForm.actualOutcome) : {},
        evaluationScore: Number(evalForm.evaluationScore),
      });
      setShowEvalForm(null);
      const data = await agricultureApi.listAIPredictions(orgId);
      setPredictions((data.predictions ?? []) as Prediction[]);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to evaluate prediction.');
    }
  };

  const handleDelete = async (predictionId: string) => {
    if (!confirm('Are you sure you want to delete this prediction?')) return;
    try {
      await agricultureApi.deleteAIPrediction(predictionId);
      const data = await agricultureApi.listAIPredictions(orgId);
      setPredictions((data.predictions ?? []) as Prediction[]);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete prediction.');
    }
  };

  const formatConfidence = (c: number | null | undefined) => {
    if (c === null || c === undefined) return 'N/A';
    return `${(c * 100).toFixed(1)}%`;
  };

  if (loading) {
    return (
      <div className="predictions-empty">
        <RefreshCw size={24} className="spin" />
        <p>Loading predictions…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="predictions-empty">
        <AlertTriangle size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="ai-predictions-page">
      <section className="predictions-hero">
        <div className="hero-content">
          <h1>AI Predictions</h1>
          <p>Manage AI model predictions and evaluations</p>
        </div>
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
        <div className="page-actions">
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateForm(!showCreateForm)}
          >
            <Plus size={16} /> New Prediction
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => loadStats()}
          >
            <Activity size={16} /> Stats
          </button>
        </div>
      </section>

      {!orgId && (
        <div className="org-picker-note">
          <AlertTriangle size={16} /> Masukkan ID organisasi untuk memulai.
        </div>
      )}

      {orgId && stats && (
        <div className="predictions-stats">
          <div className="stat-card">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Predictions</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.byStatus.COMPLETED || 0}</div>
            <div className="stat-label">Completed</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.avgConfidence?.toFixed(3) ?? 'N/A'}</div>
            <div className="stat-label">Avg Confidence</div>
          </div>
        </div>
      )}

      {orgId && (
        <>
          <section className="filters mb-6 flex gap-3 flex-wrap">
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="px-3 py-2 border rounded-lg"
            >
              <option value="">All Types</option>
              {PREDICTION_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="px-3 py-2 border rounded-lg"
            >
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="COMPLETED">Completed</option>
              <option value="ERROR">Error</option>
            </select>
          </section>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
              <p className="text-red-800">{error}</p>
            </div>
          )}

          {predictions.length === 0 ? (
            <div className="bg-gray-50 border rounded-lg p-8 text-center text-gray-500">
              <Activity size={48} className="mx-auto mb-2 opacity-50" />
              <p>No predictions found. Create your first prediction to get started.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {predictions.map((p) => (
                <article key={p.id} className="bg-white border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-2xl">🤖</span>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[p.status] ?? 'bg-gray-100 text-gray-800'}`}
                    >
                      {p.status}
                    </span>
                  </div>
                  <h3 className="font-semibold text-lg mb-1">
                    {PREDICTION_TYPES.find((t) => t.value === p.type)?.label ?? p.type}
                  </h3>
                  <div className="mb-2">
                    <span className="text-sm text-gray-500 block">Confidence: {formatConfidence(p.confidence)}</span>
                    {p.evaluationScore !== null && p.evaluationScore !== undefined && (
                      <span className="text-sm text-gray-500 block">Evaluation: {p.evaluationScore.toFixed(3)}</span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500 mb-2">
                    Created: {new Date(p.createdAt).toLocaleDateString('id-ID')}
                  </div>
                  <div className="flex gap-2">
                    {p.status === 'COMPLETED' && (
                      <button
                        className="btn btn-secondary btn-small"
                        onClick={() => setShowEvalForm(p.id)}
                      >
                        <CheckCircle size={14} /> Evaluate
                      </button>
                    )}
                    <button
                      className="btn btn-danger btn-small"
                      onClick={() => handleDelete(p.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Create AI Prediction</h3>
            <form onSubmit={handleCreatePrediction} className="space-y-3">
              <div className="form-group">
                <label>Field ID (optional):</label>
                <input
                  type="text"
                  value={createForm.fieldId}
                  onChange={(e) => setCreateForm({ ...createForm, fieldId: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Crop Cycle ID (optional):</label>
                <input
                  type="text"
                  value={createForm.cropCycleId}
                  onChange={(e) => setCreateForm({ ...createForm, cropCycleId: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Type:</label>
                <select
                  value={createForm.type}
                  onChange={(e) => setCreateForm({ ...createForm, type: e.target.value as any })}
                  required
                >
                  {PREDICTION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Input Data (JSON):</label>
                <textarea
                  value={createForm.inputData}
                  onChange={(e) => setCreateForm({ ...createForm, inputData: e.target.value })}
                  rows={3}
                  placeholder='{"ndvi": 0.75, "rainfall": 120}'
                />
              </div>
              <div className="form-group">
                <label>Model Version ID (optional):</label>
                <input
                  type="text"
                  value={createForm.modelVersionId}
                  onChange={(e) => setCreateForm({ ...createForm, modelVersionId: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Predicted At (date):</label>
                <input
                  type="date"
                  value={createForm.predictedAt}
                  onChange={(e) => setCreateForm({ ...createForm, predictedAt: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Notes (optional):</label>
                <textarea
                  value={createForm.notes}
                  onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                  rows={2}
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" className="px-4 py-2 border rounded-lg hover:bg-gray-50" onClick={() => setShowCreateForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEvalForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Evaluate Prediction</h3>
            <form onSubmit={(e) => handleEvaluate(showEvalForm!, e)} className="space-y-3">
              <div className="form-group">
                <label>Actual Outcome (JSON):</label>
                <textarea
                  value={evalForm.actualOutcome}
                  onChange={(e) => setEvalForm({ ...evalForm, actualOutcome: e.target.value })}
                  rows={3}
                  placeholder='{"yield": 5000, "quality": "A"}'
                  required
                />
              </div>
              <div className="form-group">
                <label>Evaluation Score (0-1):</label>
                <input
                  type="number"
                  value={evalForm.evaluationScore}
                  onChange={(e) => setEvalForm({ ...evalForm, evaluationScore: e.target.value })}
                  step="0.01"
                  min="0"
                  max="1"
                  required
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" className="px-4 py-2 border rounded-lg hover:bg-gray-50" onClick={() => setShowEvalForm(null)}>
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">Evaluate</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}




