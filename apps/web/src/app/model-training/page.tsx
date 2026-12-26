'use client';

import { useEffect, useState } from 'react';
import {
  Activity,
  Plus,
  AlertTriangle,
  RefreshCw,
  CheckCircle,
  Clock,
  BarChart3,
} from 'lucide-react';
import { agricultureApi } from '../agriculture/api';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type ModelVersion = {
  id: string;
  name: string;
  version: string;
  type: string;
  isActive: boolean;
};

type TrainingJob = {
  trainingJobId: string;
  status: string;
  message: string;
  modelVersionId: string;
  estimatedDuration?: string;
};

type Deployment = {
  deploymentId: string;
  status: string;
  environment: string;
  endpointUrl?: string;
  modelVersionId: string;
  deployedAt?: string;
};

export default function ModelTrainingPage() {
  const [models, setModels] = useState<ModelVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'train' | 'deploy' | 'metrics'>('train');
  const [trainForm, setTrainForm] = useState({
    modelVersionId: '',
    features: '',
    labels: '',
    learningRate: '0.01',
    batchSize: '32',
    epochs: '100',
  });
  const [deployForm, setDeployForm] = useState({
    modelVersionId: '',
    environment: 'production' as const,
    endpointUrl: '',
    apiKey: '',
  });
  const [metricsModelId, setMetricsModelId] = useState<string>('');
  const [metricsData, setMetricsData] = useState<any>(null);
  const [trainingResult, setTrainingResult] = useState<TrainingJob | null>(null);
  const [deployResult, setDeployResult] = useState<Deployment | null>(null);
  const [pollInterval, setPollInterval] = useState<ReturnType<typeof setInterval> | null>(null);
  const [pollJobId, setPollJobId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadModels = async () => {
      try {
        setLoading(true);
        const data = await agricultureApi.listModelVersions();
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
  }, []);

  useEffect(() => {
    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [pollInterval]);

  const pollTrainingStatus = (jobId: string) => {
    if (pollInterval) clearInterval(pollInterval);
    setPollJobId(jobId);
    const interval = setInterval(async () => {
      try {
        const status = await agricultureApi.getModelTrainingStatus(jobId);
        if (status.status === 'completed' || status.status === 'failed' || status.status === 'cancelled') {
          clearInterval(interval);
          setPollInterval(null);
          setPollJobId(null);
        }
      } catch {
        // ignore poll errors
      }
    }, 3000);
    setPollInterval(interval);
  };

  const handleStartTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trainForm.modelVersionId) return;

    try {
      const result = await agricultureApi.startModelTraining({
        modelVersionId: trainForm.modelVersionId,
        trainingData: {
          features: trainForm.features ? JSON.parse(trainForm.features) : [],
          labels: trainForm.labels ? JSON.parse(trainForm.labels) : [],
        },
        hyperparameters: {
          learningRate: Number(trainForm.learningRate),
          batchSize: Number(trainForm.batchSize),
          epochs: Number(trainForm.epochs),
        },
      });
      setTrainingResult(result as TrainingJob);
      pollTrainingResult(result.trainingJobId);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to start training.');
    }
  };

  const pollTrainingResult = (jobId: string) => {
    if (pollInterval) clearInterval(pollInterval);
    const interval = setInterval(async () => {
      try {
        const status = await agricultureApi.getModelTrainingStatus(jobId);
        if (status.status === 'completed' || status.status === 'failed' || status.status === 'cancelled') {
          clearInterval(interval);
          setPollInterval(null);
        }
      } catch {
        // ignore
      }
    }, 3000);
    setPollInterval(interval);
  };

  const handleDeploy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deployForm.modelVersionId) return;

    try {
      const result = await agricultureApi.deployModel({
        modelVersionId: deployForm.modelVersionId,
        environment: deployForm.environment,
        endpointUrl: deployForm.endpointUrl || undefined,
        apiKey: deployForm.apiKey || undefined,
      });
      setDeployResult(result as Deployment);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to deploy model.');
    }
  };

  const handleUndeploy = async (deploymentId: string) => {
    if (!confirm('Are you sure you want to undeploy this model?')) return;
    try {
      await agricultureApi.undeployModel(deploymentId);
      setDeployResult(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to undeploy model.');
    }
  };

  const handleLoadMetrics = async (modelVersionId: string) => {
    try {
      setMetricsModelId(modelVersionId);
      const data = await agricultureApi.getModelMetrics(modelVersionId);
      setMetricsData(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to load metrics.');
    }
  };

  if (loading) {
    return (
      <div className="training-empty">
        <RefreshCw size={24} className="spin" />
        <p>Loading model versions…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="training-empty">
        <AlertTriangle size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="model-training-page">
      <section className="training-hero">
        <h1>Model Training</h1>
        <p className="subtitle">Train, deploy, and monitor AI models</p>
        <div className="actions">
          <button
            className={`btn ${activeTab === 'train' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('train')}
          >
            <Activity size={14} /> Train
          </button>
          <button
            className={`btn ${activeTab === 'deploy' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('deploy')}
          >
            <Clock size={14} /> Deploy
          </button>
          <button
            className={`btn ${activeTab === 'metrics' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('metrics')}
          >
            <BarChart3 size={14} /> Metrics
          </button>
        </div>
      </section>

      {models.length === 0 && (
        <div className="bg-gray-50 border rounded-lg p-8 text-center text-gray-500">
          <Activity size={48} className="mx-auto mb-2 opacity-50" />
          <p>No model versions available. Create a model version first.</p>
        </div>
      )}

      {activeTab === 'train' && models.length > 0 && (
        <section className="train-section">
          <h2>Start Training</h2>
          <form onSubmit={handleStartTraining} className="form-grid">
            <div className="form-group">
              <label>Model Version:</label>
              <select
                value={trainForm.modelVersionId}
                onChange={(e) => setTrainForm({ ...trainForm, modelVersionId: e.target.value })}
                required
              >
                <option value="">Select a model version</option>
                {models.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} v{m.version}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Features (JSON array):</label>
              <textarea
                value={trainForm.features}
                onChange={(e) => setTrainForm({ ...trainForm, features: e.target.value })}
                rows={3}
                placeholder='[["ndvi", "rainfall", "temperature"], [...]]'
              />
            </div>
            <div className="form-group">
              <label>Labels (JSON array):</label>
              <textarea
                value={trainForm.labels}
                onChange={(e) => setTrainForm({ ...trainForm, labels: e.target.value })}
                rows={3}
                placeholder='[[0.85], [0.92], ...]'
              />
            </div>
            <div className="form-group">
              <label>Learning Rate:</label>
              <input
                type="number"
                value={trainForm.learningRate}
                onChange={(e) => setTrainForm({ ...trainForm, learningRate: e.target.value })}
                step="0.001"
              />
            </div>
            <div className="form-group">
              <label>Batch Size:</label>
              <input
                type="number"
                value={trainForm.batchSize}
                onChange={(e) => setTrainForm({ ...trainForm, batchSize: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Epochs:</label>
              <input
                type="number"
                value={trainForm.epochs}
                onChange={(e) => setTrainForm({ ...trainForm, epochs: e.target.value })}
              />
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                {pollJobId ? 'Training in progress…' : 'Start Training'}
              </button>
            </div>
          </form>

          {trainingResult && (
            <div className="result-card">
              <h3>Training Job Submitted</h3>
              <p><strong>Job ID:</strong> {trainingResult.trainingJobId}</p>
              <p><strong>Status:</strong> {trainingResult.status}</p>
              <p><strong>Message:</strong> {trainingResult.message}</p>
              <p><strong>Estimated Duration:</strong> {trainingResult.estimatedDuration}</p>
              {pollJobId && (
                <button
                  className="btn btn-secondary btn-small mt-2"
                  onClick={() => { if (pollInterval) clearInterval(pollInterval); setPollInterval(null); setPollJobId(null); }}
                >
                  Stop Polling
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {activeTab === 'deploy' && models.length > 0 && (
        <section className="deploy-section">
          <h2>Deploy Model</h2>
          <form onSubmit={handleDeploy} className="form-grid">
            <div className="form-group">
              <label>Model Version:</label>
              <select
                value={deployForm.modelVersionId}
                onChange={(e) => setDeployForm({ ...deployForm, modelVersionId: e.target.value })}
                required
              >
                <option value="">Select a model version</option>
                {models.filter((m) => m.isActive).map((m) => (
                  <option key={m.id} value={m.id}>{m.name} v{m.version}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Environment:</label>
              <select
                value={deployForm.environment}
                onChange={(e) => setDeployForm({ ...deployForm, environment: e.target.value as any })}
              >
                <option value="development">Development</option>
                <option value="staging">Staging</option>
                <option value="production">Production</option>
              </select>
            </div>
            <div className="form-group">
              <label>Endpoint URL (optional):</label>
              <input
                type="text"
                value={deployForm.endpointUrl}
                onChange={(e) => setDeployForm({ ...deployForm, endpointUrl: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>API Key (optional):</label>
              <input
                type="text"
                value={deployForm.apiKey}
                onChange={(e) => setDeployForm({ ...deployForm, apiKey: e.target.value })}
              />
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">Deploy Model</button>
            </div>
          </form>

          {deployResult && (
            <div className="result-card">
              <h3>Deployment Result</h3>
              <p><strong>Deployment ID:</strong> {deployResult.deploymentId}</p>
              <p><strong>Status:</strong> {deployResult.status}</p>
              <p><strong>Environment:</strong> {deployResult.environment}</p>
              <p><strong>Endpoint:</strong> {deployResult.endpointUrl}</p>
              <p><strong>Deployed At:</strong> {deployResult.deployedAt}</p>
              {deployResult.status === 'deployed' && (
                <button
                  className="btn btn-danger btn-small mt-2"
                  onClick={() => handleUndeploy(deployResult.deploymentId)}
                >
                  Undeploy
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {activeTab === 'metrics' && models.length > 0 && (
        <section className="metrics-section">
          <h2>Model Metrics</h2>
          <div className="form-group">
            <label>Select Model Version:</label>
            <select
              value={metricsModelId}
              onChange={(e) => setMetricsModelId(e.target.value)}
            >
              <option value="">Select a model</option>
              {models.map((m) => (
                <option key={m.id} value={m.id}>{m.name} v{m.version}</option>
              ))}
            </select>
            {metricsModelId && (
              <button
                className="btn btn-secondary btn-small mt-2"
                onClick={() => handleLoadMetrics(metricsModelId)}
              >
                Load Metrics
              </button>
            )}
          </div>

          {metricsData && (
            <div className="result-card">
              <h3>Metrics for Model</h3>
              <p><strong>Total Predictions:</strong> {metricsData.totalPredictions}</p>
              <p><strong>Avg Confidence:</strong> {(metricsData.avgConfidence ?? 0).toFixed(3)}</p>
              <p><strong>Avg Evaluation Score:</strong> {(metricsData.avgEvaluationScore ?? 0).toFixed(3)}</p>
              {metricsData.metrics && Object.keys(metricsData.metrics).length > 0 && (
                <div>
                  <strong>Stored Metrics:</strong>
                  <pre className="text-sm bg-gray-50 p-2 rounded mt-2">{JSON.stringify(metricsData.metrics, null, 2)}</pre>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
}




