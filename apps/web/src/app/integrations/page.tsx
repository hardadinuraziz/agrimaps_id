'use client';

import { useState, useEffect } from 'react';
import {
  Plug,
  Plus,
  Cloud,
  Satellite,
  CreditCard,
  Truck,
  Calculator,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type Integration = {
  id: string;
  organizationId: string;
  type: string;
  provider: string;
  status: string;
  config?: any;
  lastSyncedAt?: string | null;
  createdAt: string;
};

const TYPE_ICONS: Record<string, any> = {
  WEATHER: Cloud,
  SATELLITE: Satellite,
  PAYMENT: CreditCard,
  LOGISTICS: Truck,
  ACCOUNTING: Calculator,
  OTHER: Plug,
};

const STATUS_ICONS: Record<string, any> = {
  CONNECTED: CheckCircle,
  DISCONNECTED: XCircle,
  ERROR: AlertTriangle,
};

const STATUS_COLORS: Record<string, string> = {
  CONNECTED: 'text-green-600',
  DISCONNECTED: 'text-gray-400',
  ERROR: 'text-red-600',
};

const PROVIDER_CATALOG: Record<string, string[]> = {
  WEATHER: ['openweather', 'weatherapi', 'accuweather'],
  SATELLITE: ['sentinel', 'planetscope', 'esri'],
  PAYMENT: ['stripe', 'midtrans', 'xendit'],
  LOGISTICS: ['jne', 'posindonesia', 'siCepat'],
  ACCOUNTING: ['quickbooks', 'xero', 'accurate'],
  OTHER: [],
};

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [syncing, setSyncing] = useState<string | null>(null);

  const loadIntegrations = async () => {
    try {
      setLoading(true);
      const orgId = localStorage.getItem('agri_org_id') ?? 'current';
      const res = await fetch(
        `${API_BASE}/agriculture/integrations?organizationId=${encodeURIComponent(orgId)}`,
        { credentials: 'include' },
      );
      if (!res.ok) throw new Error(`Failed to load integrations: ${res.status}`);
      const data = await res.json();
      setIntegrations((data ?? []) as Integration[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load integrations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIntegrations();
  }, []);

  const createIntegration = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const orgId = localStorage.getItem('agri_org_id') ?? 'current';
    try {
      const res = await fetch(`${API_BASE}/agriculture/integrations`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId: orgId,
          type: formData.get('type'),
          provider: formData.get('provider'),
        }),
      });
      if (!res.ok) throw new Error(`Failed to create: ${res.status}`);
      await loadIntegrations();
      setShowCreateForm(false);
      alert('Integration created successfully');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create integration.');
    }
  };

  const toggleConnection = async (integration: Integration) => {
    const endpoint =
      integration.status === 'CONNECTED' ? 'disconnect' : 'connect';
    try {
      const res = await fetch(
        `${API_BASE}/agriculture/integrations/${integration.id}/${endpoint}`,
        { method: 'POST', credentials: 'include' },
      );
      if (!res.ok) throw new Error('Toggle failed');
      await loadIntegrations();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update connection.');
    }
  };

  const syncIntegration = async (integration: Integration) => {
    setSyncing(integration.id);
    try {
      const res = await fetch(
        `${API_BASE}/agriculture/integrations/${integration.id}/sync`,
        { method: 'POST', credentials: 'include' },
      );
      if (!res.ok) throw new Error('Sync failed');
      await loadIntegrations();
      alert('Integration synced successfully');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to sync integration.');
    } finally {
      setSyncing(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Plug size={24} className="spin" />
        <p className="ml-2">Loading integrations…</p>
      </div>
    );
  }

  return (
    <main className="container mx-auto px-4 py-8">
      <section className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Integrations</h1>
          <p className="text-gray-600 mt-2">
            Connect external services: weather, satellite, payments, logistics
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <Plus size={16} />
          Add Integration
        </button>
      </section>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {integrations.length === 0 ? (
        <div className="bg-gray-50 border rounded-lg p-8 text-center text-gray-500">
          <Plug size={48} className="mx-auto mb-2 opacity-50" />
          <p>No integrations configured. Add one to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {integrations.map((integration) => {
            const TypeIcon = TYPE_ICONS[integration.type] ?? Plug;
            const StatusIcon = STATUS_ICONS[integration.status] ?? XCircle;
            const statusColor =
              STATUS_COLORS[integration.status] ?? 'text-gray-400';
            return (
              <article key={integration.id} className="bg-white border rounded-lg p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                    <TypeIcon size={20} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold">{integration.provider}</h3>
                    <p className="text-xs text-gray-500">
                      {integration.type}
                    </p>
                  </div>
                  <StatusIcon size={18} className={statusColor} />
                </div>

                <div className="text-xs text-gray-500 mb-3">
                  {integration.lastSyncedAt ? (
                    <span>
                      Last synced:{' '}
                      {new Date(integration.lastSyncedAt).toLocaleString()}
                    </span>
                  ) : (
                    <span>Never synced</span>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => toggleConnection(integration)}
                    className={`flex-1 px-3 py-1.5 rounded text-sm font-medium ${
                      integration.status === 'CONNECTED'
                        ? 'bg-red-50 text-red-600 hover:bg-red-100'
                        : 'bg-green-50 text-green-600 hover:bg-green-100'
                    }`}
                  >
                    {integration.status === 'CONNECTED'
                      ? 'Disconnect'
                      : 'Connect'}
                  </button>
                  <button
                    onClick={() => syncIntegration(integration)}
                    disabled={syncing === integration.id}
                    className="px-3 py-1.5 rounded text-sm font-medium bg-gray-50 hover:bg-gray-100 disabled:opacity-50"
                  >
                    <RefreshCw
                      size={14}
                      className={syncing === integration.id ? 'spin' : ''}
                    />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Add Integration</h3>
            <form onSubmit={createIntegration} className="space-y-3">
              <select
                name="type"
                className="w-full px-3 py-2 border rounded-lg"
                required
                onChange={(e) => {
                  const form = e.currentTarget.form;
                  const providerSelect = form?.elements.namedItem(
                    'provider',
                  ) as HTMLSelectElement;
                  if (providerSelect) {
                    providerSelect.innerHTML =
                      '<option value="">Select provider</option>' +
                      (PROVIDER_CATALOG[e.target.value] ?? [])
                        .map(
                          (p) => `<option value="${p}">${p}</option>`,
                        )
                        .join('');
                  }
                }}
              >
                <option value="">Select type</option>
                <option value="WEATHER">Weather</option>
                <option value="SATELLITE">Satellite</option>
                <option value="PAYMENT">Payment</option>
                <option value="LOGISTICS">Logistics</option>
                <option value="ACCOUNTING">Accounting</option>
                <option value="OTHER">Other</option>
              </select>
              <select
                name="provider"
                className="w-full px-3 py-2 border rounded-lg"
                required
              >
                <option value="">Select type first</option>
              </select>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}