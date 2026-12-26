'use client';

import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, LogOut, ShieldAlert, Trash2, UserPlus } from 'lucide-react';
import {
  ApiError,
  clearAuth,
  fetchMe,
  formatRole,
  getToken,
  login,
  superAdminApi,
  type Administrator,
  type AuthUser,
} from '../api';

export default function AdministratorsPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authState, setAuthState] = useState<'loading' | 'ready'>('loading');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [admins, setAdmins] = useState<Administrator[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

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
      const rows = await superAdminApi.listInvitations();
      setAdmins(rows.map((r: any) => ({ id: r.id, email: r.email, name: null, role: r.role, createdAt: r.createdAt })));
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal memuat daftar administrator.');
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
    setAdmins([]);
  }

  async function suspend(id: string, suspend: boolean) {
    setBusyId(id);
    try {
      await superAdminApi.suspendAdministrator(id, suspend);
      setNotice(suspend ? 'Administrator dinonaktifkan.' : 'Administrator diaktifkan.');
      await reload();
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal mengubah status.');
    } finally {
      setBusyId(null);
    }
  }

  async function changeRole(id: string, role: string) {
    setBusyId(id);
    try {
      await superAdminApi.changeAdministratorRole(id, role as any);
      setNotice('Peran administrator diperbarui.');
      await reload();
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal mengubah peran.');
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
          <div className="eyebrow">Platform · Administrators</div>
          <h1>Manajemen Administrator</h1>
          <p>Kelola akun administrator, peran, dan status aktif.</p>
        </div>
        <button type="button" className="button button-outline" onClick={handleLogout}><LogOut size={14} /> {user.email}</button>
      </div>

      {error ? <p className="admin-alert admin-alert-error" role="alert">{error}</p> : null}
      {notice ? <p className="admin-alert admin-alert-ok" role="status">{notice}</p> : null}

      <div className="admin-card">
        <div className="admin-card-head">
          <h2><UserPlus size={15} /> Daftar Administrator</h2>
          <span className="admin-hint">{admins.length} akun</span>
        </div>
        {loading ? (
          <div className="admin-empty"><LoaderCircle size={16} className="spin" /> Memuat…</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Email</th><th>Peran</th><th>Status</th><th>Dibuat</th><th>Aksi</th></tr>
              </thead>
              <tbody>
                {admins.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.email}</strong></td>
                    <td>{formatRole(a.role)}</td>
                    <td><span className="admin-badge admin-badge-published">Aktif</span></td>
                    <td><small>{new Date(a.createdAt).toLocaleDateString('id-ID')}</small></td>
                    <td>
                      <div className="admin-actions">
                        <button type="button" className="button button-outline button-small" disabled={busyId === a.id} onClick={() => suspend(a.id, true)}>Nonaktifkan</button>
                        <button type="button" className="button button-outline button-small" disabled={busyId === a.id} onClick={() => suspend(a.id, false)}>Aktifkan</button>
                        <select value={a.role} onChange={(e) => changeRole(a.id, e.target.value)} className="admin-role-select" disabled={busyId === a.id}>
                          <option value="PLATFORM_SUPER_ADMIN">Platform Super Admin</option>
                          <option value="ADMIN">Administrator</option>
                          <option value="BILLING_ADMIN">Billing Administrator</option>
                          <option value="ANALYST">Analyst</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
