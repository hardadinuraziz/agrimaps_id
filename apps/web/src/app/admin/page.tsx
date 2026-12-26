'use client';

import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, LogOut, ShieldAlert, ShieldAlert as ShieldAlertIcon, Clock, CreditCard, FileText, Users } from 'lucide-react';
import {
  ApiError,
  clearAuth,
  fetchMe,
  formatRole,
  getToken,
  login,
  adminApi,
  type AuthUser,
} from './api';

export default function AdminDashboard() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authState, setAuthState] = useState<'loading' | 'ready'>('loading');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [authError, setAuthError] = useState('');

  const [stats, setStats] = useState<{
    activeSessions: number;
    mfaEnabled: number;
    mfaTotal: number;
  } | null>(null);
  const [pending, setPending] = useState<Array<{ planPriceId: string; status: string; requestedBy: string | null }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      const token = getToken();
      if (!token) { if (active) setAuthState('ready'); return; }
      try { const me = await fetchMe(); if (active) setUser(me); } catch { clearAuth(); if (active) setUser(null); } finally { if (active) setAuthState('ready'); }
    })();
    return () => { active = false; };
  }, []);

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'BILLING_ADMIN';

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, p] = await Promise.all([
        adminApi.getSecurityStats(),
        adminApi.listPendingApprovals(),
      ]);
      setStats(s);
      setPending(p);
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal memuat data admin.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (isAdmin) void reload(); }, [isAdmin, reload]);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    try {
      const me = await login(email, password);
      setUser(me);
      setPassword('');
    } catch (cause: any) {
      setAuthError(cause instanceof ApiError ? cause.message : 'Login gagal.');
    } finally {
      setAuthBusy(false);
    }
  }

  function handleLogout() {
    clearAuth();
    setUser(null);
    setStats(null);
  }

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
          <span className="admin-login-icon"><ShieldAlertIcon size={20} /></span>
          <h1>Masuk sebagai Admin</h1>
          <p>Panel ini untuk Administrator dan Billing Administrator.</p>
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
        <ShieldAlertIcon size={22} />
        <h1>Akses ditolak</h1>
        <p>
          Akun <strong>{user.email}</strong> memiliki peran{' '}
          <strong>{formatRole(user.role)}</strong>. Halaman ini membutuhkan
          peran ADMIN atau BILLING_ADMIN.
        </p>
        <button type="button" className="button button-outline" onClick={handleLogout}>
          <LogOut size={14} /> Ganti akun
        </button>
      </div>
    );
  }

  return (
    <main className="admin-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Platform · Admin</div>
          <h1>Dasbor Admin</h1>
          <p>Manajemen sesi, keamanan, dan persetujuan harga.</p>
        </div>
        <button type="button" className="button button-outline" onClick={handleLogout}>
          <LogOut size={14} /> {user.email}
        </button>
      </div>

      {error ? (
        <p className="admin-alert admin-alert-error" role="alert">{error}</p>
      ) : null}
      {notice ? (
        <p className="admin-alert admin-alert-ok" role="status">{notice}</p>
      ) : null}

      <div className="stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-value">{stats?.activeSessions ?? '—'}</div>
          <div className="admin-stat-label">Sesi Aktif</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-value">
            {stats?.mfaEnabled !== null && stats?.mfaTotal !== null
              ? `${stats?.mfaEnabled}/${stats?.mfaTotal}`
              : '—'}
          </div>
          <div className="admin-stat-label">MFA Diaktifkan</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-value">{pending.length}</div>
          <div className="admin-stat-label">Pending Approval</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-value">
            <Users size={14} />
          </div>
          <div className="admin-stat-label">Peran</div>
        </div>
      </div>

      <div className="admin-card admin-modules">
        <div className="admin-card-head">
          <h2>Modul Admin</h2>
          <span className="admin-hint">Modul tersedia untuk peran Anda.</span>
        </div>
        <div className="admin-module-grid">
          {[
            { label: 'Sesi Saya', href: '/admin/pricing', icon: '🔐', desc: 'Kelola sesi admin Anda sendiri' },
            { label: 'Keamanan', href: '/admin/pricing', icon: '⚙️', desc: 'Statistik keamanan platform' },
            { label: 'Persetujuan Harga', href: '/admin/pricing', icon: '💰', desc: 'Tinjau dan submit persetujuan harga' },
          ].map((m) => (
            <a key={m.label} href={m.href} className="admin-module-card">
              <span className="admin-module-icon">{m.icon}</span>
              <div>
                <strong>{m.label}</strong>
                <p>{m.desc}</p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </main>
  );
}
