'use client';

import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, LogOut, ShieldAlert, ShieldCheck, Send, ToggleRight } from 'lucide-react';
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

export default function MfaPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authState, setAuthState] = useState<'loading' | 'ready'>('loading');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaSetup, setMfaSetup] = useState<{ secret: string; qrCodeUrl: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const [tokenInput, setTokenInput] = useState('');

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
      const stats = await superAdminApi.getSecurityStats();
      setMfaEnabled(stats.mfaEnabled > 0);
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal memuat status MFA.');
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

  async function setupMfa() {
    setBusy(true);
    setError('');
    try {
      const result = await superAdminApi.setupMfa();
      setMfaSetup(result);
      setNotice('Kode rahasia MFA telah dibuat. Scan QR code dengan aplikasi authenticator.');
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal menyiapkan MFA.');
    } finally {
      setBusy(false);
    }
  }

  async function enableMfa() {
    if (!tokenInput) { setError('Masukkan kode verifikasi.'); return; }
    setBusy(true);
    try {
      await superAdminApi.enableMfa({ token: tokenInput });
      setMfaSetup(null);
      setMfaEnabled(true);
      setTokenInput('');
      setNotice('MFA telah diaktifkan.');
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal mengaktifkan MFA.');
    } finally {
      setBusy(false);
    }
  }

  async function disableMfa() {
    setBusy(true);
    try {
      await superAdminApi.disableMfa();
      setMfaEnabled(false);
      setNotice('MFA telah dinonaktifkan.');
    } catch (cause: any) {
      setError(cause instanceof ApiError ? cause.message : 'Gagal menonaktifkan MFA.');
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

  return (
    <main className="admin-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Platform · MFA</div>
          <h1>Multi-Factor Authentication</h1>
          <p>Pengaturan verifikasi dua langkah untuk akun Super Admin.</p>
        </div>
        <button type="button" className="button button-outline" onClick={handleLogout}><LogOut size={14} /> {user.email}</button>
      </div>

      {error ? <p className="admin-alert admin-alert-error" role="alert">{error}</p> : null}
      {notice ? <p className="admin-alert admin-alert-ok" role="status">{notice}</p> : null}

      <div className="admin-card">
        <div className="admin-card-head">
          <h2><ShieldCheck size={15} /> Status MFA</h2>
          <span className="admin-hint">{mfaEnabled ? 'Aktif' : 'Belum aktif'}</span>
        </div>
        <div className="admin-mfa-section">
          {mfaSetup ? (
            <div className="admin-mfa-setup">
              <div className="admin-mfa-qr">
                <img src={mfaSetup.qrCodeUrl} alt="QR Code MFA" className="admin-qr-img" />
              </div>
              <div className="admin-mfa-secret">
                <label>Kode Rahasia</label>
                <input type="text" readOnly value={mfaSetup.secret} className="admin-secret-input" />
              </div>
              <label>
                Token Verifikasi
                <input type="text" value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="6 digit kode" maxLength={6} required />
              </label>
              <button type="button" className="button button-primary" disabled={busy} onClick={enableMfa}>{busy ? <LoaderCircle size={14} className="spin" /> : null} Aktifkan MFA</button>
            </div>
          ) : mfaEnabled ? (
            <div className="admin-mfa-active">
              <p>MFA sudah aktif untuk akun ini.</p>
              <button type="button" className="button button-outline button-small" onClick={disableMfa}>Nonaktifkan MFA</button>
            </div>
          ) : (
            <div className="admin-mfa-inactive">
              <p>Belum ada MFA yang dikonfigurasi.</p>
              <button type="button" className="button button-primary" disabled={busy} onClick={setupMfa}>{busy ? <LoaderCircle size={14} className="spin" /> : null} Siapkan MFA</button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
