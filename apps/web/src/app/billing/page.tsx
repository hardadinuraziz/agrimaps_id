'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle, Clock, CreditCard, FileText, RefreshCw } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type Subscription = {
  id: string;
  plan: string;
  status: string;
  features: string[];
  nextBillingDate: string;
  amount?: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
  organizationId?: string;
  userId?: string;
};

type FeatureAccess = {
  userId?: string;
  organizationId?: string;
  feature: string;
  plan: string;
  status: string;
  allowed: boolean;
  requiredPlan: string;
  message: string;
};

export default function BillingPage() {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [featureChecks, setFeatureChecks] = useState<FeatureAccess[]>([]);

  const KEY_FEATURES = [
    'farms.max_count',
    'fields.max_count',
    'gis.basic',
    'gis.advanced',
    'satellite.imagery',
    'satellite.processing_quota',
    'ndvi.analytics',
    'ai.recommendations',
    'reports.advanced',
    'api.access',
  ];

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/billing/subscription`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Gagal memuat langganan: ${r.status}`);
        return (await r.json()) as Subscription;
      })
      .then((sub) => {
        if (active) {
          setSubscription(sub);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat langganan.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const STATUS_LABELS: Record<string, string> = {
    ACTIVE: 'Aktif',
    TRIAL: 'Coba Gratis',
    PAST_DUE: 'Tertunggak',
    CANCELLED: 'Dibatalkan',
    EXPIRED: 'Kadaluarsa',
    SUSPENDED: 'Disediakan',
    PENDING: 'Menunggu Pembayaran',
  };

  const STATUS_COLORS: Record<string, string> = {
    ACTIVE: 'var(--green-dark)',
    TRIAL: '#b45309',
    PAST_DUE: '#dc2626',
    CANCELLED: '#6b7280',
    EXPIRED: '#6b7280',
    SUSPENDED: '#6b7280',
    PENDING: '#b45309',
  };

  if (loading) {
    return (
      <div className="billing-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat langganan…</p>
      </div>
    );
  }

  if (error || !subscription) {
    return (
      <div className="billing-empty">
        <AlertTriangle size={24} />
        <p>{error || 'Langganan tidak ditemukan.'}</p>
      </div>
    );
  }

  return (
    <main className="billing-page">
      <section className="billing-hero">
        <div className="billing-plan-card">
          <div className="billing-plan-badge">
            {subscription.status === 'FREE' ? 'GRATIS' : 'BERBAYAR'}
          </div>
          <h2>{subscription.plan}</h2>
          <p className="billing-plan-desc">
            Paket langganan untuk {subscription.organizationId ? 'organisasi' : 'akun individu'} Anda.
          </p>
          <div className="billing-status-chip" style={{ color: STATUS_COLORS[subscription.status] ?? '#6b7280' }}>
            <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', backgroundColor: STATUS_COLORS[subscription.status] ?? '#6b7280', marginRight: 6 }}></span>
            {STATUS_LABELS[subscription.status] ?? subscription.status}
          </div>
          <div className="billing-next-billing">
            <Clock size={14} />
            <span>Pembayaran berikutnya: {new Date(subscription.nextBillingDate).toLocaleDateString('id-ID')}</span>
          </div>
        </div>
      </section>

      <section className="billing-features">
        <h3>Fitur yang Tersedia</h3>
        <div className="billing-feature-grid">
          {subscription.features.map((feature) => (
            <div key={feature} className="billing-feature-item">
              <CheckCircle size={14} className="billing-feature-icon" />
              <span>{feature}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="billing-actions">
        <h3>Tindakan Langganan</h3>
        <div className="billing-action-grid">
          <a href="/billing/plans" className="billing-btn billing-btn-primary">
            <CreditCard size={16} />
            Lihat Paket & Upgrade
          </a>
          <a href="/billing/checkout" className="billing-btn billing-btn-secondary">
            Checkout Pembayaran
          </a>
          <a href="/billing/invoices" className="billing-btn billing-btn-secondary">
            <FileText size={16} />
            Lihat Faktur
          </a>
        </div>
      </section>
    </main>
  );
}
