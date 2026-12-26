'use client';

import { useEffect, useState } from 'react';
import {
  Calendar,
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  MapPin,
  Sun,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { agricultureApi } from '../agriculture/api';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

type PlantingEntry = {
  id: string;
  fieldId: string;
  fieldName: string;
  farmId: string;
  farmName: string;
  cropVarietyId?: string;
  cropVarietyName?: string;
  plannedPlantingDate: Date;
  plannedHarvestDate?: Date;
  actualPlantingDate?: Date;
  actualHarvestDate?: Date;
  areaHectares: number | null;
  status: string;
  notes?: string;
};

type CalendarView = {
  organizationId: string;
  viewStart: Date;
  viewEnd: Date;
  entries: PlantingEntry[];
  summary: {
    total: number;
    planned: number;
    planting: number;
    growing: number;
    harvesting: number;
    completed: number;
    cancelled: number;
  };
};

const STATUS_COLORS: Record<string, string> = {
  PLANNED: 'text-blue-600',
  PLANTING: 'text-blue-600',
  GROWING: 'text-emerald-600',
  HARVESTING: 'text-amber-600',
  COMPLETED: 'text-green-600',
  CANCELLED: 'text-red-600',
};

export default function PlantingCalendarPage() {
  const [orgId, setOrgId] = useState<string>('');
  const [calendar, setCalendar] = useState<CalendarView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    farmId: '',
    fieldId: '',
    cropVarietyId: '',
    plannedPlantingDate: '',
    plannedHarvestDate: '',
    areaHectares: '',
    notes: '',
  });

  const [farms, setFarms] = useState<Array<{ id: string; name: string }>>([]);
  const [fields, setFields] = useState<Array<{ id: string; name: string; farmId: string }>>([]);

  useEffect(() => {
    const stored = localStorage.getItem('agri_org_id');
    if (stored) setOrgId(stored);
  }, []);

  useEffect(() => {
    if (!orgId) {
      setLoading(false);
      return;
    }

    let active = true;

    const start = new Date().toISOString().slice(0, 10);
    const end = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    fetch(`${API_BASE}/agriculture/planting-schedules/calendar?organizationId=${encodeURIComponent(orgId)}&startDate=${start}&endDate=${end}`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to load planting calendar');
        return r.json();
      })
      .then((data: CalendarView) => { if (active) setCalendar(data); })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load planting calendar.');
          setLoading(false);
        }
      });

    // Load farms for dropdown
    fetch(`${API_BASE}/farms`, { credentials: 'include' })
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to load farms');
        return r.json();
      })
      .then((data: any[]) => {
        if (active) {
          setFarms(
            data.filter((f: any) => f.organizationId === orgId).map((f) => ({ id: f.id, name: f.name })),
          );
        }
      })
      .catch(() => {});

    return () => { active = false; };
  }, [orgId]);

  const handleFarmChange = (farmId: string) => {
    setFormData({ ...formData, farmId, fieldId: '' });
    setFields(
      farms.find((f) => f.id === farmId)
        ? []
        : [],
    );
    // Load fields for this farm via fields API
    let active = true;
    fetch(`${API_BASE}/farms/${encodeURIComponent(farmId)}/fields`, { credentials: 'include' })
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to load fields');
        return r.json();
      })
      .then((data: any[]) => {
        if (active) setFields(data.map((f) => ({ id: f.id, name: f.name, farmId })));
      })
      .catch(() => {});
    return () => { active = false; };
  };

  const createSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fieldId || !formData.plannedPlantingDate) return;

    let active = true;
    fetch(`${API_BASE}/agriculture/planting-schedules`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        organizationId: orgId,
        farmId: formData.farmId,
        fieldId: formData.fieldId,
        cropVarietyId: formData.cropVarietyId || undefined,
        plannedPlantingDate: formData.plannedPlantingDate,
        plannedHarvestDate: formData.plannedHarvestDate || undefined,
        areaHectares: formData.areaHectares ? Number(formData.areaHectares) : undefined,
        notes: formData.notes || undefined,
      }),
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to create planting schedule');
        return r.json();
      })
      .then(() => {
        setShowForm(false);
        setFormData({
          farmId: '',
          fieldId: '',
          cropVarietyId: '',
          plannedPlantingDate: '',
          plannedHarvestDate: '',
          areaHectares: '',
          notes: '',
        });
        // Reload calendar
        window.location.reload();
      })
      .catch((err) => {
        if (active) alert(err instanceof Error ? err.message : 'Failed to create schedule.');
      });
  };

  const statusColor = (status: string) => STATUS_COLORS[status] ?? 'text-gray-600';

  if (loading) {
    return (
      <main className="planting-calendar-loading">
        <Calendar size={32} className="spin" />
        <p>Loading planting calendar…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="planting-calendar-loading">
        <AlertTriangle size={32} />
        <p>{error}</p>
      </main>
    );
  }

  return (
    <main className="planting-calendar-page">
      <section className="planting-calendar-hero">
        <div className="hero-content">
          <h1>Planting Calendar</h1>
          <p className="subtitle">Plan and track planting schedules across all farms and fields</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowForm(!showForm)}
        >
          <Plus size={16} /> Add Planting
        </button>
        {!orgId && (
          <div className="org-picker" style={{ marginLeft: 'auto' }}>
            <label>Organization:</label>
            <input
              type="text"
              placeholder="Enter organization ID"
              onChange={(e) => {
                setOrgId(e.target.value);
                localStorage.setItem('agri_org_id', e.target.value);
              }}
            />
          </div>
        )}
      </section>

      {orgId && calendar && (
        <>
          <section className="calendar-summary">
            <div className="summary-stats">
              <div className="stat-card planned">
                <Clock size={20} />
                <div>
                  <div className="stat-value">{calendar.summary.planned}</div>
                  <div className="stat-label">Planned</div>
                </div>
              </div>
              <div className="stat-card planting">
                <Sun size={20} />
                <div>
                  <div className="stat-value">{calendar.summary.planting}</div>
                  <div className="stat-label">Planting</div>
                </div>
              </div>
              <div className="stat-card growing">
                <TrendingUp size={20} />
                <div>
                  <div className="stat-value">{calendar.summary.growing}</div>
                  <div className="stat-label">Growing</div>
                </div>
              </div>
              <div className="stat-card harvesting">
                <Activity size={20} />
                <div>
                  <div className="stat-value">{calendar.summary.harvesting}</div>
                  <div className="stat-label">Harvesting</div>
                </div>
              </div>
              <div className="stat-card completed">
                <CheckCircle size={20} />
                <div>
                  <div className="stat-value">{calendar.summary.completed}</div>
                  <div className="stat-label">Completed</div>
                </div>
              </div>
              <div className="stat-card total">
                <MapPin size={20} />
                <div>
                  <div className="stat-value">{calendar.summary.total}</div>
                  <div className="stat-label">Total Cycles</div>
                </div>
              </div>
            </div>
          </section>

          <section className="planting-list">
            <h2>Planting Schedule</h2>
            {calendar.entries.length === 0 ? (
              <div className="empty-state">
                <Calendar size={48} />
                <p>No planting schedules found.</p>
                <p>Create your first planting schedule to get started.</p>
              </div>
            ) : (
              <table className="planting-table">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Farm</th>
                    <th>Crop Variety</th>
                    <th>Planned Planting</th>
                    <th>Planned Harvest</th>
                    <th>Area (ha)</th>
                    <th>Status</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {calendar.entries.map((entry) => (
                    <tr key={entry.id}>
                      <td>{entry.fieldName}</td>
                      <td>{entry.farmName}</td>
                      <td>{entry.cropVarietyName ?? '—'}</td>
                      <td>{new Date(entry.plannedPlantingDate).toLocaleDateString()}</td>
                      <td>{entry.plannedHarvestDate ? new Date(entry.plannedHarvestDate).toLocaleDateString() : '—'}</td>
                      <td>{entry.areaHectares?.toFixed(2) ?? '—'}</td>
                      <td>
                        <span className={`status-badge ${statusColor(entry.status)}`}>
                          {entry.status}
                        </span>
                      </td>
                      <td>{entry.notes ?? '—'}</td>
                  </tr>
                ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}

      {showForm && (
        <section className="create-form">
          <h2>Create Planting Schedule</h2>
          <form onSubmit={createSchedule}>
            <div className="form-grid">
              <div className="form-group">
                <label>Farm:</label>
                <select
                  value={formData.farmId}
                  onChange={(e) => {
                    setFormData({ ...formData, farmId: e.target.value });
                    if (e.target.value) handleFarmChange(e.target.value);
                  }}
                >
                  <option value="">Select a farm</option>
                  {farms.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Field:</label>
                <select value={formData.fieldId} onChange={(e) => setFormData({ ...formData, fieldId: e.target.value })}>
                  <option value="">Select a field</option>
                  {fields.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Crop Variety ID (optional):</label>
                <input
                  type="text"
                  value={formData.cropVarietyId}
                  onChange={(e) => setFormData({ ...formData, cropVarietyId: e.target.value })}
                  placeholder="e.g., variety_1"
                />
              </div>
              <div className="form-group">
                <label>Planned Planting Date:</label>
                <input
                  type="date"
                  value={formData.plannedPlantingDate}
                  onChange={(e) => setFormData({ ...formData, plannedPlantingDate: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Planned Harvest Date (optional):</label>
                <input
                  type="date"
                  value={formData.plannedHarvestDate}
                  onChange={(e) => setFormData({ ...formData, plannedHarvestDate: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Area (hectares):</label>
                <input
                  type="number"
                  value={formData.areaHectares}
                  onChange={(e) => setFormData({ ...formData, areaHectares: e.target.value })}
                  step="0.01"
                />
              </div>
              <div className="form-group">
                <label>Notes:</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">Create Schedule</button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </section>
      )}
    </main>
  );
}




