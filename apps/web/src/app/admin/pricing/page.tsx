'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Layers,
  LoaderCircle,
  LogOut,
  Plus,
  Save,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ApiError,
  clearAuth,
  fetchMe,
  formatMoney,
  getToken,
  login,
  pricingApi,
  type AuthUser,
  type Feature,
  type Plan,
} from './api';
import PriceEditor from './price-editor';

type LimitField = {
  key: string;
  label: string;
  hint: string;
};

const LIMIT_FIELDS: LimitField[] = [
  { key: 'maxUsers', label: 'Pengguna', hint: 'max. pengguna' },
  { key: 'maxFarms', label: 'Lahan (farm)', hint: 'max. farm' },
  { key: 'maxFields', label: 'Bidang (field)', hint: 'max. bidang' },
  { key: 'maxOrganizations', label: 'Organisasi', hint: 'max. organisasi' },
  { key: 'storageGb', label: 'Penyimpanan (GB)', hint: 'kapasitas GB' },
  { key: 'aiCreditsMonthly', label: 'Kredit AI / bulan', hint: 'kuota AI' },
  { key: 'satelliteProcessingHa', label: 'Proses satelit (ha)', hint: 'kuota ha' },
  { key: 'bankAccounts', label: 'Rekening bank', hint: 'maks. rekening' },
];

function monthlyPrice(plan: Plan, currency = 'IDR'): number | null {
  const price = plan.prices.find(
    (p) =>
      p.interval === 'MONTHLY' &&
      p.currency === currency &&
      p.status === 'PUBLISHED' &&
      p.priceType === 'STANDARD',
  );
  return price ? price.amount : null;
}

function yearlyPrice(plan: Plan, currency = 'IDR'): number | null {
  const price = plan.prices.find(
    (p) =>
      p.interval === 'YEARLY' &&
      p.currency === currency &&
      p.status === 'PUBLISHED' &&
      p.priceType === 'STANDARD',
  );
  return price ? price.amount : null;
}

export default function AdminPricingPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authState, setAuthState] = useState<'loading' | 'ready'>('loading');
  const [authError, setAuthError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [plans, setPlans] = useState<Plan[]>([]);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [billingUnit, setBillingUnit] = useState<'per_user' | 'per_organization'>(
    'per_user',
  );
  const [isActive, setIsActive] = useState(true);
  const [featureKeys, setFeatureKeys] = useState<Set<string>>(new Set());
  const [limits, setLimits] = useState<Record<string, string>>({});

  // Create-plan form
  const [newKey, setNewKey] = useState('');
  const [newName, setNewName] = useState('');
  const [newBillingUnit, setNewBillingUnit] = useState<
    'per_user' | 'per_organization'
  >('per_user');

  // ---- Auth bootstrap ---------------------------------------------------

  useEffect(() => {
    let active = true;
    (async () => {
      const token = getToken();
      if (!token) {
        if (active) setAuthState('ready');
        return;
      }
      try {
        const me = await fetchMe();
        if (active) setUser(me);
      } catch {
        clearAuth();
        if (active) setUser(null);
      } finally {
        if (active) setAuthState('ready');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const reloadAll = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [planRows, featureRows] = await Promise.all([
        pricingApi.listPlans(),
        pricingApi.listFeatures(),
      ]);
      setPlans(planRows);
      setFeatures(featureRows);
    } catch (cause) {
      setLoadError(
        cause instanceof ApiError ? cause.message : 'Gagal memuat data pricing.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    if (isAdmin) void reloadAll();
  }, [isAdmin, reloadAll]);

  // Populate editor fields when the selected plan changes.
  useEffect(() => {
    const plan = plans.find((p) => p.id === selectedId);
    if (!plan) return;
    setName(plan.name);
    setDescription(plan.description ?? '');
    setBillingUnit(plan.billingUnit);
    setIsActive(plan.isActive);
    setFeatureKeys(new Set(Array.isArray(plan.features) ? plan.features : []));
    const nextLimits: Record<string, string> = {};
    for (const field of LIMIT_FIELDS) {
      const value = (plan.limits ?? {})[field.key];
      nextLimits[field.key] = value === undefined ? '' : String(value);
    }
    setLimits(nextLimits);
  }, [selectedId, plans]);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    try {
      const me = await login(email, password);
      setUser(me);
      setPassword('');
    } catch (cause) {
      setAuthError(cause instanceof ApiError ? cause.message : 'Login gagal.');
    } finally {
      setAuthBusy(false);
    }
  }

  function handleLogout() {
    clearAuth();
    setUser(null);
    setPlans([]);
    setSelectedId(null);
  }

  async function savePlanDetails() {
    if (!selectedId) return;
    setBusy(true);
    setNotice('');
    try {
      await pricingApi.updatePlan(selectedId, {
        name,
        description: description || undefined,
        billingUnit,
        isActive,
      });
      setNotice('Detail paket disimpan.');
      await reloadAll();
    } catch (cause) {
      setNotice(cause instanceof ApiError ? cause.message : 'Gagal menyimpan paket.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive() {
    if (!selectedId) return;
    setBusy(true);
    try {
      await pricingApi.setPlanActive(selectedId, !isActive);
      setIsActive(!isActive);
      setNotice(isActive ? 'Paket dinonaktifkan.' : 'Paket diaktifkan.');
      await reloadAll();
    } catch (cause) {
      setNotice(cause instanceof ApiError ? cause.message : 'Gagal mengubah status.');
    } finally {
      setBusy(false);
    }
  }

  async function saveFeatures() {
    if (!selectedId) return;
    setBusy(true);
    setNotice('');
    try {
      await pricingApi.setPlanFeatures(selectedId, Array.from(featureKeys));
      setNotice('Fitur paket diperbarui.');
      await reloadAll();
    } catch (cause) {
      setNotice(cause instanceof ApiError ? cause.message : 'Gagal menyimpan fitur.');
    } finally {
      setBusy(false);
    }
  }

  function toggleFeature(key: string) {
    setFeatureKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function saveLimits() {
    if (!selectedId) return;
    const payload: Record<string, number> = {};
    for (const field of LIMIT_FIELDS) {
      const raw = limits[field.key];
      if (raw === undefined || raw.trim() === '') continue;
      const value = Number(raw);
      if (!Number.isInteger(value) || value < 0) {
        setNotice(`Nilai ${field.label} harus bilangan bulat non-negatif.`);
        return;
      }
      payload[field.key] = value;
    }
    setBusy(true);
    setNotice('');
    try {
      await pricingApi.setPlanLimits(selectedId, payload);
      setNotice('Kuota paket disimpan.');
      await reloadAll();
    } catch (cause) {
      setNotice(cause instanceof ApiError ? cause.message : 'Gagal menyimpan kuota.');
    } finally {
      setBusy(false);
    }
  }

  async function createPlan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const plan = await pricingApi.createPlan({
        key: newKey.trim().toUpperCase(),
        name: newName.trim(),
        billingUnit: newBillingUnit,
      });
      setNewKey('');
      setNewName('');
      await reloadAll();
      setSelectedId(plan.id);
      setNotice('Paket baru dibuat.');
    } catch (cause) {
      setNotice(cause instanceof ApiError ? cause.message : 'Gagal membuat paket.');
    } finally {
      setBusy(false);
    }
  }

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === selectedId) ?? null,
    [plans, selectedId],
  );

  // ---- Render: auth gate ------------------------------------------------

  if (authState === 'loading') {
    return (
      <div className="admin-loading">
        <LoaderCircle size={18} className="spin" /> Memuat sesi…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="admin-login">
        <div className="admin-login-card">
          <span className="admin-login-icon">
            <ShieldAlert size={20} />
          </span>
          <h1>Masuk sebagai Admin</h1>
          <p>Panel ini hanya untuk administrator. Setiap aksi divalidasi oleh API.</p>
          <form className="admin-form" onSubmit={handleLogin}>
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>
            {authError ? (
              <p className="admin-alert admin-alert-error" role="alert">
                {authError}
              </p>
            ) : null}
            <button
              type="submit"
              className="button button-primary admin-login-submit"
              disabled={authBusy}
            >
              {authBusy ? <LoaderCircle size={14} className="spin" /> : null} Masuk
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="admin-forbidden">
        <ShieldAlert size={22} />
        <h1>Akses ditolak</h1>
        <p>
          Akun <strong>{user.email}</strong> memiliki peran{' '}
          <strong>{user.role}</strong>. Halaman ini membutuhkan peran ADMIN.
        </p>
        <button type="button" className="button button-outline" onClick={handleLogout}>
          <LogOut size={14} /> Ganti akun
        </button>
      </div>
    );
  }

  // ---- Render: builder --------------------------------------------------

  return (
    <main className="admin-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Administrasi · Pricing</div>
          <h1>Plan Builder</h1>
          <p>Kelola paket, fitur, kuota, dan harga dari database.</p>
        </div>
        <button type="button" className="button button-outline" onClick={handleLogout}>
          <LogOut size={14} /> {user.email}
        </button>
      </div>

      {loadError ? (
        <p className="admin-alert admin-alert-error" role="alert">
          {loadError}
        </p>
      ) : null}
      {notice ? (
        <p className="admin-alert admin-alert-ok" role="status">
          {notice}
        </p>
      ) : null}

      <div className="admin-layout">
        {/* Plan list */}
        <aside className="admin-panel admin-plan-list">
          <div className="admin-card-head">
            <h2>
              <Layers size={15} /> Paket
            </h2>
          </div>
          {loading ? (
            <div className="admin-empty">
              <LoaderCircle size={16} className="spin" /> Memuat…
            </div>
          ) : (
            <ul className="admin-list">
              {plans.map((plan) => (
                <li key={plan.id}>
                  <button
                    type="button"
                    className={`admin-list-item ${plan.id === selectedId ? 'active' : ''}`}
                    onClick={() => setSelectedId(plan.id)}
                  >
                    <span className="admin-list-main">
                      <strong>{plan.name}</strong>
                      <small>{plan.key}</small>
                    </span>
                    <span
                      className={`admin-badge ${
                        plan.isActive ? 'admin-badge-published' : 'admin-badge-archived'
                      }`}
                    >
                      {plan.isActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </button>
                </li>
              ))}
              {plans.length === 0 ? (
                <li className="admin-empty">Belum ada paket.</li>
              ) : null}
            </ul>
          )}

          <form className="admin-form admin-create" onSubmit={createPlan}>
            <h3>
              <Plus size={13} /> Paket Baru
            </h3>
            <label>
              Key
              <input
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                placeholder="PREMIUM"
                required
              />
            </label>
            <label>
              Nama
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Premium"
                required
              />
            </label>
            <label>
              Billing unit
              <select
                value={newBillingUnit}
                onChange={(e) =>
                  setNewBillingUnit(e.target.value as 'per_user' | 'per_organization')
                }
              >
                <option value="per_user">Per pengguna</option>
                <option value="per_organization">Per organisasi</option>
              </select>
            </label>
            <button
              type="submit"
              className="button button-primary button-small"
              disabled={busy}
            >
              <Plus size={13} /> Buat
            </button>
          </form>
        </aside>

        {/* Editor */}
        <section className="admin-editor">
          {selectedPlan ? (
            <>
              <div className="admin-card">
                <div className="admin-card-head">
                  <h2>{selectedPlan.name}</h2>
                  <span className="admin-hint">{selectedPlan.key}</span>
                </div>

                <div className="admin-form">
                  <label>
                    Nama
                    <input value={name} onChange={(e) => setName(e.target.value)} />
                  </label>
                  <label>
                    Deskripsi
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={2}
                    />
                  </label>
                  <div className="admin-form-row">
                    <label>
                      Billing unit
                      <select
                        value={billingUnit}
                        onChange={(e) =>
                          setBillingUnit(
                            e.target.value as 'per_user' | 'per_organization',
                          )
                        }
                      >
                        <option value="per_user">Per pengguna</option>
                        <option value="per_organization">Per organisasi</option>
                      </select>
                    </label>
                    <label className="admin-inline-check">
                      <input
                        type="checkbox"
                        checked={isActive}
                        onChange={(e) => setIsActive(e.target.checked)}
                      />
                      Paket aktif
                    </label>
                  </div>
                  <div className="admin-form-actions">
                    <button
                      type="button"
                      className="button button-primary"
                      disabled={busy}
                      onClick={savePlanDetails}
                    >
                      <Save size={14} /> Simpan detail
                    </button>
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={busy}
                      onClick={toggleActive}
                    >
                      {isActive ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="admin-card">
                <div className="admin-card-head">
                  <h2>
                    <BadgeCheck size={15} /> Fitur
                  </h2>
                  <span className="admin-hint">{featureKeys.size} dipilih</span>
                </div>
                <div className="admin-feature-grid">
                  {features.map((feature) => (
                    <label key={feature.key} className="admin-feature">
                      <input
                        type="checkbox"
                        checked={featureKeys.has(feature.key)}
                        onChange={() => toggleFeature(feature.key)}
                      />
                      <span className="admin-feature-text">
                        <strong>{feature.name}</strong>
                        <small>
                          {feature.category} · {feature.meteringType}
                        </small>
                      </span>
                    </label>
                  ))}
                  {features.length === 0 ? (
                    <div className="admin-empty">Belum ada katalog fitur.</div>
                  ) : null}
                </div>
                <div className="admin-form-actions">
                  <button
                    type="button"
                    className="button button-primary"
                    disabled={busy}
                    onClick={saveFeatures}
                  >
                    <Save size={14} /> Simpan fitur
                  </button>
                </div>
              </div>

              <div className="admin-card">
                <div className="admin-card-head">
                  <h2>
                    <SlidersHorizontal size={15} /> Kuota &amp; Batas
                  </h2>
                  <span className="admin-hint">resource / AI / storage / user</span>
                </div>
                <div className="admin-limits-grid">
                  {LIMIT_FIELDS.map((field) => (
                    <label key={field.key}>
                      {field.label}
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={limits[field.key] ?? ''}
                        onChange={(e) =>
                          setLimits((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        placeholder={field.hint}
                      />
                    </label>
                  ))}
                </div>
                <div className="admin-form-actions">
                  <button
                    type="button"
                    className="button button-primary"
                    disabled={busy}
                    onClick={saveLimits}
                  >
                    <Save size={14} /> Simpan kuota
                  </button>
                </div>
              </div>

              <PriceEditor plan={selectedPlan} onChanged={reloadAll} />
            </>
          ) : (
            <div className="admin-empty admin-empty-lg">
              Pilih paket di sebelah kiri untuk mulai mengedit.
            </div>
          )}
        </section>
      </div>

      {/* Plan comparison preview */}
      <section className="admin-card admin-compare">
        <div className="admin-card-head">
          <h2>Perbandingan Paket</h2>
          <span className="admin-hint">pratinjau · harga terbit (IDR)</span>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Paket</th>
                <th>Bulanan</th>
                <th>Tahunan</th>
                <th>Fitur</th>
                <th>Farm</th>
                <th>Bidang</th>
                <th>Pengguna</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((plan) => {
                const monthly = monthlyPrice(plan);
                const yearly = yearlyPrice(plan);
                return (
                  <tr key={plan.id}>
                    <td>
                      <strong>{plan.name}</strong>
                    </td>
                    <td className="admin-amount">
                      {monthly !== null ? formatMoney(monthly, 'IDR') : '—'}
                    </td>
                    <td className="admin-amount">
                      {yearly !== null ? formatMoney(yearly, 'IDR') : '—'}
                    </td>
                    <td>{Array.isArray(plan.features) ? plan.features.length : 0}</td>
                    <td>{(plan.limits ?? {}).maxFarms ?? '—'}</td>
                    <td>{(plan.limits ?? {}).maxFields ?? '—'}</td>
                    <td>{(plan.limits ?? {}).maxUsers ?? '—'}</td>
                    <td>
                      <span
                        className={`admin-badge ${
                          plan.isActive
                            ? 'admin-badge-published'
                            : 'admin-badge-archived'
                        }`}
                      >
                        {plan.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}