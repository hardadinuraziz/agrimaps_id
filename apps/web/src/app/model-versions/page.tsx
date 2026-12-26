'use client';

import { useEffect, useState } from 'react';
import {
  Brain,
  Plus,
  Trash2,
  Edit,
  CheckCircle,
  XCircle,
  Activity,
  Calendar,
  BarChart3,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { agricultureApi } from '../agriculture/api';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type ModelVersion = {
  id: string;
  name: string;
  version: string;
  type: string;
  description?: string | null;
  isActive: boolean;
  metrics?: any;
  trainedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

const MODEL_TYPES = [
  { value: 'yield_prediction', label: 'Yield Prediction' },
  { value: 'disease_detection', label: 'Disease Detection' },
  { value: 'irrigation', label: 'Irrigation' },
  { value: 'fertilizer', label: 'Fertilizer' },
  { value: 'ndvi_analysis', label: 'NDVI Analysis' },
  { value: 'price_forecast', label: 'Price Forecast' },
];

export default function ModelVersionsPage() {
  const [models, setModels] = useState<ModelVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [filterActive, setFilterActive] = useState<string>('');
  const [createForm, setCreateForm] = useState({
    name: '',
    version: '',
    type: 'yield_prediction' as const,
    description: '',
    isActive: true,
    metrics: '',
    trainedAt: '',
  });
  const [showMetrics, setShowMetrics] = useState<string | null>(null);
  const [metricsData, setMetricsData] = useState<any>(null);

  useEffect(() => {
    let active = true;

    const loadModels = async () => {
      try {
        setLoading(true);
        const data = await agricultureApi.listModelVersions(
          undefined,
          filterActive !== '' ? filterActive : undefined,
          filterActive !== '' ? filterActive === 'true' : undefined,
        );
        if (active) {
          setModels(data as ModelVersion[]);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load models.');
          setLoading(false);
        }
      }
    };

    loadModels();

    return () => { active = false; };
  }, [filterActive]);

  const handleCreateModel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name || !createForm.version || !createForm.type) return;

    try {
      await agricultureApi.createModelVersion({
        name: createForm.name,
        version: createForm.version,
        type: createForm.type,
        description: createForm.description || undefined,
        isActive: createForm.isActive,
        metrics: createForm.metrics ? JSON.parse(createForm.metrics) : {},
        trainedAt: createForm.trainedAt || undefined,
      });
      setShowCreateForm(false);
      setCreateForm({ name: '', version: '', type: 'yield_prediction', description: '', isActive: true, metrics: '', trainedAt: '' });
      const data = await agricultureApi.listModelVersions();
      setModels(data as ModelVersion[]);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create model version.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this model version?')) return;
    try {
      await agricultureApi.deleteModelVersion(id);
      setModels((prev) => prev.filter((m) => m.id !== id));
      if (showMetrics === id) setShowMetrics(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete model.');
    }
  };

  const handleToggleActive = async (id: string, currentActive: boolean) => {
    try {
      if (currentActive) {
        await agricultureApi.deactivateModelVersion(id);
      } else {
        await agricultureApi.activateModelVersion(id);
      }
      const data = await agricultureApi.listModelVersions();
      setModels(data as ModelVersion[]);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update model status.');
    }
  };

  const loadMetrics = async (modelVersionId: string) => {
    try {
      setShowMetrics(modelVersionId);
      const data = await agricultureApi.getModelMetrics(modelVersionId);
      setMetricsData(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to load metrics.');
    }
  };

  if (loading) {
    return (
      <div className="model-versions-empty">
        <RefreshCw size={24} className="spin" />
        <p>Loading model versions…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="model-versions-empty">
        <AlertTriangle size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="model-versions-page">
      <section className="model-versions-hero">
        <h1>Model Versions</h1>
        <p className="subtitle">Manage AI model versions and deployments</p>
        <div className="actions">
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateForm(!showCreateForm)}
          >
            <Plus size={16} /> Create Model
          </button>
        </div>
      </section>

      <section className="filters">
        <div className="filter-group">
          <label htmlFor="active-filter">Status:</label>
          <select
            id="active-filter"
            value={filterActive}
            onChange={(e) => setFilterActive(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </section>

      {models.length === 0 ? (
        <div className="model-versions-empty">
          <Brain size={48} />
          <p>No model versions found. Create your first model to get started.</p>
        </div>
      ) : (
        <div className="models-list">
          {models.map((model) => (
            <article key={model.id} className={`model-card ${!model.isActive ? 'inactive' : ''}`}>
              <div className="model-header">
                <div className="model-title">
                  <h3>{model.name}</h3>
                  <span className="version-badge">v{model.version}</span>
                  <span className={`status-badge ${model.isActive ? 'active' : 'inactive'}`}>
                    {model.isActive ? (
                      <>
                        <CheckCircle size={14} />
                        Active
                      </>
                    ) : (
                      <>
                        <XCircle size={14} />
                        Inactive
                      </>
                    )}
                  </span>
                </div>
              </div>

              <div className="model-info">
                <span className="type-info">
                  <Brain size={14} />
                  {MODEL_TYPES.find((t) => t.value === model.type)?.label ?? model.type}
                </span>
                {model.trainedAt && (
                  <span className="date-info">
                    <Calendar size={14} />
                    Trained: {new Date(model.trainedAt).toLocaleDateString()}
                  </span>
                )}
                {model.createdAt && (
                  <span className="date-info">
                    <Activity size={14} />
                    Created: {new Date(model.createdAt).toLocaleDateString()}
                  </span>
                )}
              </div>

              {model.description && (
                <p className="model-description">{model.description}</p>
              )}

              {model.metrics && Object.keys(model.metrics).length > 0 && (
                <div className="model-metrics">
                  <h4>Metrics:</h4>
                  <pre>{JSON.stringify(model.metrics, null, 2)}</pre>
                </div>
              )}

              <div className="model-actions">
                <button
                  className="btn btn-secondary"
                  onClick={() => handleToggleActive(model.id, model.isActive)}
                >
                  {model.isActive ? 'Deactivate' : 'Activate'}
                </button>
                <button
                  className="btn btn-secondary btn-small"
                  onClick={() => loadMetrics(model.id)}
                >
                  <BarChart3 size={14} /> Metrics
                </button>
                <button
                  className="btn btn-danger"
                  onClick={() => handleDelete(model.id)}
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {showMetrics && metricsData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Model Metrics</h3>
            <div className="space-y-2">
              <div><span className="font-medium">Total Predictions:</span> {metricsData.totalPredictions}</div>
              <div><span className="font-medium">Avg Confidence:</span> {(metricsData.avgConfidence ?? 0).toFixed(3)}</div>
              <div><span className="font-medium">Avg Evaluation Score:</span> {(metricsData.avgEvaluationScore ?? 0).toFixed(3)}</div>
              {metricsData.metrics && Object.keys(metricsData.metrics).length > 0 && (
                <div>
                  <span className="font-medium block mb-1">Stored Metrics:</span>
                  <pre className="text-xs bg-gray-50 p-2 rounded">{JSON.stringify(metricsData.metrics, null, 2)}</pre>
                </div>
              )}
            </div>
            <button
              className="btn btn-secondary mt-4"
              onClick={() => setShowMetrics(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Create Model Version</h3>
            <form onSubmit={handleCreateModel} className="space-y-3">
              <div className="form-group">
                <label>Name:</label>
                <input
                  type="text"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Version:</label>
                <input
                  type="text"
                  value={createForm.version}
                  onChange={(e) => setCreateForm({ ...createForm, version: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Type:</label>
                <select
                  value={createForm.type}
                  onChange={(e) => setCreateForm({ ...createForm, type: e.target.value as any })}
                  required
                >
                  {MODEL_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Description:</label>
                <textarea
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  rows={2}
                />
              </div>
              <div className="form-group">
                <label>Trained At (date):</label>
                <input
                  type="date"
                  value={createForm.trainedAt}
                  onChange={(e) => setCreateForm({ ...createForm, trainedAt: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Metrics (JSON):</label>
                <textarea
                  value={createForm.metrics}
                  onChange={(e) => setCreateForm({ ...createForm, metrics: e.target.value })}
                  rows={3}
                  placeholder='{"accuracy": 0.95}'
                />
              </div>
              <div className="form-group">
                <label>Is Active:</label>
                <select
                  value={String(createForm.isActive)}
                  onChange={(e) => setCreateForm({ ...createForm, isActive: e.target.value === 'true' })}
                >
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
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
    </main>
  );
}




