'use client';

import { useEffect, useState } from 'react';
import {
  Package,
  Plus,
  MapPin,
  Clock,
  CheckCircle,
  AlertCircle,
  Trash2,
  Edit3,
  RefreshCw,
  Search,
} from 'lucide-react';
import { agricultureApi } from '../agriculture/api';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type TraceabilityBatch = {
  id: string;
  cropCycleId: string | null;
  batchCode: string;
  productName: string;
  quantity: number | string | null;
  unit: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  events?: TraceabilityEvent[];
  cropCycle?: { id: string; name: string; fieldId: string } | null;
};

type TraceabilityEvent = {
  id: string;
  traceabilityBatchId: string;
  eventType: string;
  location: string | null;
  timestamp: string;
  actorId: string | null;
  notes: string | null;
  evidenceUrl: string | null;
  metadata: any;
};

const STATUSES = ['PLANTED', 'GROWING', 'HARVESTED', 'PROCESSED', 'SHIPPED', 'DELIVERED'];

const STATUS_COLORS: Record<string, string> = {
  PLANTED: 'bg-green-100 text-green-800',
  GROWING: 'bg-yellow-100 text-yellow-800',
  HARVESTED: 'bg-orange-100 text-orange-800',
  PROCESSED: 'bg-blue-100 text-blue-800',
  SHIPPED: 'bg-purple-100 text-purple-800',
  DELIVERED: 'bg-gray-100 text-gray-800',
};

const STATUS_ICONS: Record<string, any> = {
  PLANTED: CheckCircle,
  GROWING: Clock,
  HARVESTED: Package,
  PROCESSED: AlertCircle,
  SHIPPED: MapPin,
  DELIVERED: CheckCircle,
};

export default function TraceabilityPage() {
  const [orgId, setOrgId] = useState<string>('');
  const [batches, setBatches] = useState<TraceabilityBatch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [batchDetails, setBatchDetails] = useState<TraceabilityBatch | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showUpdateForm, setShowUpdateForm] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState({
    cropCycleId: '',
    batchCode: '',
    productName: '',
    quantity: '',
    unit: '',
    status: 'PLANTED' as const,
  });
  const [updateForm, setUpdateForm] = useState({
    cropCycleId: '',
    batchCode: '',
    productName: '',
    quantity: '',
    unit: '',
    status: 'PLANTED' as const,
  });
  const [eventForm, setEventForm] = useState({
    eventType: '',
    location: '',
    notes: '',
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

    const loadBatches = async () => {
      try {
        setLoading(true);
        const data = await agricultureApi.listTraceabilityBatches(orgId);
        if (active) {
          setBatches((data.batches ?? []) as TraceabilityBatch[]);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat batch.');
          setLoading(false);
        }
      }
    };

    loadBatches();

    return () => { active = false; };
  }, [orgId]);

  const loadBatchDetails = async (batchId: string) => {
    try {
      const data = await agricultureApi.getTraceabilityBatch(batchId);
      setBatchDetails(data as TraceabilityBatch);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail batch.');
    }
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !createForm.batchCode || !createForm.productName) return;

    try {
      await agricultureApi.createTraceabilityBatch({
        organizationId: orgId,
        cropCycleId: createForm.cropCycleId || undefined,
        batchCode: createForm.batchCode,
        productName: createForm.productName,
        quantity: createForm.quantity ? Number(createForm.quantity) : undefined,
        unit: createForm.unit || undefined,
        status: createForm.status,
      });
      setShowCreateForm(false);
      setCreateForm({ cropCycleId: '', batchCode: '', productName: '', quantity: '', unit: '', status: 'PLANTED' });
      // Reload batches
      const data = await agricultureApi.listTraceabilityBatches(orgId);
      setBatches((data.batches ?? []) as TraceabilityBatch[]);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat batch.');
    }
  };

  const handleUpdateBatch = async (batchId: string, e: React.FormEvent) => {
    e.preventDefault();
    try {
      await agricultureApi.updateTraceabilityBatch(batchId, {
        cropCycleId: updateForm.cropCycleId || undefined,
        batchCode: updateForm.batchCode,
        productName: updateForm.productName,
        quantity: updateForm.quantity ? Number(updateForm.quantity) : undefined,
        unit: updateForm.unit || undefined,
        status: updateForm.status,
      });
      setShowUpdateForm(null);
      const data = await agricultureApi.listTraceabilityBatches(orgId);
      setBatches((data.batches ?? []) as TraceabilityBatch[]);
      if (selectedBatchId === batchId) {
        const updated = await agricultureApi.getTraceabilityBatch(batchId);
        setBatchDetails(updated as TraceabilityBatch);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal memperbarui batch.');
    }
  };

  const handleDeleteBatch = async (batchId: string) => {
    if (!confirm('Yakin ingin menghapus batch ini?')) return;
    try {
      await agricultureApi.deleteTraceabilityBatch(batchId);
      setSelectedBatchId(null);
      setBatchDetails(null);
      const data = await agricultureApi.listTraceabilityBatches(orgId);
      setBatches((data.batches ?? []) as TraceabilityBatch[]);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus batch.');
    }
  };

  const handleAddEvent = async (batchId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!eventForm.eventType) return;

    try {
      await agricultureApi.addTraceabilityEvent(batchId, {
        eventType: eventForm.eventType,
        location: eventForm.location || undefined,
        notes: eventForm.notes || undefined,
      });
      setEventForm({ eventType: '', location: '', notes: '' });
      const updated = await agricultureApi.getTraceabilityBatch(batchId);
      setBatchDetails(updated as TraceabilityBatch);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menambahkan event.');
    }
  };

  if (loading) {
    return (
      <div className="traceability-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat batch traceability…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="traceability-empty">
        <AlertCircle size={24} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <main className="traceability-page">
      <section className="traceability-hero">
        <div className="hero-content">
          <h1>Traceability</h1>
          <p>Track your products from farm to table</p>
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
            <Plus size={16} /> Buat Batch
          </button>
        </div>
      </section>

      {!orgId && (
        <div className="org-picker-note">
          <AlertCircle size={16} /> Masukkan ID organisasi untuk memulai.
        </div>
      )}

      {orgId && (
        <>
          <div className="batch-list">
            <h2>Batches</h2>
            <div className="list-controls">
              <input
                type="text"
                placeholder="Cari batch…"
                className="search-input"
              />
              <select className="status-filter">
                <option value="">Semua Status</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            {batches.length === 0 ? (
              <p className="empty-state">Belum ada batch traceability.</p>
            ) : (
              <div className="batches-grid">
                {batches.map((batch) => {
                  const StatusIcon = STATUS_ICONS[batch.status] || CheckCircle;
                  return (
                    <div
                      key={batch.id}
                      onClick={() => setSelectedBatchId(batch.id)}
                      className={`batch-card ${
                        selectedBatchId === batch.id ? 'selected' : ''
                      }`}
                    >
                      <div className="batch-info">
                        <div className="batch-name">{batch.productName}</div>
                        <div className="batch-code">{batch.batchCode}</div>
                        {batch.quantity && (
                          <div className="batch-qty">
                            {batch.quantity} {batch.unit}
                          </div>
                        )}
                      </div>
                      <div className="batch-meta">
                        <span
                          className={`status-badge ${STATUS_COLORS[batch.status] ?? 'bg-gray-100 text-gray-800'}`}
                        >
                          <StatusIcon size={12} /> {batch.status}
                        </span>
                      </div>
                      <div className="batch-actions">
                        <button
                          className="btn btn-secondary btn-small"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowUpdateForm(batch.id);
                            setUpdateForm({
                              cropCycleId: batch.cropCycleId || '',
                              batchCode: batch.batchCode,
                              productName: batch.productName,
                              quantity: batch.quantity?.toString() ?? '',
                              unit: batch.unit || '',
                              status: batch.status as any,
                            });
                          }}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          className="btn btn-danger btn-small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteBatch(batch.id);
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {showCreateForm && (
            <div className="create-form">
              <h3>Buat Batch Traceability Baru</h3>
              <form onSubmit={handleCreateBatch}>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Batch Code:</label>
                    <input
                      type="text"
                      value={createForm.batchCode}
                      onChange={(e) => setCreateForm({ ...createForm, batchCode: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Product Name:</label>
                    <input
                      type="text"
                      value={createForm.productName}
                      onChange={(e) => setCreateForm({ ...createForm, productName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Crop Cycle ID (opsional):</label>
                    <input
                      type="text"
                      value={createForm.cropCycleId}
                      onChange={(e) => setCreateForm({ ...createForm, cropCycleId: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Quantity:</label>
                    <input
                      type="number"
                      value={createForm.quantity}
                      onChange={(e) => setCreateForm({ ...createForm, quantity: e.target.value })}
                      step="0.01"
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
                    <label>Status:</label>
                    <select
                      value={createForm.status}
                      onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as any })}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-actions">
                  <button type="submit" className="btn btn-primary">Buat</button>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreateForm(false)}>Batal</button>
                </div>
              </form>
            </div>
          )}

          {showUpdateForm && (
            <div className="create-form">
              <h3>Edit Batch</h3>
              <form onSubmit={(e) => handleUpdateBatch(showUpdateForm!, e)}>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Batch Code:</label>
                    <input
                      type="text"
                      value={updateForm.batchCode}
                      onChange={(e) => setUpdateForm({ ...updateForm, batchCode: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Product Name:</label>
                    <input
                      type="text"
                      value={updateForm.productName}
                      onChange={(e) => setUpdateForm({ ...updateForm, productName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Crop Cycle ID (opsional):</label>
                    <input
                      type="text"
                      value={updateForm.cropCycleId}
                      onChange={(e) => setUpdateForm({ ...updateForm, cropCycleId: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Quantity:</label>
                    <input
                      type="number"
                      value={updateForm.quantity}
                      onChange={(e) => setUpdateForm({ ...updateForm, quantity: e.target.value })}
                      step="0.01"
                    />
                  </div>
                  <div className="form-group">
                    <label>Unit:</label>
                    <input
                      type="text"
                      value={updateForm.unit}
                      onChange={(e) => setUpdateForm({ ...updateForm, unit: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Status:</label>
                    <select
                      value={updateForm.status}
                      onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value as any })}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-actions">
                  <button type="submit" className="btn btn-primary">Simpan</button>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowUpdateForm(null)}>Batal</button>
                </div>
              </form>
            </div>
          )}

          {selectedBatchId && batchDetails && (
            <div className="batch-details">
              <div className="details-header">
                <h2>Detail Batch: {batchDetails.productName}</h2>
                <button
                  className="btn btn-secondary btn-small"
                  onClick={() => setSelectedBatchId(null)}
                >
                  Kembali
                </button>
              </div>
              <div className="details-info">
                <div className="detail-item">
                  <label>Batch Code:</label>
                  <span>{batchDetails.batchCode}</span>
                </div>
                <div className="detail-item">
                  <label>Status:</label>
                  <span className={`status-badge ${STATUS_COLORS[batchDetails.status] ?? 'bg-gray-100 text-gray-800'}`}>
                    {batchDetails.status}
                  </span>
                </div>
                <div className="detail-item">
                  <label>Quantity:</label>
                  <span>
                    {batchDetails.quantity} {batchDetails.unit}
                  </span>
                </div>
                <div className="detail-item">
                  <label>Crop Cycle:</label>
                  <span>{batchDetails.cropCycle?.name ?? '-'}</span>
                </div>
                <div className="detail-item">
                  <label>Created:</label>
                  <span>{new Date(batchDetails.createdAt).toLocaleDateString('id-ID')}</span>
                </div>
              </div>

              <h3>Timeline Events</h3>
              {batchDetails.events?.length === 0 ? (
                <p className="empty-state">Belum ada event. Tambahkan event pertama di bawah.</p>
              ) : (
                <div className="events-list">
                  {(batchDetails.events ?? []).map((event) => (
                    <div key={event.id} className="event-item">
                      <div className="event-header">
                        <span className="event-type">{event.eventType}</span>
                        <span className="event-time">
                          {new Date(event.timestamp).toLocaleString('id-ID')}
                        </span>
                      </div>
                      {event.location && (
                        <div className="event-location">
                          <MapPin size={14} /> {event.location}
                        </div>
                      )}
                      {event.notes && (
                        <div className="event-notes">{event.notes}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="add-event-form">
                <h4>Tambah Event</h4>
                <form onSubmit={(e) => handleAddEvent(batchDetails.id, e)}>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Event Type:</label>
                      <input
                        type="text"
                        value={eventForm.eventType}
                        onChange={(e) => setEventForm({ ...eventForm, eventType: e.target.value })}
                        required
                        placeholder="e.g., Harvested, Processed"
                      />
                    </div>
                    <div className="form-group">
                      <label>Location (opsional):</label>
                      <input
                        type="text"
                        value={eventForm.location}
                        onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Notes (opsional):</label>
                      <textarea
                        value={eventForm.notes}
                        onChange={(e) => setEventForm({ ...eventForm, notes: e.target.value })}
                        rows={3}
                      />
                    </div>
                  </div>
                  <div className="form-actions">
                    <button type="submit" className="btn btn-primary">Tambah Event</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}




