'use client';

import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, LogOut, ShieldAlert, Key, Plus } from 'lucide-react';
import {
  ApiError,
  clearAuth,
  fetchMe,
  formatRole,
  getToken,
  login,
  superAdminApi,
  type AuthUser,
} from '../api';

export default function PermissionsPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authState, setAuthState] = useState<'loading' | 'ready'>('loading');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [permissions, setPermissions] = useState<Array<{ id: string; key: string; name: string; description: string | null; category: string }>>([]);
  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const [selectedRole, setSelectedRole] = useState<('PLATFORM_SUPER_ADMIN' | 'ADMIN' | 'BILLING_ADMIN' | 'ANALYST') | null>(null);
  const [newKey, setNewKey] = useState('');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('');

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

  const reloadPermissions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setPermissions(await superAdminApi.listPermissions());
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal memuat izin.');
    } finally {
      setLoading(false);
    }
  }, []);

  const reloadRolePermissions = useCallback(async (role: string) => {
    try {
      const rows = await superAdminApi.listRolePermissions(role as any);
      setRolePermissions((prev) => ({ ...prev, [role]: rows.map((r: any) => (r as any).permission.key) }));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => { if (isSuperAdmin) void reloadPermissions(); }, [isSuperAdmin, reloadPermissions]);
  useEffect(() => { if (selectedRole) void reloadRolePermissions(selectedRole); }, [selectedRole, reloadRolePermissions]);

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
  }

  async function createPermission(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      await superAdminApi.createPermission({ key: newKey, name: newName, category: newCategory });
      setNewKey(''); setNewName(''); setNewCategory('');
      setNotice('Izin berhasil dibuat.');
      await reloadPermissions();
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal membuat izin.');
    } finally {
      setBusy(false);
    }
  }

  async function assignPermission(role: string, permissionKey: string) {
    setBusy(true);
    try {
      await superAdminApi.assignPermissionToRole(role as any, { permissionKey });
      setNotice('Izin ditetapkan ke peran.');
      await reloadRolePermissions(role);
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal menetapkan izin.');
    } finally {
      setBusy(false);
    }
  }

  async function revokePermission(role: string, permissionKey: string) {
    setBusy(true);
    try {
      await superAdminApi.revokePermissionFromRole(role as any, permissionKey);
      setNotice('Izin dicabut dari peran.');
      await reloadRolePermissions(role);
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal mencabut izin.');
    } finally {
      setBusy(false);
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

  const roles: { value: string; label: string }[] = [
    { value: 'PLATFORM_SUPER_ADMIN', label: 'Platform Super Admin' },
    { value: 'ADMIN', label: 'Administrator' },
    { value: 'BILLING_ADMIN', label: 'Billing Administrator' },
    { value: 'ANALYST', label: 'Analyst' },
  ];

  return (
    <main className="admin-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Platform · Permissions</div>
          <h1>Manajemen Izin & Peran</h1>
          <p>Kelola izin platform dan mapping izin ke peran administrator.</p>
        </div>
        <button type="button" className="button button-outline" onClick={handleLogout}><LogOut size={14} /> {user.email}</button>
      </div>

      {error ? <p className="admin-alert admin-alert-error" role="alert">{error}</p> : null}
      {notice ? <p className="admin-alert admin-alert-ok" role="status">{notice}</p> : null}

      <div className="admin-card">
        <div className="admin-card-head">
          <h2><Key size={15} /> Izin Baru</h2>
        </div>
        <form className="admin-form" onSubmit={createPermission}>
          <label>Key<input type="text" value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder="platform.admins.read" required /></label>
          <label>Nama<input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Read Administrators" required /></label>
          <label>Kategori<input type="text" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="PLATFORM" required /></label>
          <button type="submit" className="button button-primary" disabled={busy}><Plus size={14} /> Buat Izin</button>
        </form>
      </div>

      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Izin per Peran</h2>
        </div>
        <div className="admin-role-grid">
          {roles.map((r) => {
            const perms = rolePermissions[r.value] ?? [];
            const allKeys = permissions.map((p) => p.key);
            const available = allKeys.filter((k) => !perms.includes(k));
            return (
              <div key={r.value} className="admin-role-card">
                <div className="admin-role-card-head">
                  <strong>{r.label}</strong>
                  <span className="admin-hint">{perms.length} izin</span>
                </div>
                <div className="admin-role-perms">
                  {available.map((pk) => (
                    <button key={pk} type="button" className="admin-perm-chip" onClick={() => assignPermission(r.value, pk)} disabled={busy}>
                      + {pk}
                    </button>
                  ))}
                  {perms.map((pk) => (
                    <button key={pk} type="button" className="admin-perm-chip admin-perm-chip-removed" onClick={() => revokePermission(r.value, pk)} disabled={busy}>
                      − {pk}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
