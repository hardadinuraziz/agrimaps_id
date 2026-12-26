'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ArrowLeft, Ticket, MessageCircle, Check, X, User, ShieldAlert, Clock, Trash2 } from 'lucide-react';
import { ticketDetailApi } from './api';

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
  URGENT: 'Kritis',
};

export default async function TicketDetailPage({
  params,
}: { params: Promise<{ ticketId: string }> }) {
  const { ticketId } = await params;
  const [ticket, setTicket] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const t = await ticketDetailApi.getTicket(ticketId);
      setTicket(t);
    } catch (cause: any) {
      setError(cause instanceof Error ? cause.message : 'Gagal memuat detail tiket.');
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => { void load(); }, [load]);

  const handleAssign = async (assigneeId: string) => {
    try {
      await ticketDetailApi.assignTicket(ticketId, assigneeId);
      await load();
    } catch (cause: any) {
      alert(cause instanceof Error ? cause.message : 'Gagal menetapkan assignee.');
    }
  };

  const handleResolve = async () => {
    try {
      await ticketDetailApi.resolveTicket(ticketId);
      await load();
    } catch (cause: any) {
      alert(cause instanceof Error ? cause.message : 'Gagal menyelesaikan tiket.');
    }
  };

  const handleClose = async () => {
    try {
      await ticketDetailApi.closeTicket(ticketId);
      await load();
    } catch (cause: any) {
      alert(cause instanceof Error ? cause.message : 'Gagal menutup tiket.');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Hapus tiket ini?')) return;
    try {
      await ticketDetailApi.deleteTicket(ticketId);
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

  if (!ticket) {
    return (
      <div className="page-loading">
        <ShieldAlert size={18} /> Tiket tidak ditemukan.
      </div>
    );
  }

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
          <div className="eyebrow">Dukungan · Detail Tiket</div>
          <h1>Detail Tiket Dukungan</h1>
          <p>Kelola tiket dukungan dari pembuatan hingga penutupan.</p>
        </div>
      </div>

      {error && <p className="alert alert-error" role="alert">{error}</p>}

      <div className="detail-grid">
        <div className="detail-card">
          <h3>Informasi Tiket</h3>
          <table className="detail-table">
            <tr><td>ID</td><td>{ticket.id}</td></tr>
            <tr><td>Nomor Tiket</td><td>{ticket.ticketNumber}</td></tr>
            <tr><td>Subjek</td><td>{ticket.subject}</td></tr>
            <tr><td>Deskripsi</td><td>{ticket.description}</td></tr>
            <tr><td>Kategori</td><td>{ticket.category}</td></tr>
            <tr><td>Prioritas</td><td>
              <span className={`badge badge-priority badge-${ticket.priority.toLowerCase()}`}>
                {PRIORITY_LABELS[ticket.priority] ?? ticket.priority}
              </span>
            </td></tr>
            <tr><td>Status</td><td>
              <span className={`badge badge-status badge-${ticket.status.toLowerCase()}`}>
                {STATUS_LABELS[ticket.status] ?? ticket.status}
              </span>
            </td></tr>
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
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => {
                    const assignee = window.prompt('Masukkan user ID assignee:');
                    if (assignee) void handleAssign(assignee);
                  }}
                >
                  <User size={14} /> Tetapkan Assignee
                </button>
                <button
                  type="button"
                  className="button button-outline"
                  onClick={handleResolve}
                >
                  <Check size={14} /> Tandai Diselesaikan
                </button>
              </>
            )}
            {ticket.status === 'RESOLVED' && (
              <button
                type="button"
                className="button button-outline"
                onClick={handleClose}
              >
                <X size={14} /> Tutup Tiket
              </button>
            )}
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

      <div className="card">
        <div className="card-head"><h3>Komentar</h3></div>
        <div className="list-wrap">
          <p className="cell-muted">Fitur komentar tersedia melalui API backend.</p>
        </div>
      </div>
    </main>
  );
}




