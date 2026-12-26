'use client';

import { useEffect, useState } from 'react';
import {
  ClipboardList,
  Search,
  AlertTriangle,
  Calendar,
  Plus,
  Trash2,
  Edit3,
  RefreshCw,
} from 'lucide-react';
import { agricultureApi } from '../agriculture/api';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type WorkOrder = {
  id: string;
  organizationId: string;
  fieldId?: string | null;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  scheduledDate?: string | null;
  completedDate?: string | null;
  assignedToId?: string | null;
  cost?: number | null;
  createdAt: string;
  updatedAt: string;
};

type WorkOrdersResponse = {
  workOrders?: WorkOrder[];
  pagination?: { page: number; limit: number; total: number; totalPages: number };
};

type WorkOrderStats = {
  total: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
};

const WORK_ORDER_STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
const WORK_ORDER_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export default function WorkOrdersPage() {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [stats, setStats] = useState<WorkOrderStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orgId, setOrgId] = useState<string>('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState<{
    fieldId: string;
    title: string;
    description: string;
    status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    scheduledDate: string;
    assignedToId: string;
    cost: string;
  }>({
    fieldId: '',
    title: '',
    description: '',
    status: 'PENDING',
    priority: 'MEDIUM',
    scheduledDate: '',
    assignedToId: '',
    cost: '',
  });

  useEffect(() => {
    let active = true;

    const storedOrg = localStorage.getItem('agri_org_id');
    if (storedOrg) setOrgId(storedOrg);

    if (!orgId) {
      setLoading(false);
      return;
    }

    const loadData = async () => {
      try {
        const [data, statData] = await Promise.all([
          agricultureApi.listWorkOrders(orgId),
          agricultureApi.getWorkOrderStats(orgId),
        ]);
        if (active) {
          setWorkOrders((data.workOrders ?? []) as WorkOrder[]);
          setStats(statData as WorkOrderStats);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat pekerjaan.');
          setLoading(false);
        }
      }
    };

    loadData();

    return () => { active = false; };
  }, [orgId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !createForm.title) return;

    try {
      await agricultureApi.createWorkOrder({
        organizationId: orgId,
        fieldId: createForm.fieldId || undefined,
        title: createForm.title,
        description: createForm.description || undefined,
        status: createForm.status,
        priority: createForm.priority,
        scheduledDate: createForm.scheduledDate || undefined,
        assignedToId: createForm.assignedToId || undefined,
        cost: createForm.cost ? Number(createForm.cost) : undefined,
      });
      setShowCreateForm(false);
      setCreateForm({
        fieldId: '', title: '', description: '', status: 'PENDING',
        priority: 'MEDIUM', scheduledDate: '', assignedToId: '', cost: '',
      });
      window.location.reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat pekerjaan.');
    }
  };

  const handleDelete = async (workOrderId: string) => {
    if (!confirm('Yakin ingin menghapus pekerjaan ini?')) return;
    try {
      await agricultureApi.deleteWorkOrder(workOrderId);
      window.location.reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus pekerjaan.');
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'status-completed';
      case 'IN_PROGRESS': return 'status-inprogress';
      case 'PENDING': return 'status-pending';
      case 'CANCELLED': return 'status-cancelled';
      default: return 'status-unknown';
    }
  };

  if (loading) {
    return (
      <div className="work-orders-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat pekerjaan…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="work-orders-empty">
        <AlertTriangle size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="work-orders-page">
      <section className="work-orders-hero">
        <h1>Manajemen Pekerjaan</h1>
        <p>Kelola perintah kerja, penjadwalan, dan penugasan tim.</p>
        <div className="org-selector">
          <label>Organisasi:</label>
          <input
            type="text"
            placeholder="Masukkan ID organisasi"
            value={orgId}
            onChange={(e) => {
              setOrgId(e.target.value);
              localStorage.setItem('agri_org_id', e.target.value);
            }}
          />
        </div>
        <div className="page-actions">
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateForm(!showCreateForm)}
          >
            <Plus size={16} /> Tambah Pekerjaan
          </button>
        </div>
      </section>

      {stats && (
        <div className="wo-stats">
          <div className="stat-card">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Pekerjaan</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.byStatus.COMPLETED || 0}</div>
            <div className="stat-label">Selesai</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.byPriority.HIGH || 0} + {stats.byPriority.URGENT || 0}</div>
            <div className="stat-label">Prioritas Tinggi</div>
          </div>
        </div>
      )}

      {showCreateForm && (
        <div className="create-form">
          <h3>Tambah Pekerjaan Baru</h3>
          <form onSubmit={handleCreate}>
            <div className="form-grid">
              <div className="form-group">
                <label>Field ID (opsional):</label>
                <input
                  type="text"
                  value={createForm.fieldId}
                  onChange={(e) => setCreateForm({ ...createForm, fieldId: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Judul:</label>
                <input
                  type="text"
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Deskripsi:</label>
                <textarea
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  rows={3}
                />
              </div>
              <div className="form-group">
                <label>Status:</label>
                <select
                  value={createForm.status}
                  onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' })}
                >
                  {WORK_ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Prioritas:</label>
                <select
                  value={createForm.priority}
                  onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' })}
                >
                  {WORK_ORDER_PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Tanggal Terjadwal:</label>
                <input
                  type="date"
                  value={createForm.scheduledDate}
                  onChange={(e) => setCreateForm({ ...createForm, scheduledDate: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Assigned To ID (opsional):</label>
                <input
                  type="text"
                  value={createForm.assignedToId}
                  onChange={(e) => setCreateForm({ ...createForm, assignedToId: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Biaya (opsional):</label>
                <input
                  type="number"
                  value={createForm.cost}
                  onChange={(e) => setCreateForm({ ...createForm, cost: e.target.value })}
                />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">Simpan</button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowCreateForm(false)}>Batal</button>
            </div>
          </form>
        </div>
      )}

      {workOrders.length === 0 ? (
        <p className="empty-state">
          Belum ada pekerjaan. Tambahkan pekerjaan baru di atas.
        </p>
      ) : (
        <div className="work-orders-list">
          {workOrders.map((wo) => (
            <div key={wo.id} className="work-order-item">
              <div className="work-order-info">
                <div className="work-order-title">{wo.title}</div>
                {wo.description && (
                  <div className="work-order-desc">{wo.description}</div>
                )}
                <div className="work-order-meta">
                  <span>Status: {wo.status}</span>
                  <span>Prioritas: {wo.priority}</span>
                  {wo.fieldId && <span>Ladang: {wo.fieldId}</span>}
                  {wo.assignedToId && <span>Assigned: {wo.assignedToId}</span>}
                </div>
                {wo.scheduledDate && (
                  <div className="work-order-date">
                    Jadwal: {new Date(wo.scheduledDate).toLocaleDateString('id-ID')}
                  </div>
                )}
                {wo.completedDate && (
                  <div className="work-order-completed">
                    Selesai: {new Date(wo.completedDate).toLocaleDateString('id-ID')}
                  </div>
                )}
                {wo.cost !== undefined && wo.cost !== null && (
                  <div className="work-order-cost">
                    Biaya: Rp {wo.cost.toLocaleString('id-ID')}
                  </div>
                )}
              </div>
              <div className={`priority-badge priority-${wo.priority.toLowerCase()} ${statusColor(wo.status)}`}>
                {wo.priority}
              </div>
              <div className="work-order-actions">
                <button
                  className="btn btn-danger btn-small"
                  onClick={() => handleDelete(wo.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}




