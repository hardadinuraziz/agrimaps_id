'use client';

import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  ClipboardList,
  Cloud,
  Compass,
  CreditCard,
  Leaf,
  Users,
  AlertTriangle,
  Database,
  ShieldAlert,
  RefreshCw,
} from 'lucide-react';
import { mdmApi, type QualityIssue, type DuplicateRecord, type LineageRecord, type ApprovalRequest } from './api';

const ENTITY_KINDS = [
  { key: 'customer', label: 'Pelanggan', icon: Users },
  { key: 'unit-of-measure', label: 'Satuan Ukuran', icon: Compass },
  { key: 'currency', label: 'Mata Uang', icon: CreditCard },
  { key: 'equipment', label: 'Peralatan', icon: Cloud },
  { key: 'material', label: 'Bahan Baku', icon: Leaf },
];

export default function MdmHubPage() {
  const [stats, setStats] = useState<Record<string, number>>({});
  const [qualityIssues, setQualityIssues] = useState<QualityIssue[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicateRecord[]>([]);
  const [lineage, setLineage] = useState<LineageRecord[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      const results: Record<string, number> = {};
      for (const kind of ENTITY_KINDS) {
        try {
          const records = await mdmApi.listRecords(kind.key);
          results[kind.key] = Array.isArray(records) ? records.length : 0;
        } catch {
          results[kind.key] = 0;
        }
      }
      if (active) setStats(results);
    };
    loadStats();

    mdmApi.getQualityIssues()
      .then((data) => { if (active) setQualityIssues(data); })
      .catch(() => { if (active) setQualityIssues([]); });

    mdmApi.getDuplicates()
      .then((data) => { if (active) setDuplicates(data); })
      .catch(() => { if (active) setDuplicates([]); });

    mdmApi.getLineage()
      .then((data) => { if (active) setLineage(data); })
      .catch(() => { if (active) setLineage([]); });

    mdmApi.listApprovalRequests()
      .then((data) => { if (active) setApprovals(data.filter((a) => a.status === 'PENDING')); })
      .catch(() => { if (active) setApprovals([]); })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="mdm-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat Master Data…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mdm-empty">
        <ShieldAlert size={24} />
        <p>{error}</p>
      </div>
    );
  }

  const totalRecords = Object.values(stats).reduce((sum, n) => sum + n, 0);
  const openIssues = qualityIssues.filter((i) => i.status === 'OPEN').length;
  const pendingDups = duplicates.filter((d) => d.status === 'PENDING').length;
  const pendingApprovals = approvals.length;

  return (
    <main className="mdm-page">
      <section className="mdm-hero">
        <div className="hero-content">
          <h1>Master Data Management</h1>
          <p>Pusat pengelolaan data utama organisasi Anda.</p>
        </div>
      </section>

      <section className="mdm-stats">
        <div className="stat-card">
          <div className="stat-icon blue"><Database size={20} /></div>
          <div className="stat-value">{totalRecords}</div>
          <div className="stat-label">Total Rekaman Master Data</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon amber"><AlertTriangle size={20} /></div>
          <div className="stat-value">{openIssues}</div>
          <div className="stat-label">Isu Kualitas Data Terbuka</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple"><ShieldAlert size={20} /></div>
          <div className="stat-value">{pendingDups}</div>
          <div className="stat-label">Duplikat Tertunda</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><ClipboardList size={20} /></div>
          <div className="stat-value">{pendingApprovals}</div>
          <div className="stat-label">Persetujuan Tertunda</div>
        </div>
      </section>

      <section className="mdm-entities">
        <h2>Entitas Master Data</h2>
        <div className="entity-grid">
          {ENTITY_KINDS.map((kind) => {
            const Icon = kind.icon;
            return (
              <a
                key={kind.key}
                href={`/mdm/${kind.key}`}
                className="entity-card"
              >
                <div className="entity-icon"><Icon size={24} /></div>
                <div className="entity-info">
                  <strong>{kind.label}</strong>
                  <span>{stats[kind.key] ?? 0} rekaman</span>
                </div>
                <ArrowUpRight size={14} className="entity-arrow" />
              </a>
            );
          })}
        </div>
      </section>

      {openIssues > 0 && (
        <section className="mdm-section">
          <h2>Isu Kualitas Data</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b">
                  <th className="pb-2 text-sm font-semibold text-gray-600">Jenis Entitas</th>
                  <th className="pb-2 text-sm font-semibold text-gray-600">Tipe Isu</th>
                  <th className="pb-2 text-sm font-semibold text-gray-600">Severity</th>
                  <th className="pb-2 text-sm font-semibold text-gray-600">Deskripsi</th>
                  <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {qualityIssues.filter((i) => i.status === 'OPEN').slice(0, 5).map((issue) => (
                  <tr key={issue.id} className="border-b">
                    <td className="py-3 text-sm">{issue.entityType}</td>
                    <td className="py-3 text-sm">{issue.issueType}</td>
                    <td className="py-3 text-sm">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-medium ${
                          issue.severity === 'HIGH' || issue.severity === 'CRITICAL'
                            ? 'bg-red-100 text-red-700'
                            : issue.severity === 'MEDIUM'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-green-100 text-green-700'
                        }`}
                      >
                        {issue.severity}
                      </span>
                    </td>
                    <td className="py-3 text-sm truncate max-w-xs">{issue.description}</td>
                    <td className="py-3 text-sm text-right">{issue.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {pendingDups > 0 && (
        <section className="mdm-section">
          <h2>Rekaman Duplikat</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b">
                  <th className="pb-2 text-sm font-semibold text-gray-600">Jenis Entitas</th>
                  <th className="pb-2 text-sm font-semibold text-gray-600">ID Entitas</th>
                  <th className="pb-2 text-sm font-semibold text-gray-600">Keyakinan</th>
                  <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {duplicates.filter((d) => d.status === 'PENDING').slice(0, 5).map((dup) => (
                  <tr key={dup.id} className="border-b">
                    <td className="py-3 text-sm">{dup.entityType}</td>
                    <td className="py-3 text-sm">{dup.entityId}</td>
                    <td className="py-3 text-sm">
                      {(dup.matchConfidence ?? 0).toFixed(0)}%
                    </td>
                    <td className="py-3 text-sm text-right">{dup.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {pendingApprovals > 0 && (
        <section className="mdm-section">
          <h2>Persetujuan MDM Tertunda</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b">
                  <th className="pb-2 text-sm font-semibold text-gray-600">Tipe Permintaan</th>
                  <th className="pb-2 text-sm font-semibold text-gray-600">Entitas</th>
                  <th className="pb-2 text-sm font-semibold text-gray-600">Diajukan Oleh</th>
                  <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Tanggal</th>
                </tr>
              </thead>
              <tbody>
                {approvals.slice(0, 5).map((approval) => (
                  <tr key={approval.id} className="border-b">
                    <td className="py-3 text-sm">{approval.requestType}</td>
                    <td className="py-3 text-sm">{approval.entityType}</td>
                    <td className="py-3 text-sm">{approval.requestedBy ?? '-'}</td>
                    <td className="py-3 text-sm text-right">
                      {new Date(approval.requestedAt).toLocaleDateString('id-ID')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="mdm-section">
        <h2>Lineage Data Terbaru</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <th className="pb-2 text-sm font-semibold text-gray-600">Sumber Tipe</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Target Tipe</th>
                <th className="pb-2 text-sm font-semibold text-gray-600">Hubungan</th>
                <th className="pb-2 text-sm font-semibold text-gray-600 text-right">Tanggal</th>
              </tr>
            </thead>
            <tbody>
              {lineage.slice(0, 5).map((l) => (
                <tr key={l.id} className="border-b">
                  <td className="py-3 text-sm">{l.sourceEntityType}</td>
                  <td className="py-3 text-sm">{l.targetEntityType}</td>
                  <td className="py-3 text-sm">{l.relationshipType}</td>
                  <td className="py-3 text-sm text-right">
                    {new Date(l.createdAt).toLocaleDateString('id-ID')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}




