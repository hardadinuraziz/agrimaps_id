'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCw, Trash2, Edit3, User, CircleHelp, Ticket, MessageCircle, Check, X } from 'lucide-react';
import { supportApi, type SupportTicket } from './api';

const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Terbuka',
  ASSIGNED: 'Ditugaskan',
  IN_PROGRESS: 'Diproses',
  WAITING_FOR_CUSTOMER: 'Menunggu Pelanggan',
  RESOLVED: 'Diselesaikan',
  CLOSED: 'Ditutup',
};

const PRIORITY_LABELS: Record<string, string> = {
  LOW: 'Rendah',
  NORMAL: 'Normal',
  HIGH: 'Tinggi',
  CRITICAL: 'Kritis',
};

export default function SupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<SupportTicket | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    subject: '',
    description: '',
    category: 'TECHNICAL',
    priority: 'NORMAL',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await supportApi.listTickets();
      setTickets(data);
    } catch (cause: any) {
      setError(cause instanceof Error ? cause.message : 'Gagal memuat tiket dukungan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await supportApi.createTicket({ data: { ...createForm } });
      setShowCreate(false);
      setCreateForm({ subject: '', description: '', category: 'TECHNICAL', priority: 'NORMAL' });
      await load();
    } catch (cause: any) {
      alert(cause instanceof Error ? cause.message : 'Gagal membuat tiket.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus tiket ini?')) return;
    try {
      await supportApi.deleteTicket(id);
      await load();
      if (selected?.id === id) setSelected(null);
    } catch (cause: any) {
      alert(cause instanceof Error ? cause.message : 'Gagal menghapus.');
    }
  };

  const statusLabel = (s: string) => STATUS_LABELS[s] || s;
  const priorityLabel = (p: string) => PRIORITY_LABELS[p] || p;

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
          <div className="eyebrow">Dukungan · Tiket Pelanggan</div>
          <h1>Tiket Dukungan</h1>
          <p>Kelola tiket dukungan dari pembuatan hingga penutupan.</p>
        </div>
        <button
          type="button"
          className="button button-primary"
          onClick={() => setShowCreate(true)}
        >
          <Plus size={14} /> Buat Tiket
        </button>
      </div>

      {error && (
        <p className="alert alert-error" role="alert">{error}</p>
      )}

      {showCreate && (
        <div className="card">
          <div className="card-head"><h2>Buat Tiket Dukungan</h2></div>
          <form className="form" onSubmit={handleCreate}>
            <label>
              Subjek
              <input value={createForm.subject} onChange={(e) => setCreateForm({ ...createForm, subject: e.target.value })} required />
            </label>
            <label>
              Deskripsi
              <textarea value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} required />
            </label>
            <label>
              Kategori
              <select value={createForm.category} onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}>
                <option value="TECHNICAL">Teknis</option>
                <option value="BILLING">Tagihan</option>
                <option value="ACCESS">Akses</option>
                <option value="FEATURE_REQUEST">Permintaan Fitur</option>
                <option value="BUG_REPORT">Laporkan Bug</option>
                <option value="GENERAL">Umum</option>
              </select>
            </label>
            <label>
              Prioritas
              <select value={createForm.priority} onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value })}>
                <option value="LOW">Rendah</option>
                <option value="NORMAL">Normal</option>
                <option value="HIGH">Tinggi</option>
                <option value="CRITICAL">Kritis</option>
              </select>
            </label>
            <button type="submit" className="button button-primary">Buat Tiket</button>
            <button type="button" className="button button-outline" onClick={() => setShowCreate(false)}>Batal</button>
          </form>
        </div>
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Tiket</th>
              <th>Subjek</th>
              <th>Status</th>
              <th>Prioritas</th>
              <th>Kategori</th>
              <th>Dibuat</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((t) => (
              <tr key={t.id}>
                <td>
                  <div className="cell-primary">{t.ticketNumber}</div>
                  <div className="cell-muted">{t.requesterId}</div>
                </td>
                <td>{t.subject}</td>
                <td><span className={`badge badge-status badge-${t.status.toLowerCase()}`}>{statusLabel(t.status)}</span></td>
                <td><span className={`badge badge-priority badge-${t.priority.toLowerCase()}`}>{priorityLabel(t.priority)}</span></td>
                <td className="cell-muted">{t.category}</td>
                <td className="cell-muted">{t.createdAt}</td>
                <td>
                  <button
                    type="button"
                    className="button button-outline button-sm"
                    onClick={() => setSelected(t)}
                  >
                    <Ticket size={12} /> Detail
                  </button>
                  <button
                    type="button"
                    className="button button-outline button-sm"
                    onClick={() => handleDelete(t.id)}
                  >
                    <Trash2 size={12} />
                  </button>
                </td>
              </tr>
            ))}
            {tickets.length === 0 && (
              <tr><td colSpan={7} className="cell-muted">Belum ada tiket dukungan.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="card">
          <div className="card-head">
            <h2>Detail: {selected.ticketNumber}</h2>
            <button type="button" className="button button-outline button-sm" onClick={() => setSelected(null)}>
              <CircleHelp size={12} /> Kembali
            </button>
          </div>
          <TicketDetailView ticket={selected} />
        </div>
      )}
    </main>
  );
}

function TicketDetailView({ ticket }: { ticket: SupportTicket }) {
  return (
    <div className="detail-view">
      <div className="detail-grid">
        <div className="detail-card">
          <h3>Informasi Tiket</h3>
          <table className="detail-table">
            <tr><td>ID</td><td>{ticket.id}</td></tr>
            <tr><td>Nomor Tiket</td><td>{ticket.ticketNumber}</td></tr>
            <tr><td>Subjek</td><td>{ticket.subject}</td></tr>
            <tr><td>Deskripsi</td><td>{ticket.description}</td></tr>
            <tr><td>Kategori</td><td>{ticket.category}</td></tr>
            <tr><td>Prioritas</td><td>{PRIORITY_LABELS[ticket.priority] ?? ticket.priority}</td></tr>
            <tr><td>Status</td><td>{STATUS_LABELS[ticket.status] ?? ticket.status}</td></tr>
            <tr><td>Requester</td><td>{ticket.requesterId}</td></tr>
            <tr><td>Assignee</td><td>{ticket.assigneeId ?? '—'}</td></tr>
            <tr><td>SLA Due</td><td>{ticket.slaDueAt ?? '—'}</td></tr>
            <tr><td>Dibuat pada</td><td>{ticket.createdAt}</td></tr>
          </table>
        </div>
        <div className="detail-card">
          <h3>Aksi</h3>
          <div className="action-group">
            {ticket.status === 'OPEN' && (
              <>
                <button type="button" className="button button-primary" onClick={() => {
                  const assignee = window.prompt('Masukkan user ID assignee:');
                  if (assignee) {
                    supportApi.assignTicket(ticket.id, assignee).then(() => { window.location.reload(); });
                  }
                }}>
                  <User size={14} /> Tetapkan Assignee
                </button>
                <button type="button" className="button button-outline" onClick={() => {
                  supportApi.resolveTicket(ticket.id).then(() => { window.location.reload(); });
                }}>
                  <Check size={14} /> Tandai Diselesaikan
                </button>
              </>
            )}
            {ticket.status === 'RESOLVED' && (
              <button type="button" className="button button-outline" onClick={() => {
                supportApi.closeTicket(ticket.id).then(() => { window.location.reload(); });
              }}>
                <X size={14} /> Tutup Tiket
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h3>Komentar</h3></div>
        <div className="list-wrap">
          <p className="cell-muted">Fitur komentar tersedia melalui API backend.</p>
        </div>
      </div>
    </div>
  );
}




