'use client';

import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, LogOut, ShieldAlert, Clock, LogOut as LogoutIcon } from 'lucide-react';
import {
  ApiError,
  clearAuth,
  fetchMe,
  formatRole,
  getToken,
  login,
  superAdminApi,
  type AuthUser,
  type SessionInfo,
} from '../api';

export default function SessionsPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authState, setAuthState] = useState<'loading' | 'ready'>('loading');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [targetUserId, setTargetUserId] = useState('');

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
      setSessions(await superAdminApi.listMySessions());
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal memuat sesi.');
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
    setSessions([]);
  }

  async function revokeSession(sessionId: string) {
    setBusyId(sessionId);
    try {
      await superAdminApi.revokeSession(sessionId);
      setNotice('Sesi dicabut.');
      await reload();
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal mencabut sesi.');
    } finally {
      setBusyId(null);
    }
  }

  async function revokeAll() {
    if (!targetUserId) return;
    setBusyId(targetUserId);
    try {
      await superAdminApi.revokeAllSessions(targetUserId);
      setNotice('Semua sesi dicabut.');
      await reload();
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal mencabut semua sesi.');
    } finally {
      setBusyId(null);
    }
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
          <div className="eyebrow">Platform · Sessions</div>
          <h1>Manajemen Sesi</h1>
          <p>Pantau dan cabut sesi administrator.</p>
        </div>
        <button type="button" className="button button-outline" onClick={handleLogout}><LogoutIcon size={14} /> {user.email}</button>
      </div>

      {error ? <p className="admin-alert admin-alert-error" role="alert">{error}</p> : null}
      {notice ? <p className="admin-alert admin-alert-ok" role="status">{notice}</p> : null}

      <div className="admin-card">
        <div className="admin-card-head">
          <h2><Clock size={15} /> Sesi Aktif</h2>
          <span className="admin-hint">{sessions.length} sesi</span>
        </div>
        {loading ? (
          <div className="admin-empty"><LoaderCircle size={16} className="spin" /> Memuat…</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Pengguna</th><th>IP Address</th><th>User Agent</th><th>Dibuat</th><th>Aksi</th></tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td><strong>{s.userId}</strong></td>
                    <td><small>{s.ipAddress ?? '—'}</small></td>
                    <td><small>{s.userAgent ?? '—'}</small></td>
                    <td><small>{new Date(s.createdAt).toLocaleString('id-ID')}</small></td>
                    <td>
                      <button type="button" className="button button-outline button-small" disabled={busyId === s.id} onClick={() => revokeSession(s.id)}>Cabut</button>
                    </td>
                  </tr>
                ))}
                {sessions.length === 0 && <tr><td colSpan={5} className="admin-empty">Tidak ada sesi aktif.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Cabut Semua Sesi</h2>
        </div>
        <form className="admin-form" onSubmit={(e) => { e.preventDefault(); revokeAll(); }}>
          <label>
            ID Pengguna
            <input type="text" value={targetUserId} onChange={(e) => setTargetUserId(e.target.value)} placeholder="user_id" required />
          </label>
          <button type="submit" className="button button-outline button-small" disabled={busyId === targetUserId}><LogoutIcon size={14} /> Cabut Semua</button>
        </form>
      </div>
    </main>
  );
}
