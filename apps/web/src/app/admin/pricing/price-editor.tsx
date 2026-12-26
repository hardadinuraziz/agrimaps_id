'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  BadgeCheck,
  CalendarClock,
  LoaderCircle,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import {
  ApiError,
  formatMoney,
  pricingApi,
  toMinorUnits,
  type AnnualDiscount,
  type BillingInterval,
  type Plan,
  type PlanPrice,
  type PriceStatus,
} from './api';

const CURRENCIES = ['IDR', 'USD', 'SGD'];

type Props = {
  plan: Plan;
  onChanged: () => void;
};

export default function PriceEditor({ plan, onChanged }: Props) {
  const [prices, setPrices] = useState<PlanPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmPublishId, setConfirmPublishId] = useState<string | null>(null);

  const [interval, setInterval] = useState<BillingInterval>('MONTHLY');
  const [currency, setCurrency] = useState('IDR');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState<PriceStatus>('DRAFT');
  const [effectiveDate, setEffectiveDate] = useState('');
  const [expirationDate, setExpirationDate] = useState('');

  const [discount, setDiscount] = useState<AnnualDiscount | null>(null);

  // Enterprise custom pricing
  const [orgId, setOrgId] = useState('');
  const [customAmount, setCustomAmount] = useState('');

  const loadPrices = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await pricingApi.listPrices(plan.id);
      setPrices(rows);
      const discountCurrency = rows[0]?.currency ?? 'IDR';
      try {
        setDiscount(
          await pricingApi.getAnnualDiscount(plan.id, discountCurrency),
        );
      } catch {
        setDiscount(null);
      }
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal memuat harga.');
    } finally {
      setLoading(false);
    }
  }, [plan.id]);

  useEffect(() => {
    void loadPrices();
  }, [loadPrices]);

  function resetForm() {
    setAmount('');
    setEffectiveDate('');
    setExpirationDate('');
    setStatus('DRAFT');
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');

    const minor = toMinorUnits(amount);
    if (minor === null) {
      setError('Masukkan jumlah harga yang valid (angka non-negatif).');
      return;
    }

    setBusy(true);
    try {
      if (interval === 'YEARLY') {
        const result = await pricingApi.createAnnualPrice(plan.id, {
          currency: currency.toUpperCase(),
          amountMinor: minor,
          status,
          ...(effectiveDate ? { effectiveDate } : {}),
          ...(expirationDate ? { expirationDate } : {}),
        });
        setNotice(
          result.discount
            ? `Harga tahunan dibuat. Diskon efektif ${result.discount.discountPercent}% (hemat ${formatMoney(result.discount.savingsMinor, result.discount.currency)}/tahun).`
            : 'Harga tahunan dibuat.',
        );
      } else {
        await pricingApi.createPrice({
          planId: plan.id,
          currency: currency.toUpperCase(),
          interval,
          amountMinor: minor,
          status,
          ...(effectiveDate ? { effectiveDate } : {}),
          ...(expirationDate ? { expirationDate } : {}),
        });
        setNotice('Harga bulanan (draft) dibuat.');
      }
      resetForm();
      await loadPrices();
      onChanged();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal membuat harga.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateCustom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!orgId.trim()) {
      setError('ID organisasi wajib untuk harga enterprise custom.');
      return;
    }
    const minor = toMinorUnits(customAmount);
    if (minor === null) {
      setError('Masukkan jumlah harga enterprise yang valid.');
      return;
    }
    setBusy(true);
    try {
      await pricingApi.createPrice({
        planId: plan.id,
        currency: currency.toUpperCase(),
        interval,
        amountMinor: minor,
        priceType: 'CUSTOM',
        status: 'PUBLISHED',
        organizationId: orgId.trim(),
      });
      setNotice(`Harga enterprise custom untuk ${orgId.trim()} diterbitkan.`);
      setOrgId('');
      setCustomAmount('');
      await loadPrices();
      onChanged();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal membuat harga custom.');
    } finally {
      setBusy(false);
    }
  }

  async function handlePublish(id: string) {
    if (confirmPublishId !== id) {
      setConfirmPublishId(id);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await pricingApi.publishPrice(id);
      setNotice('Harga diterbitkan. Versi sebelumnya diarsipkan.');
      setConfirmPublishId(null);
      await loadPrices();
      onChanged();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal menerbitkan harga.');
    } finally {
      setBusy(false);
    }
  }

  async function handleArchive(id: string) {
    setBusy(true);
    setError('');
    try {
      await pricingApi.archivePrice(id);
      setNotice('Harga diarsipkan.');
      await loadPrices();
      onChanged();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal mengarsipkan harga.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-card">
      <div className="admin-card-head">
        <h2>Harga &amp; Diskon</h2>
        <span className="admin-hint">Versi · tanggal efektif · publikasi</span>
      </div>

      {error ? (
        <p className="admin-alert admin-alert-error" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="admin-alert admin-alert-ok" role="status">
          {notice}
        </p>
      ) : null}

      {discount ? (
        <div className="admin-discount">
          <BadgeCheck size={16} />
          <div>
            <strong>Diskon tahunan {discount.discountPercent}%</strong>
            <span>
              Bayar tahunan {formatMoney(discount.yearlyMinor, discount.currency)}
              {' '}vs 12× bulanan {formatMoney(discount.twelveMonthMinor, discount.currency)}
              {' '}· hemat {formatMoney(discount.savingsMinor, discount.currency)}
            </span>
          </div>
        </div>
      ) : null}

      <form className="admin-form" onSubmit={handleCreate}>
        <div className="admin-form-row">
          <label>
            Interval
            <select
              value={interval}
              onChange={(e) => setInterval(e.target.value as BillingInterval)}
            >
              <option value="MONTHLY">Bulanan</option>
              <option value="YEARLY">Tahunan</option>
            </select>
          </label>
          <label>
            Mata uang
            <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label>
            Jumlah (mata uang utama)
            <input
              type="number"
              min="0"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="99000"
            />
          </label>
          <label>
            Status
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as PriceStatus)}
            >
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Terbitkan</option>
            </select>
          </label>
        </div>
        <div className="admin-form-row">
          <label>
            Tanggal efektif (opsional)
            <input
              type="date"
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
            />
          </label>
          <label>
            Masa berlaku / kampanye (opsional)
            <input
              type="date"
              value={expirationDate}
              onChange={(e) => setExpirationDate(e.target.value)}
            />
          </label>
          <div className="admin-form-actions">
            <button type="submit" className="button button-primary" disabled={busy}>
              {busy ? <LoaderCircle size={14} className="spin" /> : <Plus size={14} />}
              {interval === 'YEARLY' ? 'Buat harga tahunan' : 'Buat harga'}
            </button>
          </div>
        </div>
      </form>

      <div className="admin-table-wrap">
        {loading ? (
          <div className="admin-empty">
            <LoaderCircle size={16} className="spin" /> Memuat harga…
          </div>
        ) : prices.length === 0 ? (
          <div className="admin-empty">Belum ada harga untuk paket ini.</div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Versi</th>
                <th>Interval</th>
                <th>Mata uang</th>
                <th>Jumlah</th>
                <th>Tipe</th>
                <th>Status</th>
                <th>Berlaku</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {prices.map((price) => (
                <tr key={price.id}>
                  <td>v{price.version}</td>
                  <td>{price.interval === 'YEARLY' ? 'Tahunan' : 'Bulanan'}</td>
                  <td>{price.currency}</td>
                  <td className="admin-amount">
                    {formatMoney(price.amount, price.currency)}
                  </td>
                  <td>
                    <span className="admin-badge">{price.priceType}</span>
                    {price.organizationId ? (
                      <span className="admin-badge admin-badge-muted">
                        {price.organizationId.slice(0, 8)}
                      </span>
                    ) : null}
                  </td>
                  <td>
                    <span className={`admin-badge admin-badge-${price.status.toLowerCase()}`}>
                      {price.status}
                    </span>
                  </td>
                  <td className="admin-dates">
                    {price.effectiveDate ? (
                      <span>
                        <CalendarClock size={12} /> {price.effectiveDate.slice(0, 10)}
                      </span>
                    ) : (
                      '—'
                    )}
                    {price.expirationDate ? (
                      <span className="admin-muted">
                        s/d {price.expirationDate.slice(0, 10)}
                      </span>
                    ) : null}
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      {price.status !== 'PUBLISHED' ? (
                        confirmPublishId === price.id ? (
                          <span className="admin-confirm">
                            <button
                              type="button"
                              className="button button-primary button-small"
                              disabled={busy}
                              onClick={() => handlePublish(price.id)}
                            >
                              <Send size={12} /> Konfirmasi
                            </button>
                            <button
                              type="button"
                              className="button button-outline button-small"
                              onClick={() => setConfirmPublishId(null)}
                            >
                              Batal
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="button button-primary button-small"
                            disabled={busy}
                            onClick={() => handlePublish(price.id)}
                          >
                            <Send size={12} /> Terbitkan
                          </button>
                        )
                      ) : null}
                      {price.status === 'PUBLISHED' ? (
                        <button
                          type="button"
                          className="button button-outline button-small"
                          disabled={busy}
                          onClick={() => handleArchive(price.id)}
                        >
                          <Archive size={12} /> Arsipkan
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="admin-card-head admin-card-head-sub">
        <h3>
          <Trash2 size={14} /> Harga Enterprise Custom
        </h3>
        <span className="admin-hint">Terikat ke organisasi (CUSTOM)</span>
      </div>
      <form className="admin-form" onSubmit={handleCreateCustom}>
        <div className="admin-form-row">
          <label>
            ID Organisasi
            <input
              value={orgId}
              onChange={(e) => setOrgId(e.target.value)}
              placeholder="org_..."
            />
          </label>
          <label>
            Jumlah ({currency})
            <input
              type="number"
              min="0"
              step="any"
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              placeholder="50000000"
            />
          </label>
          <div className="admin-form-actions">
            <button type="submit" className="button button-outline" disabled={busy}>
              <Plus size={14} /> Terbitkan harga custom
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}