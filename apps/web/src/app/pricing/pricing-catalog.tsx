'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Leaf,
  LoaderCircle,
  Mail,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type BillingInterval = 'MONTHLY' | 'YEARLY';

type CatalogPrice = {
  id: string;
  currency: string;
  interval: BillingInterval;
  amount: number;
  status: string;
  priceType: string;
};

type CatalogPlan = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  billingUnit: 'per_user' | 'per_organization';
  isActive: boolean;
  features: string[];
  limits: Record<string, number>;
  prices: CatalogPrice[];
};

type CatalogFeature = { key: string; name: string; category: string };

type Catalog = {
  plans: CatalogPlan[];
  features: CatalogFeature[];
  addOns: Array<{ key: string; name: string }>;
};

const CURRENCY_LOCALE: Record<string, string> = { IDR: 'id-ID', USD: 'en-US' };

function money(amountMinor: number, currency: string): string {
  try {
    return new Intl.NumberFormat(CURRENCY_LOCALE[currency] ?? 'id-ID', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amountMinor / 100);
  } catch {
    return `${currency} ${(amountMinor / 100).toFixed(0)}`;
  }
}

function publishedPrice(
  plan: CatalogPlan,
  interval: BillingInterval,
  currency: string,
): CatalogPrice | undefined {
  return plan.prices.find(
    (p) =>
      p.interval === interval &&
      p.currency === currency &&
      p.status === 'PUBLISHED' &&
      p.priceType === 'STANDARD',
  );
}

const LIMIT_LABELS: Record<string, string> = {
  maxUsers: 'Pengguna',
  maxFarms: 'Lahan',
  maxFields: 'Bidang',
  maxOrganizations: 'Organisasi',
  storageGb: 'Penyimpanan (GB)',
  aiCreditsMonthly: 'Kredit AI / bulan',
  satelliteProcessingHa: 'Proses satelit (ha)',
  bankAccounts: 'Rekening bank',
};

export default function PricingCatalog() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [interval, setInterval] = useState<BillingInterval>('MONTHLY');
  const [currency, setCurrency] = useState('IDR');

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/pricing/catalog`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Pricing API returned ${response.status}.`);
        }
        return (await response.json()) as Catalog;
      })
      .then((result) => {
        if (active) setCatalog(result);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error ? cause.message : 'Paket tidak dapat dimuat.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const featureName = useMemo(() => {
    const map = new Map<string, string>();
    for (const feature of catalog?.features ?? []) {
      map.set(feature.key, feature.name);
    }
    return map;
  }, [catalog]);

  return (
    <main className="pricing-page">
      <header className="pricing-header">
        <Link href="/" className="pricing-brand">
          <span className="pricing-brand-mark">
            <Leaf size={18} />
          </span>{' '}
          AgriMap AI
        </Link>
        <Link href="/" className="pricing-back">
          <ArrowLeft size={15} /> Kembali ke dashboard
        </Link>
      </header>

      <section className="pricing-hero">
        <span className="pricing-kicker">PAKET BERDASARKAN KEBUTUHAN</span>
        <h1>
          Kelola lahan dengan
          <br />
          <span>kejelasan dan skala.</span>
        </h1>
        <p>Mulai sebagai individu, lalu perluas ke operasi korporasi.</p>
      </section>

      <div className="pricing-toolbar">
        <div className="pricing-toggle" role="group" aria-label="Interval tagihan">
          <button
            type="button"
            className={interval === 'MONTHLY' ? 'active' : ''}
            onClick={() => setInterval('MONTHLY')}
          >
            Bulanan
          </button>
          <button
            type="button"
            className={interval === 'YEARLY' ? 'active' : ''}
            onClick={() => setInterval('YEARLY')}
          >
            Tahunan
          </button>
        </div>
        <div className="pricing-toggle" role="group" aria-label="Mata uang">
          {['IDR', 'USD'].map((c) => (
            <button
              key={c}
              type="button"
              className={currency === c ? 'active' : ''}
              onClick={() => setCurrency(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="pricing-loading">
          <LoaderCircle size={18} className="spin" /> Memuat paket dari database…
        </div>
      ) : error && !catalog ? (
        <div className="pricing-error" role="alert">
          {error}
          <p>Jalankan API terbaru di 127.0.0.1:3000, lalu muat ulang halaman.</p>
        </div>
      ) : (
        <section className="pricing-grid" aria-label="Paket langganan">
          {(catalog?.plans ?? []).map((plan) => {
            const price = publishedPrice(plan, interval, currency);
            const monthly = publishedPrice(plan, 'MONTHLY', currency);
            const yearly = publishedPrice(plan, 'YEARLY', currency);
            const isEnterprise =
              plan.billingUnit === 'per_organization' || plan.key === 'ENTERPRISE';

            // Never display unpublished plans: skip a plan with no published
            // price for the active interval/currency unless it is enterprise
            // (which shows a contact option instead).
            if (!price && !isEnterprise) return null;

            const discount =
              interval === 'YEARLY' && monthly && yearly
                ? Math.round(
                    (1 - yearly.amount / (monthly.amount * 12)) * 10000,
                  ) / 100
                : 0;

            const limits = Object.entries(plan.limits ?? {}).filter(
              ([, value]) => typeof value === 'number' && value > 0,
            );
            const planFeatures = Array.isArray(plan.features) ? plan.features : [];

            return (
              <article
                key={plan.id}
                className={`pricing-card ${plan.key === 'PRO' ? 'pricing-card-featured' : ''}`}
              >
                <span className="pricing-plan-label">{plan.key}</span>
                <h2>{plan.name}</h2>
                <p className="pricing-description">
                  {plan.description ?? 'Paket langganan AgriMap AI.'}
                </p>

                {price ? (
                  <>
                    <div className="pricing-price">
                      {money(price.amount, price.currency)}
                      <small>
                        /{plan.billingUnit === 'per_organization' ? 'org' : 'pengguna'}/
                        {interval === 'YEARLY' ? 'thn' : 'bln'}
                      </small>
                    </div>
                    <p className="pricing-unit">
                      Mata uang {price.currency}
                      {discount > 0 ? ` · hemat ${discount}% bila tahunan` : ''}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="pricing-price pricing-price-contact">
                      Harga kustom
                    </div>
                    <p className="pricing-unit">
                      Penawaran khusus untuk kebutuhan korporasi.
                    </p>
                  </>
                )}

                <div className="pricing-rule" />

                <ul>
                  {planFeatures.slice(0, 8).map((key) => (
                    <li key={key}>
                      <Check size={15} />
                      {featureName.get(key) ?? key}
                    </li>
                  ))}
                </ul>

                {limits.length > 0 ? (
                  <div className="pricing-limits">
                    {limits.slice(0, 6).map(([key, value]) => (
                      <span key={key} className="pricing-limit-chip">
                        {LIMIT_LABELS[key] ?? key}: {value}
                      </span>
                    ))}
                  </div>
                ) : null}

                {isEnterprise ? (
                  <a
                    href={`mailto:sales@agrimap.ai?subject=${encodeURIComponent(
                      `Permintaan penawaran ${plan.name}`,
                    )}`}
                    className="pricing-cta pricing-cta-secondary"
                  >
                    <Mail size={15} /> Hubungi sales
                  </a>
                ) : (
                  <Link
                    href={`/billing/checkout?plan=${plan.key}`}
                    className="pricing-cta"
                  >
                    Pilih paket <ArrowUpRight size={15} />
                  </Link>
                )}
              </article>
            );
          })}
        </section>
      )}

      {catalog && (catalog.plans ?? []).length === 0 ? (
        <div className="pricing-error">Belum ada paket aktif yang dipublikasikan.</div>
      ) : null}

      <section className="pricing-roadmap">
        <div>
          <span className="pricing-kicker">KETERSEDIAAN FITUR</span>
          <h2>Harga dikelola dari database.</h2>
        </div>
        <p>
          Seluruh paket, harga, fitur, dan kuota pada halaman ini bersumber dari
          katalog harga terpublikasi di database. Paket atau harga yang belum
          diterbitkan tidak ditampilkan di sini.
        </p>
      </section>

      <footer className="pricing-footer">
        AgriMap AI <span>·</span> Harga dapat berubah setelah diterbitkan ulang oleh
        administrator.
      </footer>
    </main>
  );
}