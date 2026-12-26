'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Leaf, ShieldCheck } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type Plan = {
  plan: string;
  name: string;
  price: number;
  currency: string;
  billingCycle: string;
  billingUnit: string;
  description: string;
  features: string[];
  maxFieldPlots?: number;
  areaPricing?: {
    includedHectares: number;
    additionalHectaresPerStep: number;
    surchargePerStep: number;
  };
};

const CURRENCY_LABELS: Record<string, string> = {
  IDR: 'Rupiah Indonesia (Rp)',
  USD: 'US Dollar ($)',
};

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/billing/plans`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Gagal memuat paket: ${r.status}`);
        return (await r.json()) as Plan[];
      })
      .then((result) => {
        if (active) {
          setPlans(result);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Paket tidak dapat dimuat.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="billing-empty">
        <p>Memuat paket…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="billing-empty">
        <p>{error}</p>
      </div>
    );
  }

  const PRICE_FORMAT = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  });

  return (
    <main className="billing-page">
      <section className="billing-plans-hero">
        <h1>Pilih Paket Langganan</h1>
        <p>Bandingkan paket dan pilih yang sesuai dengan kebutuhan lahan Anda.</p>
      </section>

      <section className="billing-plans-grid">
        {plans.map((plan) => {
          const isFree = plan.plan === 'FREE';
          const isPro = plan.plan === 'PRO';
          const isEnterprise = plan.plan === 'ENTERPRISE';

          return (
            <article key={plan.plan} className={`billing-plan-card ${isPro ? 'billing-plan-featured' : ''}`}>
              <div className="billing-plan-badge">
                {isFree ? 'GRATIS' : isPro ? 'INDIVIDU' : 'KORPORASI'}
              </div>
              <h2>{plan.name}</h2>
              <p className="billing-plan-desc">{plan.description}</p>
              <div className="billing-plan-price">
                {plan.price === 0 ? 'Gratis' : PRICE_FORMAT.format(plan.price)}
                <small>/{plan.billingUnit === 'per_organization' ? 'organisasi/bulan' : 'pengguna/bulan'}</small>
              </div>
              <ul className="billing-plan-features">
                {plan.features.map((feature) => (
                  <li key={feature} className="billing-plan-feature-item">
                    <ShieldCheck size={14} className="billing-plan-feature-icon" />
                    {feature}
                  </li>
                ))}
              </ul>
              {plan.maxFieldPlots !== undefined && (
                <p className="billing-plan-limit">Maksimal bidang: {plan.maxFieldPlots.toLocaleString('id-ID')}</p>
              )}
              <Link href={`/billing/checkout?plan=${plan.plan}`} className="billing-btn billing-btn-primary">
                Pilih Paket <ArrowRight size={14} />
              </Link>
            </article>
          );
        })}
      </section>
    </main>
  );
}

import Link from 'next/link';
