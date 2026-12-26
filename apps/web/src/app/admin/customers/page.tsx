'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCw, Trash2, Edit3, User, CircleHelp, ArrowRight } from 'lucide-react';
import { customersApi, type CustomerLifecycle } from './api';
import { activitiesApi, notesApi, followUpsApi } from './related-api';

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

export default function CustomersPage() {
  const [lifecycles, setLifecycles] = useState<CustomerLifecycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<CustomerLifecycle | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    stage: 'LEAD',
    classification: '',
    industry: '',
    source: '',
    sourceDetail: '',
    accountManagerId: '',
    estimatedValueMinor: '',
    currency: 'IDR',
    expectedCloseDate: '',
    notes: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await customersApi.listLifecycles();
      setLifecycles(data);
    } catch (cause: any) {
      setError(cause instanceof Error ? cause.message : 'Gagal memuat pelanggan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await customersApi.createLifecycle({ data: { ...createForm } });
      setShowCreate(false);
      setCreateForm({
        stage: 'LEAD', classification: '', industry: '', source: '',
        sourceDetail: '', accountManagerId: '', estimatedValueMinor: '',
        currency: 'IDR', expectedCloseDate: '', notes: '',
      });
      await load();
    } catch (cause: any) {
      alert(cause instanceof Error ? cause.message : 'Gagal membuat siklus pelanggan.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus siklus pelanggan ini?')) return;
    try {
      await customersApi.deleteLifecycle(id);
      await load();
      if (selected?.id === id) setSelected(null);
    } catch (cause: any) {
      alert(cause instanceof Error ? cause.message : 'Gagal menghapus.');
    }
  };

  useEffect(() => { void load(); }, [load]);

  if (loading) {
    return (
      <div className="page-loading">
        <RefreshCw size={18} className="spin" /> Memuat…
      </div>
    );
  }

  return (
    <main className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Pelanggan · Manajemen Master Data</div>
          <h1>Siklus Pelanggan</h1>
          <p>Kelola siklus hidup pelanggan dari calon hingga pelanggan setia.</p>
        </div>
        <button
          type="button"
          className="button button-primary"
          onClick={() => setShowCreate(true)}
        >
          <Plus size={14} /> Tambah Pelanggan
        </button>
      </div>

      {error && (
        <p className="alert alert-error" role="alert">{error}</p>
      )}

      {showCreate && (
        <div className="card">
          <div className="card-head"><h2>Tambah Siklus Pelanggan</h2></div>
          <form className="form" onSubmit={handleCreate}>
            <label>
              Tahap
              <select value={createForm.stage} onChange={(e) => setCreateForm({ ...createForm, stage: e.target.value })}>
                {Object.entries(STAGE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </label>
            <label>
              Klasifikasi
              <input value={createForm.classification} onChange={(e) => setCreateForm({ ...createForm, classification: e.target.value })} placeholder="SMALLHOLDER / COMMERCIAL / ENTERPRISE / COOPERATIVE" />
            </label>
            <label>
              Industri
              <input value={createForm.industry} onChange={(e) => setCreateForm({ ...createForm, industry: e.target.value })} placeholder="Contoh: Pertanian" />
            </label>
            <label>
              Sumber
              <select value={createForm.source} onChange={(e) => setCreateForm({ ...createForm, source: e.target.value })}>
                <option value="">—</option>
                <option value="WEBSITE">Website</option>
                <option value="REFERRAL">Referral</option>
                <option value="MARKETING_CAMPAIGN">Kampanye Pemasaran</option>
                <option value="DIRECT_SALES">Penjualan Langsung</option>
                <option value="PARTNER">Partner</option>
                <option value="EVENT">Event</option>
              </select>
            </label>
            <label>
              Estimasi Nilai (minor units)
              <input type="number" value={createForm.estimatedValueMinor} onChange={(e) => setCreateForm({ ...createForm, estimatedValueMinor: e.target.value })} />
            </label>
            <label>
              Mata Uang
              <input value={createForm.currency} onChange={(e) => setCreateForm({ ...createForm, currency: e.target.value })} />
            </label>
            <label>
              Tanggal Tutupan Diperkirakan
              <input type="datetime-local" value={createForm.expectedCloseDate} onChange={(e) => setCreateForm({ ...createForm, expectedCloseDate: e.target.value })} />
            </label>
            <label>
              Catatan
              <textarea value={createForm.notes} onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })} />
            </label>
            <button type="submit" className="button button-primary">Simpan</button>
            <button type="button" className="button button-outline" onClick={() => setShowCreate(false)}>Batal</button>
          </form>
        </div>
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Pelanggan</th>
              <th>Tahap</th>
              <th>Klasifikasi</th>
              <th>Nilai</th>
              <th>Tutupan</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {lifecycles.map((l) => (
              <tr key={l.id}>
                <td>
                  <div className="cell-primary">{l.customerId ?? '—'}</div>
                  <div className="cell-muted">{l.industry ?? '-'}</div>
                </td>
                <td>
                  <span className="badge badge-stage">{stageLabel(l.stage)}</span>
                </td>
                <td className="cell-muted">
                  {l.estimatedValueMinor != null ? `${l.estimatedValueMinor.toLocaleString()} ${l.currency}` : '—'}
                </td>
                <td className="cell-muted">{l.expectedCloseDate ?? '—'}</td>
                <td>
                  <button
                    type="button"
                    className="button button-outline button-sm"
                    onClick={() => setSelected(l)}
                  >
                    <ArrowRight size={12} /> Detail
                  </button>
                  <button
                    type="button"
                    className="button button-outline button-sm"
                    onClick={() => handleDelete(l.id)}
                  >
                    <Trash2 size={12} />
                  </button>
                </td>
              </tr>
            ))}
            {lifecycles.length === 0 && (
              <tr><td colSpan={6} className="cell-muted">Belum ada data siklus pelanggan.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="card">
          <div className="card-head">
            <h2>Detail: {stageLabel(selected.stage)}</h2>
            <button type="button" className="button button-outline button-sm" onClick={() => setSelected(null)}>
              <CircleHelp size={12} /> Kembali
            </button>
          </div>
          <CustomerDetailView lifecycle={selected} />
        </div>
      )}
    </main>
  );
}

function CustomerDetailView({ lifecycle }: { lifecycle: CustomerLifecycle }) {
  const [activities, setActivities] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [followUps, setFollowUps] = useState<any[]>([]);
  const [tab, setTab] = useState<'activities' | 'notes' | 'followups'>('activities');

  useEffect(() => {
    activitiesApi.list(lifecycle.id).then(setActivities).catch(() => {});
    notesApi.list(lifecycle.id).then(setNotes).catch(() => {});
    followUpsApi.list(lifecycle.id).then(setFollowUps).catch(() => {});
  }, [lifecycle.id]);

  return (
    <div className="detail-view">
      <div className="detail-grid">
        <div className="detail-card">
          <h3>Informasi</h3>
          <table className="detail-table">
            <tr><td>ID</td><td>{lifecycle.id}</td></tr>
            <tr><td>Tahap</td><td>{stageLabel(lifecycle.stage)}</td></tr>
            <tr><td>Klasifikasi</td><td>{lifecycle.classification ?? '—'}</td></tr>
            <tr><td>Industri</td><td>{lifecycle.industry ?? '—'}</td></tr>
            <tr><td>Sumber</td><td>{lifecycle.source ?? '—'}</td></tr>
            <tr><td>Akun Manager</td><td>{lifecycle.accountManagerId ?? '—'}</td></tr>
            <tr><td>Mata Uang</td><td>{lifecycle.currency}</td></tr>
            <tr><td>Dibuat pada</td><td>{lifecycle.createdAt}</td></tr>
          </table>
        </div>
        <div className="detail-card">
          <h3>Aksi Tahap</h3>
          <div className="action-group">
            <button type="button" className="button button-primary" onClick={() => {
              const next = advanceStage(lifecycle.stage);
              if (next) {
                customersApi.updateStage(lifecycle.id, { stage: next }).then(() => { window.location.reload(); });
              }
            }}>
              {`Maju ke ${nextStageLabel(lifecycle.stage)}`}
            </button>
            <button type="button" className="button button-outline" onClick={() => {
              const stage = window.prompt('Masukkan tahap baru:', lifecycle.stage);
              if (stage) {
                customersApi.updateStage(lifecycle.id, { stage }).then(() => { window.location.reload(); });
              }
            }}>
              Ubah Tahap
            </button>
          </div>
        </div>
      </div>

      <div className="tab-group">
        <button type="button" className={`tab-btn ${tab === 'activities' ? 'active' : ''}`} onClick={() => setTab('activities')}>
          Aktivitas
        </button>
        <button type="button" className={`tab-btn ${tab === 'notes' ? 'active' : ''}`} onClick={() => setTab('notes')}>
          Catatan
        </button>
        <button type="button" className={`tab-btn ${tab === 'followups' ? 'active' : ''}`} onClick={() => setTab('followups')}>
          Follow-up
        </button>
      </div>

      {tab === 'activities' && (
        <div className="card">
          <div className="card-head"><h3>Aktivitas</h3></div>
          <div className="list-wrap">
            {activities.length === 0 ? <p className="cell-muted">Belum ada aktivitas.</p> : (
              <ul>
                {activities.map((a) => (
                  <li key={a.id} className="list-item">
                    <strong>{a.subject}</strong> <span className="cell-muted">· {a.activityType}</span>
                    <p className="cell-muted">{a.description ?? ''}</p>
                    <div className="cell-muted">{new Date(a.activityDate).toLocaleString()}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === 'notes' && (
        <div className="card">
          <div className="card-head"><h3>Catatan</h3></div>
          <div className="list-wrap">
            {notes.length === 0 ? <p className="cell-muted">Belum ada catatan.</p> : (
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
      )}

      {tab === 'followups' && (
        <div className="card">
          <div className="card-head"><h3>Follow-up</h3></div>
          <div className="list-wrap">
            {followUps.length === 0 ? <p className="cell-muted">Belum ada follow-up.</p> : (
              <ul>
                {followUps.map((f: any) => (
                  <li key={f.id} className="list-item">
                    <strong>{f.subject}</strong> <span className="badge">{f.status}</span>
                    <p className="cell-muted">{f.notes ?? ''}</p>
                    <div className="cell-muted">{new Date(f.dueDate).toLocaleString()}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function advanceStage(stage: string): string | null {
  const idx = STAGE_ORDER.indexOf(stage);
  return idx >= 0 && idx < STAGE_ORDER.length - 1 ? STAGE_ORDER[idx + 1] : null;
}

function nextStageLabel(stage: string): string {
  const next = advanceStage(stage);
  return next ? STAGE_LABELS[next] ?? next : '—';
}




