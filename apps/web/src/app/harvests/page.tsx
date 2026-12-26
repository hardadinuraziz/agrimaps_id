'use client';

import { useEffect, useState } from 'react';
import {
  Package,
  Search,
  AlertTriangle,
  Plus,
  Trash2,
  Edit3,
  RefreshCw,
  CheckCircle,
} from 'lucide-react';
import { agricultureApi } from '../agriculture/api';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type Harvest = {
  id: string;
  organizationId: string;
  farmId: string;
  fieldId: string;
  cropCycleId: string;
  harvestDate: string;
  harvestQuantity: number;
  unit: string;
  qualityGrade: string;
  rejectedQuantity?: number | null;
  acceptedQuantity?: number | null;
  batchCode?: string | null;
  responsibleUserId: string;
  evidenceUrl?: string | null;
  createdAt: string;
  updatedAt: string;
};

type HarvestsResponse = {
  harvests?: Harvest[];
  pagination?: { page: number; limit: number; total: number; totalPages: number };
};

const QUALITY_GRADES = ['GRADE_A', 'GRADE_B', 'GRADE_C', 'REJECTED'];

const GRADE_COLORS: Record<string, string> = {
  GRADE_A: 'bg-green-100 text-green-800',
  GRADE_B: 'bg-blue-100 text-blue-800',
  GRADE_C: 'bg-yellow-100 text-yellow-800',
  REJECTED: 'bg-red-100 text-red-800',
};

export default function HarvestsPage() {
  const [orgId, setOrgId] = useState<string>('');
  const [harvests, setHarvests] = useState<Harvest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState({
    farmId: '',
    fieldId: '',
    cropCycleId: '',
    harvestDate: '',
    harvestQuantity: '',
    unit: 'kg',
    qualityGrade: 'GRADE_A' as const,
    rejectedQuantity: '',
    acceptedQuantity: '',
    batchCode: '',
    responsibleUserId: '',
    evidenceUrl: '',
  });

  useEffect(() => {
    const stored = localStorage.getItem('agri_org_id');
    if (stored) setOrgId(stored);
  }, []);

  useEffect(() => {
    let active = true;

    if (!orgId) {
      setLoading(false);
      return;
    }

    const loadHarvests = async () => {
      try {
        setLoading(true);
        const data = await agricultureApi.listHarvests(orgId);
        if (active) {
          setHarvests((data.harvests ?? []) as Harvest[]);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat data panen.');
          setLoading(false);
        }
      }
    };

    loadHarvests();

    return () => { active = false; };
  }, [orgId]);

  const handleCreateHarvest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !createForm.farmId || !createForm.fieldId || !createForm.cropCycleId || !createForm.harvestDate || !createForm.responsibleUserId) return;

    try {
      await agricultureApi.createHarvest({
        organizationId: orgId,
        farmId: createForm.farmId,
        fieldId: createForm.fieldId,
        cropCycleId: createForm.cropCycleId,
        harvestDate: createForm.harvestDate,
        harvestQuantity: Number(createForm.harvestQuantity) || 0,
        unit: createForm.unit,
        qualityGrade: createForm.qualityGrade,
        rejectedQuantity: createForm.rejectedQuantity ? Number(createForm.rejectedQuantity) : undefined,
        acceptedQuantity: createForm.acceptedQuantity ? Number(createForm.acceptedQuantity) : undefined,
        batchCode: createForm.batchCode || undefined,
        responsibleUserId: createForm.responsibleUserId,
        evidenceUrl: createForm.evidenceUrl || undefined,
      });
      setShowCreateForm(false);
      setCreateForm({
        farmId: '', fieldId: '', cropCycleId: '', harvestDate: '',
        harvestQuantity: '', unit: 'kg', qualityGrade: 'GRADE_A',
        rejectedQuantity: '', acceptedQuantity: '', batchCode: '',
        responsibleUserId: '', evidenceUrl: '',
      });
      const data = await agricultureApi.listHarvests(orgId);
      setHarvests((data.harvests ?? []) as Harvest[]);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat catatan panen.');
    }
  };

  const handleDeleteHarvest = async (harvestId: string) => {
    if (!confirm('Yakin ingin menghapus catatan panen ini?')) return;
    try {
      await agricultureApi.deleteHarvest(harvestId);
      const data = await agricultureApi.listHarvests(orgId);
      setHarvests((data.harvests ?? []) as Harvest[]);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus catatan panen.');
    }
  };

  const totalQuantity = harvests.reduce((sum, h) => sum + h.harvestQuantity, 0);
  const totalAccepted = harvests.reduce((sum, h) => sum + (h.acceptedQuantity ?? 0), 0);
  const totalRejected = harvests.reduce((sum, h) => sum + (h.rejectedQuantity ?? 0), 0);

  if (loading) {
    return (
      <div className="harvests-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat riwayat panen…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="harvests-empty">
        <AlertTriangle size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="harvests-page">
      <section className="harvests-hero">
        <div className="hero-content">
          <h1>Riwayat Panen</h1>
          <p>Catatan hasil panen per siklus tanam dan ladang.</p>
        </div>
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
            <Plus size={16} /> Tambah Panen
          </button>
        </div>
      </section>

      {!orgId && (
        <div className="org-picker-note">
          <AlertTriangle size={16} /> Masukkan ID organisasi untuk memulai.
        </div>
      )}

      {orgId && (
        <>
          <div className="harvests-summary">
            <div className="summary-card">
              <div className="summary-value">{harvests.length}</div>
              <div className="summary-label">Kegiatan Panen</div>
            </div>
            <div className="summary-card">
              <div className="summary-value">{totalQuantity.toLocaleString('id-ID')}</div>
              <div className="summary-label">Total Kuantitas</div>
            </div>
            <div className="summary-card">
              <div className="summary-value">{totalAccepted.toLocaleString('id-ID')}</div>
              <div className="summary-label">Diterima</div>
            </div>
            <div className="summary-card">
              <div className="summary-value">{totalRejected.toLocaleString('id-ID')}</div>
              <div className="summary-label">Ditolak</div>
            </div>
          </div>

          {showCreateForm && (
            <div className="create-form">
              <h3>Tambah Catatan Panen Baru</h3>
              <form onSubmit={handleCreateHarvest}>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Farm ID:</label>
                    <input
                      type="text"
                      value={createForm.farmId}
                      onChange={(e) => setCreateForm({ ...createForm, farmId: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Field ID:</label>
                    <input
                      type="text"
                      value={createForm.fieldId}
                      onChange={(e) => setCreateForm({ ...createForm, fieldId: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Crop Cycle ID:</label>
                    <input
                      type="text"
                      value={createForm.cropCycleId}
                      onChange={(e) => setCreateForm({ ...createForm, cropCycleId: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Tanggal Panen:</label>
                    <input
                      type="date"
                      value={createForm.harvestDate}
                      onChange={(e) => setCreateForm({ ...createForm, harvestDate: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Kuantitas Panen:</label>
                    <input
                      type="number"
                      value={createForm.harvestQuantity}
                      onChange={(e) => setCreateForm({ ...createForm, harvestQuantity: e.target.value })}
                      step="0.01"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Unit:</label>
                    <input
                      type="text"
                      value={createForm.unit}
                      onChange={(e) => setCreateForm({ ...createForm, unit: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Quality Grade:</label>
                    <select
                      value={createForm.qualityGrade}
                      onChange={(e) => setCreateForm({ ...createForm, qualityGrade: e.target.value as any })}
                    >
                      {QUALITY_GRADES.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Rejected Quantity (opsional):</label>
                    <input
                      type="number"
                      value={createForm.rejectedQuantity}
                      onChange={(e) => setCreateForm({ ...createForm, rejectedQuantity: e.target.value })}
                      step="0.01"
                    />
                  </div>
                  <div className="form-group">
                    <label>Accepted Quantity (opsional):</label>
                    <input
                      type="number"
                      value={createForm.acceptedQuantity}
                      onChange={(e) => setCreateForm({ ...createForm, acceptedQuantity: e.target.value })}
                      step="0.01"
                    />
                  </div>
                  <div className="form-group">
                    <label>Batch Code (opsional):</label>
                    <input
                      type="text"
                      value={createForm.batchCode}
                      onChange={(e) => setCreateForm({ ...createForm, batchCode: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Responsible User ID:</label>
                    <input
                      type="text"
                      value={createForm.responsibleUserId}
                      onChange={(e) => setCreateForm({ ...createForm, responsibleUserId: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Evidence URL (opsional):</label>
                    <input
                      type="text"
                      value={createForm.evidenceUrl}
                      onChange={(e) => setCreateForm({ ...createForm, evidenceUrl: e.target.value })}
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

          {harvests.length === 0 ? (
            <p className="empty-state">Belum ada catatan panen.</p>
          ) : (
            <div className="harvest-list">
              {harvests.map((h) => (
                <div key={h.id} className="harvest-item">
                  <div className="harvest-info">
                    <div className="harvest-date">
                      {new Date(h.harvestDate).toLocaleDateString('id-ID')}
                    </div>
                    <div className="harvest-grade">
                      Grade: {h.qualityGrade}
                    </div>
                    {h.batchCode && <div className="harvest-batch">Batch: {h.batchCode}</div>}
                  </div>
                  <div className="harvest-meta">
                    <span>{h.harvestQuantity} {h.unit}</span>
                    {h.rejectedQuantity !== undefined && h.rejectedQuantity !== null && <span>Ditolak: {h.rejectedQuantity} {h.unit}</span>}
                    {h.acceptedQuantity !== undefined && h.acceptedQuantity !== null && <span>Terima: {h.acceptedQuantity} {h.unit}</span>}
                    <span>Ladang: {h.fieldId}</span>
                  </div>
                  <div className="harvest-actions">
                    <span className={`grade-badge ${GRADE_COLORS[h.qualityGrade] ?? 'bg-gray-100 text-gray-800'}`}>
                      {h.qualityGrade}
                    </span>
                    <button
                      className="btn btn-danger btn-small"
                      onClick={() => handleDeleteHarvest(h.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}




