'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Trash2, Edit3, ArrowLeft, Ticket, FileText, ShieldAlert, Clock, Activity } from 'lucide-react';
import { customerDetailApi } from './api';
import { activitiesApi, notesApi, followUpsApi } from '../related-api';

const STAGE_LABELS: Record<string, string> = {
  LEAD: 'Calon',
  PROSPECT: 'Prospek',
  QUALIFIED: 'Kualifikasi',
  DEMO: 'Demo',
  NEGOTIATION: 'Negosiasi',
  CUSTOMER: 'Pelanggan',
  ONBOARDING: 'Onboarding',
  ACTIVE: 'Aktif',
  RENEWAL: 'Perenyataan Kembali',
  RETAINED: 'Tertahan',
  INACTIVE: 'Tidak Aktif',
  SUSPENDED: 'Dihentikan',
  CHURNED: 'Churn',
  ARCHIVED: 'Diarsipkan',
};

const STAGE_ORDER: string[] = ['LEAD','PROSPECT','QUALIFIED','DEMO','NEGOTIATION','CUSTOMER','ONBOARDING','ACTIVE','RENEWAL','RETAINED'];

const stageLabel = (stage: string) => STAGE_LABELS[stage] || stage;

export default async function CustomerDetailPage({
  params,
}: { params: Promise<{ customerId: string }> }) {
  const { customerId } = await params;
  const [lifecycle, setLifecycle] = useState<any>(null);
  const [activities, setActivities] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [followUps, setFollowUps] = useState<any[]>([]);
  const [healthScores, setHealthScores] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [l, a, n, f] = await Promise.all([
        customerDetailApi.getLifecycle(customerId),
        activitiesApi.list(customerId),
        notesApi.list(customerId),
        followUpsApi.list(customerId),
      ]);
      setLifecycle(l);
      setActivities(a);
      setNotes(n);
      setFollowUps(f);
    } catch (cause: any) {
      setError(cause instanceof Error ? cause.message : 'Gagal memuat detail pelanggan.');
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => { void load(); }, [load]);

  const handleAdvance = async () => {
    const next = advanceStage(lifecycle?.stage);
    if (!next) return;
    try {
      await customerDetailApi.updateStage(customerId, { stage: next });
      await load();
    } catch (cause: any) {
      alert(cause instanceof Error ? cause.message : 'Gagal maju tahap.');
    }
  };

  const handleUpdateStage = async (stage: string) => {
    try {
      await customerDetailApi.updateStage(customerId, { stage });
      await load();
    } catch (cause: any) {
      alert(cause instanceof Error ? cause.message : 'Gagal mengubah tahap.');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Hapus siklus pelanggan ini?')) return;
    try {
      await customerDetailApi.deleteLifecycle(customerId);
      // Navigate back handled by parent
    } catch (cause: any) {
      alert(cause instanceof Error ? cause.message : 'Gagal menghapus.');
    }
  };

  if (loading) {
    return (
      <div className="page-loading">
        <RefreshCw size={18} className="spin" /> Memuat…
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-loading">
        <ShieldAlert size={18} /> {error}
      </div>
    );
  }

  if (!lifecycle) {
    return (
      <div className="page-loading">
        <ShieldAlert size={18} /> Pelanggan tidak ditemukan.
      </div>
    );
  }

  const isFinal = STAGE_ORDER.indexOf(lifecycle.stage) >= STAGE_ORDER.length - 1;

  return (
    <main className="page">
      <div className="page-heading">
        <div>
          <button
            type="button"
            className="button button-outline button-sm"
            onClick={() => window.history.back()}
          >
            <ArrowLeft size={14} /> Kembali
          </button>
          <div className="eyebrow">Pelanggan · Detail</div>
          <h1>Detail Siklus Pelanggan</h1>
          <p>Kelola informasi lengkap siklus hidup pelanggan.</p>
        </div>
      </div>

      {error && <p className="alert alert-error" role="alert">{error}</p>}

      <div className="detail-grid">
        <div className="detail-card">
          <h3>Informasi Pelanggan</h3>
          <table className="detail-table">
            <tr><td>ID</td><td>{lifecycle.id}</td></tr>
            <tr><td>Tahap</td><td>
              <span className={`badge badge-stage badge-${lifecycle.stage.toLowerCase()}`}>
                {stageLabel(lifecycle.stage)}
              </span>
            </td></tr>
            <tr><td>Klasifikasi</td><td>{lifecycle.classification ?? '—'}</td></tr>
            <tr><td>Industri</td><td>{lifecycle.industry ?? '—'}</td></tr>
            <tr><td>Sumber</td><td>{lifecycle.source ?? '—'}</td></tr>
            <tr><td>Akun Manager</td><td>{lifecycle.accountManagerId ?? '—'}</td></tr>
            <tr><td>Nilai Estimasi</td><td>
              {lifecycle.estimatedValueMinor != null
                ? `${lifecycle.estimatedValueMinor.toLocaleString()} ${lifecycle.currency}`
                : '—'}
            </td></tr>
            <tr><td>Tanggal Tutupan</td><td>{lifecycle.expectedCloseDate ?? '—'}</td></tr>
            <tr><td>Dibuat pada</td><td>{lifecycle.createdAt}</td></tr>
          </table>
        </div>

        <div className="detail-card">
          <h3>Aksi Tahap</h3>
          <div className="action-group">
            {!isFinal && (
              <button
                type="button"
                className="button button-primary"
                onClick={handleAdvance}
              >
                <Activity size={14} /> Maju ke {stageLabel(advanceStage(lifecycle.stage) ?? '')}
              </button>
            )}
            <button
              type="button"
              className="button button-outline"
              onClick={() => {
                const stage = window.prompt('Masukkan tahap baru:', lifecycle.stage);
                if (stage) void handleUpdateStage(stage);
              }}
            >
              <Edit3 size={14} /> Ubah Tahap
            </button>
            <button
              type="button"
              className="button button-outline button-danger"
              onClick={handleDelete}
            >
              <Trash2 size={14} /> Hapus
            </button>
          </div>
        </div>
      </div>

      <div className="tab-group">
        <button type="button" className="tab-btn active" onClick={() => {}}>
          Aktivitas ({activities.length})
        </button>
        <button type="button" className="tab-btn" onClick={() => {}}>
          Catatan ({notes.length})
        </button>
        <button type="button" className="tab-btn" onClick={() => {}}>
          Follow-up ({followUps.length})
        </button>
      </div>

      <div className="card">
        <div className="card-head"><h3>Aktivitas Terkini</h3></div>
        <div className="list-wrap">
          {activities.length === 0 ? (
            <p className="cell-muted">Belum ada aktivitas.</p>
          ) : (
            <ul>
              {activities.slice(0, 10).map((a: any) => (
                <li key={a.id} className="list-item">
                  <strong>{a.subject}</strong>
                  <span className="cell-muted">· {a.activityType}</span>
                  <p className="cell-muted">{a.description ?? ''}</p>
                  <div className="cell-muted">
                    {new Date(a.activityDate).toLocaleString()}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h3>Catatan</h3></div>
        <div className="list-wrap">
          {notes.length === 0 ? (
            <p className="cell-muted">Belum ada catatan.</p>
          ) : (
            <ul>
              {notes.map((n: any) => (
                <li key={n.id} className="list-item">
                  <strong>{n.title}</strong>
                  <p>{n.content}</p>
                  <div className="cell-muted">{n.createdAt}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h3>Follow-up</h3></div>
        <div className="list-wrap">
          {followUps.length === 0 ? (
            <p className="cell-muted">Belum ada follow-up.</p>
          ) : (
            <ul>
              {followUps.map((f: any) => (
                <li key={f.id} className="list-item">
                  <strong>{f.subject}</strong>
                  <span className="badge">{f.status}</span>
                  <p className="cell-muted">{f.notes ?? ''}</p>
                  <div className="cell-muted">
                    {new Date(f.dueDate).toLocaleString()}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}

function advanceStage(stage: string): string | null {
  const idx = STAGE_ORDER.indexOf(stage);
  return idx >= 0 && idx < STAGE_ORDER.length - 1 ? STAGE_ORDER[idx + 1] : null;
}




