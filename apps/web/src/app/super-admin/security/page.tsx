'use client';

import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, LogOut, ShieldAlert, ShieldAlert as ShieldAlertIcon, Users, Database, Activity } from 'lucide-react';
import {
  ApiError,
  clearAuth,
  fetchMe,
  formatRole,
  getToken,
  login,
  superAdminApi,
  type AuthUser,
  type SecurityStats,
} from '../api';

export default function SecurityPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authState, setAuthState] = useState<'loading' | 'ready'>('loading');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [stats, setStats] = useState<SecurityStats | null>(null);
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

  const isSuperAdmin = user?.role === 'PLATFORM_SUPER_ADMIN';

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setStats(await superAdminApi.getSecurityStats());
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal memuat statistik keamanan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (isSuperAdmin) void reload(); }, [isSuperAdmin, reload]);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthBusy(true);
    try {
      const me = await login(email, password);
      setUser(me);
      setPassword('');
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Login gagal.');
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
    return <div className="admin-loading"><LoaderCircle size={18} className="spin" /> Memuat sesi…</div>;
  }
  if (!user) {
    return (
      <div className="admin-login">
        <div className="admin-login-card">
          <span className="admin-login-icon"><ShieldAlert size={20} /></span>
          <h1>Masuk sebagai Super Admin</h1>
          <p>Panel ini hanya untuk Platform Super Administrator.</p>
          <form className="admin-form" onSubmit={handleLogin}>
            <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></label>
            <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>
            {error ? <p className="admin-alert admin-alert-error" role="alert">{error}</p> : null}
            <button type="submit" className="button button-primary" disabled={authBusy}>{authBusy ? <LoaderCircle size={14} className="spin" /> : null} Masuk</button>
          </form>
        </div>
      </div>
    );
  }
  if (!isSuperAdmin) {
    return (
      <div className="admin-forbidden">
        <ShieldAlert size={22} /><h1>Akses ditolak</h1>
        <p>Akun <strong>{user.email}</strong> memiliki peran <strong>{formatRole(user.role)}</strong>. Halaman ini membutuhkan peran PLATFORM_SUPER_ADMIN.</p>
        <button type="button" className="button button-outline" onClick={handleLogout}><LogOut size={14} /> Ganti akun</button>
      </div>
    );
  }

  return (
    <main className="admin-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Platform · Security</div>
          <h1>Pusat Keamanan</h1>
          <p>Statistik keamanan dan status proteksi platform.</p>
        </div>
        <button type="button" className="button button-outline" onClick={handleLogout}><LogOut size={14} /> {user.email}</button>
      </div>

      {error ? <p className="admin-alert admin-alert-error" role="alert">{error}</p> : null}
      {notice ? <p className="admin-alert admin-alert-ok" role="status">{notice}</p> : null}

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
            <Activity size={14} />
          </div>
          <div className="admin-stat-label">Event Keamanan</div>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card-head">
          <h2><ShieldAlertIcon size={15} /> Status Keamanan</h2>
          <span className="admin-hint">Ringkasan proteksi platform</span>
        </div>
        <div className="admin-security-grid">
          <div className="admin-security-item">
            <Users size={16} />
            <div>
              <strong>Super Administrator</strong>
              <p>{stats?.superAdminCount ?? 0} akun</p>
            </div>
          </div>
          <div className="admin-security-item">
            <Database size={16} />
            <div>
              <strong>Sesi Aktif</strong>
              <p>{stats?.activeSessions ?? 0} sesi</p>
            </div>
          </div>
          <div className="admin-security-item">
            <ShieldAlertIcon size={16} />
            <div>
              <strong>MFA Terpasang</strong>
              <p>{stats?.mfaEnabled ?? 0} dari {stats?.mfaTotal ?? 0} akun</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
