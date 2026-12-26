'use client';

import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, LogOut, ShieldAlert, Clock, CreditCard, FileText } from 'lucide-react';
import {
  ApiError,
  clearAuth,
  fetchMe,
  formatRole,
  getToken,
  login,
  superAdminApi,
  type AuthUser,
  type PriceApprovalState,
  type PriceAuditEntry,
} from '../api';

export default function PricingPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authState, setAuthState] = useState<'loading' | 'ready'>('loading');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [pending, setPending] = useState<PriceApprovalState[]>([]);
  const [audit, setAudit] = useState<PriceAuditEntry[]>([]);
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
      const [p, a] = await Promise.all([
        superAdminApi.listPendingApprovals(),
        superAdminApi.listPricingAuditLog('50'),
      ]);
      setPending(p);
      setAudit(a);
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal memuat data persetujuan harga.');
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
  }

  function formatStatusBadge(status: string) {
    const map: Record<string, string> = {
      DRAFT: 'admin-badge-archived',
      PENDING_APPROVAL: 'admin-badge',
      APPROVED: 'admin-badge-published',
      PUBLISHED: 'admin-badge-published',
      ARCHIVED: 'admin-badge-archived',
    };
    return map[status] ?? 'admin-badge';
  }

  function displayStatus(status: string) {
    return status
      .split('_')
      .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
      .join(' ');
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
          <div className="eyebrow">Platform · Pricing Approvals</div>
          <h1>Persetujuan Harga</h1>
          <p>Tinjau dan setujui permintaan perubahan harga paket.</p>
        </div>
        <button type="button" className="button button-outline" onClick={handleLogout}><LogOut size={14} /> {user.email}</button>
      </div>

      {error ? <p className="admin-alert admin-alert-error" role="alert">{error}</p> : null}
      {notice ? <p className="admin-alert admin-alert-ok" role="status">{notice}</p> : null}

      <div className="admin-card">
        <div className="admin-card-head">
          <h2><Clock size={15} /> Menunggu Persetujuan</h2>
          <span className="admin-hint">{pending.length} permintaan</span>
        </div>
        {loading ? (
          <div className="admin-empty"><LoaderCircle size={16} className="spin" /> Memuat…</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Plan Price ID</th><th>Status</th><th>Diminta Oleh</th><th>Diminta Pada</th><th>Versi</th></tr>
              </thead>
              <tbody>
                {pending.map((p) => (
                  <tr key={p.planPriceId}>
                    <td><strong>{p.planPriceId}</strong></td>
                    <td><span className={`admin-badge ${formatStatusBadge(p.status)}`}>{displayStatus(p.status)}</span></td>
                    <td><small>{p.requestedBy ?? '—'}</small></td>
                    <td><small>{p.requestedAt ? new Date(p.requestedAt).toLocaleString('id-ID') : '—'}</small></td>
                    <td><small>{p.version}</small></td>
                  </tr>
                ))}
                {pending.length === 0 && <tr><td colSpan={5} className="admin-empty">Tidak ada permintaan pending.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="admin-card">
        <div className="admin-card-head">
          <h2><FileText size={15} /> Audit Log Harga</h2>
          <span className="admin-hint">{audit.length} entri terbaru</span>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Waktu</th><th>Plan Price ID</th><th>Aksi</th><th>Aktor</th></tr>
            </thead>
            <tbody>
              {audit.map((a) => (
                <tr key={a.id}>
                  <td><small>{new Date(a.createdAt).toLocaleString('id-ID')}</small></td>
                  <td><strong>{a.planPriceId}</strong></td>
                  <td>{a.action}</td>
                  <td><small>{a.actorId}</small></td>
                </tr>
              ))}
              {audit.length === 0 && <tr><td colSpan={4} className="admin-empty">Belum ada entri audit.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
