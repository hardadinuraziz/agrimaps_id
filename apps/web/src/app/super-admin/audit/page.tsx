'use client';

import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, LogOut, ShieldAlert, FileText, Search } from 'lucide-react';
import {
  ApiError,
  clearAuth,
  fetchMe,
  formatRole,
  getToken,
  login,
  superAdminApi,
  type AuthUser,
  type AuditLogEntry,
} from '../api';

export default function AuditPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authState, setAuthState] = useState<'loading' | 'ready'>('loading');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [actorId, setActorId] = useState('');
  const [action, setAction] = useState('');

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
      setLogs(await superAdminApi.listAuditLog({ actorId: actorId || undefined, action: action || undefined, take: '50' }));
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal memuat audit log.');
    } finally {
      setLoading(false);
    }
  }, [actorId, action]);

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
    setLogs([]);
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
          <div className="eyebrow">Platform · Audit</div>
          <h1>Audit Log</h1>
          <p>Lacak aktivitas administrator di platform.</p>
        </div>
        <button type="button" className="button button-outline" onClick={handleLogout}><LogOut size={14} /> {user.email}</button>
      </div>

      {error ? <p className="admin-alert admin-alert-error" role="alert">{error}</p> : null}
      {notice ? <p className="admin-alert admin-alert-ok" role="status">{notice}</p> : null}

      <div className="admin-card">
        <div className="admin-card-head">
          <h2><FileText size={15} /> Log Aktivitas</h2>
          <span className="admin-hint">{logs.length} entri</span>
        </div>
        <form className="admin-filter-form" onSubmit={(e) => { e.preventDefault(); void reload(); }}>
          <label>Actor ID<input type="text" value={actorId} onChange={(e) => setActorId(e.target.value)} placeholder="actor_id" /></label>
          <label>Action<input type="text" value={action} onChange={(e) => setAction(e.target.value)} placeholder="action" /></label>
          <button type="submit" className="button button-outline button-small" disabled={loading}><Search size={14} /> Filter</button>
        </form>
        {loading ? (
          <div className="admin-empty"><LoaderCircle size={16} className="spin" /> Memuat…</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Waktu</th><th>Aktor</th><th>Peran</th><th>Aksi</th><th>Entitas</th><th>ID Entitas</th></tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td><small>{new Date(l.timestamp).toLocaleString('id-ID')}</small></td>
                    <td><strong>{l.actorEmail ?? l.actorId}</strong></td>
                    <td><small>{l.actorRole ?? '—'}</small></td>
                    <td>{l.action}</td>
                    <td>{l.entityType}</td>
                    <td><small>{l.entityId}</small></td>
                  </tr>
                ))}
                {logs.length === 0 && <tr><td colSpan={6} className="admin-empty">Belum ada entri audit log.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
