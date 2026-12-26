'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Ticket, FileText, Bell, ShieldAlert, Clock, Building2 } from 'lucide-react';
import { portalApi } from './api';

const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Terbuka',
  ASSIGNED: 'Ditugaskan',
  IN_PROGRESS: 'Diproses',
  WAITING_FOR_CUSTOMER: 'Menunggu Anda',
  RESOLVED: 'Diselesaikan',
  CLOSED: 'Ditutup',
};

export default function PortalPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [orgProfile, setOrgProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [t, n, d, p] = await Promise.allSettled([
        portalApi.listTickets(),
        portalApi.listNotifications(),
        portalApi.listDocuments(),
        portalApi.getOrgProfile(),
      ]);
      if (t.status === 'fulfilled') setTickets(t.value);
      if (n.status === 'fulfilled') setNotifications(n.value);
      if (d.status === 'fulfilled') setDocuments(d.value);
      if (p.status === 'fulfilled') setOrgProfile(p.value);
    } catch (cause: any) {
      setError(cause instanceof Error ? cause.message : 'Gagal memuat portal.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const openTickets = tickets.filter((t: any) => t.status !== 'RESOLVED' && t.status !== 'CLOSED');
  const unreadNotifications = notifications.filter((n: any) => !n.isRead);

  if (loading) {
    return (
      <div className="page-loading">
        <RefreshCw size={18} className="spin" /> Memuat…
      </div>
    );
  }

  return (
    <main className="page portal-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Portal Pelanggan</div>
          <h1>Dasbor Pelanggan</h1>
          <p>{orgProfile ? `Selamat datang, ${orgProfile.businessType ?? 'Pelanggan'}` : 'Selamat datang di portal pelanggan.'}</p>
        </div>
      </div>

      {error && (
        <p className="alert alert-error" role="alert">{error}</p>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{tickets.length}</div>
          <div className="stat-label">Total Tiket</div>
          <Ticket size={16} />
        </div>
        <div className="stat-card">
          <div className="stat-value">{openTickets.length}</div>
          <div className="stat-label">Tiket Terbuka</div>
          <Clock size={16} />
        </div>
        <div className="stat-card">
          <div className="stat-value">{unreadNotifications.length}</div>
          <div className="stat-label">Notifikasi Belum Dibaca</div>
          <Bell size={16} />
        </div>
        <div className="stat-card">
          <div className="stat-value">{documents.length}</div>
          <div className="stat-label">Dokumen</div>
          <FileText size={16} />
        </div>
      </div>

      <div className="portal-grid">
        <div className="portal-card">
          <div className="card-head">
            <h2>Tiket Saya</h2>
            <span className="card-sub">{tickets.length} tiket</span>
          </div>
          <div className="list-wrap">
            {tickets.length === 0 ? (
              <p className="cell-muted">Belum ada tiket dukungan.</p>
            ) : (
              <ul>
                {tickets.slice(0, 5).map((t: any) => (
                  <li key={t.id} className="list-item">
                    <div>
                      <strong>{t.subject}</strong>
                      <div className="cell-muted">{t.ticketNumber}</div>
                    </div>
                    <span className={`badge badge-status badge-${t.status.toLowerCase()}`}>{STATUS_LABELS[t.status] ?? t.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="portal-card">
          <div className="card-head">
            <h2>Notifikasi</h2>
            <span className="card-sub">{unreadNotifications.length} belum dibaca</span>
          </div>
          <div className="list-wrap">
            {notifications.length === 0 ? (
              <p className="cell-muted">Belum ada notifikasi.</p>
            ) : (
              <ul>
                {notifications.slice(0, 5).map((n: any) => (
                  <li key={n.id} className="list-item">
                    <strong>{n.title}</strong>
                    <div className="cell-muted">{n.content}</div>
                    <span className={`badge ${n.isRead ? 'badge-read' : 'badge-unread'}`}>{n.isRead ? 'Dibaca' : 'Baru'}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="portal-card">
          <div className="card-head">
            <h2>Dokumen</h2>
            <span className="card-sub">{documents.length} dokumen</span>
          </div>
          <div className="list-wrap">
            {documents.length === 0 ? (
              <p className="cell-muted">Belum ada dokumen.</p>
            ) : (
              <ul>
                {documents.slice(0, 5).map((d: any) => (
                  <li key={d.id} className="list-item">
                    <strong>{d.fileName}</strong>
                    <div className="cell-muted">{d.category}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="portal-card">
          <div className="card-head">
            <h2>Profil Organisasi</h2>
            <span className="card-sub">{orgProfile ? orgProfile.status ?? 'Aktif' : '—'}</span>
          </div>
          <div className="list-wrap">
            {orgProfile ? (
              <ul>
                <li className="list-item">
                  <strong>Tipe Bisnis</strong>
                  <div className="cell-muted">{orgProfile.businessType ?? '—'}</div>
                </li>
                <li className="list-item">
                  <strong>Industri</strong>
                  <div className="cell-muted">{orgProfile.industry ?? '—'}</div>
                </li>
                <li className="list-item">
                  <strong>NPWP</strong>
                  <div className="cell-muted">{orgProfile.taxId ?? '—'}</div>
                </li>
                <li className="list-item">
                  <strong>Situs Web</strong>
                  <div className="cell-muted">{orgProfile.website ?? '—'}</div>
                </li>
              </ul>
            ) : (
              <p className="cell-muted">Profil belum tersedia.</p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}




