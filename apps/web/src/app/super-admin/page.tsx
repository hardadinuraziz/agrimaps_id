'use client';

import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, LogOut, ShieldAlert, Users } from 'lucide-react';
import {
  ApiError,
  clearAuth,
  fetchMe,
  formatRole,
  getToken,
  login,
  superAdminApi,
  type AuthUser,
} from './api';

export default function SuperAdminDashboard() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authState, setAuthState] = useState<'loading' | 'ready'>('loading');
  const [authError, setAuthError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [stats, setStats] = useState<{
    superAdminCount: number;
    activeSessions: number;
    mfaEnabled: number;
    mfaTotal: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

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

  const isSuperAdmin = user?.role === 'PLATFORM_SUPER_ADMIN';

  const reloadStats = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const s = await superAdminApi.getSecurityStats();
      setStats(s);
    } catch (cause) {
      setLoadError(
        cause instanceof ApiError ? cause.message : 'Gagal memuat statistik.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isSuperAdmin) void reloadStats();
  }, [isSuperAdmin, reloadStats]);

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
          <span className="admin-login-icon">
            <ShieldAlert size={20} />
          </span>
          <h1>Masuk sebagai Super Admin</h1>
          <p>Panel ini hanya untuk Platform Super Administrator.</p>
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

  if (!isSuperAdmin) {
    return (
      <div className="admin-forbidden">
        <ShieldAlert size={22} />
        <h1>Akses ditolak</h1>
        <p>
          Akun <strong>{user.email}</strong> memiliki peran{' '}
          <strong>{formatRole(user.role)}</strong>. Halaman ini membutuhkan
          peran PLATFORM_SUPER_ADMIN.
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
          <div className="eyebrow">Platform · Super Admin</div>
          <h1>Dasbor Platform</h1>
          <p>Manajemen administrator, izin, sesi, dan keamanan platform.</p>
        </div>
        <button type="button" className="button button-outline" onClick={handleLogout}>
          <LogOut size={14} /> {user.email}
        </button>
      </div>

      {loadError ? (
        <p className="admin-alert admin-alert-error" role="alert">{loadError}</p>
      ) : null}

      <div className="stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-value">{stats?.superAdminCount ?? '—'}</div>
          <div className="admin-stat-label">Super Admin</div>
        </div>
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
          <div className="admin-stat-value">
            <Users size={14} />
          </div>
          <div className="admin-stat-label">Administrator</div>
        </div>
      </div>

      <div className="admin-card admin-modules">
        <div className="admin-card-head">
          <h2>Modul Administrasi</h2>
          <span className="admin-hint">Pilih modul dari panel kiri.</span>
        </div>
        <div className="admin-module-grid">
          {[
            { label: 'Administrator', href: '/super-admin/administrators', icon: '👥', desc: 'Kelola akun administrator dan peran' },
            { label: 'Undangan', href: '/super-admin/invitations', icon: '✉️', desc: 'Kirim dan kelola undangan administrator' },
            { label: 'Sesi', href: '/super-admin/sessions', icon: '🔐', desc: 'Pantau dan cabut sesi administrator' },
            { label: 'MFA', href: '/super-admin/mfa', icon: '🛡️', desc: 'Pengaturan multi-factor authentication' },
            { label: 'Izin & Peran', href: '/super-admin/permissions', icon: '🔑', desc: 'Kelola izin dan mapping peran' },
            { label: 'Audit Log', href: '/super-admin/audit', icon: '📋', desc: 'Lacak aktivitas administrator' },
            { label: 'Keamanan', href: '/super-admin/security', icon: '⚙️', desc: 'Pusat keamanan platform' },
            { label: 'Persetujuan Harga', href: '/super-admin/pricing', icon: '💰', desc: 'Persetujuan dan publish harga paket' },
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
