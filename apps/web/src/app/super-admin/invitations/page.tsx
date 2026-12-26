'use client';

import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, LogOut, Mail, ShieldAlert, Send, Trash2 } from 'lucide-react';
import {
  ApiError,
  clearAuth,
  fetchMe,
  formatRole,
  getToken,
  login,
  superAdminApi,
  type AuthUser,
  type Invitation,
} from '../api';

export default function InvitationsPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authState, setAuthState] = useState<'loading' | 'ready'>('loading');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState('ADMIN');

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
      setInvitations(await superAdminApi.listInvitations());
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal memuat undangan.');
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
    setInvitations([]);
  }

  async function createInvitation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusyId('new');
    try {
      await superAdminApi.createInvitation({ email: newEmail, role: newRole });
      setNewEmail('');
      setNotice('Undangan telah dikirim.');
      await reload();
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal membuat undangan.');
    } finally {
      setBusyId(null);
    }
  }

  async function revoke(id: string) {
    setBusyId(id);
    try {
      await superAdminApi.revokeInvitation(id);
      setNotice('Undangan dicabut.');
      await reload();
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal mencabut undangan.');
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
          <div className="eyebrow">Platform · Invitations</div>
          <h1>Undangan Administrator</h1>
          <p>Undang administrator baru ke platform AgriMap AI.</p>
        </div>
        <button type="button" className="button button-outline" onClick={handleLogout}><LogOut size={14} /> {user.email}</button>
      </div>

      {error ? <p className="admin-alert admin-alert-error" role="alert">{error}</p> : null}
      {notice ? <p className="admin-alert admin-alert-ok" role="status">{notice}</p> : null}

      <div className="admin-card admin-create-card">
        <div className="admin-card-head">
          <h2><Mail size={15} /> Undangan Baru</h2>
        </div>
        <form className="admin-form" onSubmit={createInvitation}>
          <label>
            Email
            <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="admin@example.com" required />
          </label>
          <label>
            Peran
            <select value={newRole} onChange={(e) => setNewRole(e.target.value)} required>
              <option value="PLATFORM_SUPER_ADMIN">Platform Super Admin</option>
              <option value="ADMIN">Administrator</option>
              <option value="BILLING_ADMIN">Billing Administrator</option>
              <option value="ANALYST">Analyst</option>
            </select>
          </label>
          <button type="submit" className="button button-primary" disabled={busyId === 'new'}><Send size={14} /> Kirim Undangan</button>
        </form>
      </div>

      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Daftar Undangan</h2>
          <span className="admin-hint">{invitations.length} undangan aktif</span>
        </div>
        {loading ? (
          <div className="admin-empty"><LoaderCircle size={16} className="spin" /> Memuat…</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Email</th><th>Peran</th><th>Kadaluarsa</th><th>Status</th><th>Aksi</th></tr>
              </thead>
              <tbody>
                {invitations.map((inv) => (
                  <tr key={inv.id}>
                    <td><strong>{inv.email}</strong></td>
                    <td>{formatRole(inv.role)}</td>
                    <td><small>{new Date(inv.expiresAt).toLocaleDateString('id-ID')}</small></td>
                    <td>{inv.acceptedAt ? <span className="admin-badge admin-badge-published">Diterima</span> : <span className="admin-badge">Pending</span>}</td>
                    <td>
                      {!inv.acceptedAt && (
                        <button type="button" className="button button-outline button-small" disabled={busyId === inv.id} onClick={() => revoke(inv.id)}>Cabut</button>
                      )}
                    </td>
                  </tr>
                ))}
                {invitations.length === 0 && <tr><td colSpan={5} className="admin-empty">Belum ada undangan.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
