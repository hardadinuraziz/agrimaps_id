'use client';

import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  Compass,
  Cloud,
  Cpu,
  Database,
  Leaf,
  MapPinned,
  RefreshCw,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { digitalTwinApi } from './api';

const ELEMENTS = [
  { key: 'terrain', label: 'Elevasi Lahan', icon: Mountain, count: 0 },
  { key: 'soil', label: 'Zona Tanah', icon: Leaf, count: 0 },
  { key: 'irrigation', label: 'Pengairan', icon: Truck, count: 0 },
  { key: 'drainage', label: 'Drainase', icon: Truck, count: 0 },
  { key: 'infrastructure', label: 'Infrastruktur', icon: Cpu, count: 0 },
  { key: 'simulations', label: 'Simulasi', icon: BarChart3, count: 0 },
  { key: 'overlaps', label: 'Overlap Poligon', icon: ShieldAlert, count: 0 },
  { key: 'changes', label: 'Deteksi Perubahan', icon: MapPinned, count: 0 },
];

const ICONS: Record<string, any> = {
  Mountain,
  Leaf,
  Truck,
  Cpu,
  BarChart3,
  ShieldAlert,
  MapPinned,
};

function Mountain(props: any) {
  return <Compass {...props} />;
}

export default function DigitalTwinHubPage() {
  const [stats, setStats] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const results: Record<string, number> = {};
      try {
        const te = await digitalTwinApi.listTerrainElevation();
        results.terrain = Array.isArray(te) ? te.length : 0;
      } catch { results.terrain = 0; }
      try {
        const sz = await digitalTwinApi.listSoilZones();
        results.soil = Array.isArray(sz) ? sz.length : 0;
      } catch { results.soil = 0; }
      try {
        const iz = await digitalTwinApi.listIrrigationZones();
        results.irrigation = Array.isArray(iz) ? iz.length : 0;
      } catch { results.irrigation = 0; }
      try {
        const dz = await digitalTwinApi.listDrainageZones();
        results.drainage = Array.isArray(dz) ? dz.length : 0;
      } catch { results.drainage = 0; }
      try {
        const inf = await digitalTwinApi.listInfrastructure();
        results.infrastructure = Array.isArray(inf) ? inf.length : 0;
      } catch { results.infrastructure = 0; }
      try {
        const sim = await digitalTwinApi.listSimulations();
        results.simulations = Array.isArray(sim) ? sim.length : 0;
      } catch { results.simulations = 0; }
      try {
        const ov = await digitalTwinApi.listOverlaps();
        results.overlaps = Array.isArray(ov) ? ov.length : 0;
      } catch { results.overlaps = 0; }
      try {
        const cd = await digitalTwinApi.listChangeDetection();
        results.changes = Array.isArray(cd) ? cd.length : 0;
      } catch { results.changes = 0; }
      if (active) {
        setStats(results);
        setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="dt-empty">
        <RefreshCw size={24} className="spin" />
        <p>Memuat Digital Twin…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dt-empty">
        <ShieldAlert size={24} />
        <p>{error}</p>
      </div>
    );
  }

  const total = Object.values(stats).reduce((a, b) => a + b, 0);

  return (
    <main className="dt-page">
      <section className="dt-hero">
        <div className="hero-content">
          <h1>Digital Twin Lahan</h1>
          <p>Model spasial 2D/3D lahan, zona tanah, pengairan, drainase, dan simulasi operasional.</p>
        </div>
      </section>

      <section className="dt-stats">
        <div className="stat-card">
          <div className="stat-icon blue"><Database size={20} /></div>
          <div className="stat-value">{total}</div>
          <div className="stat-label">Total Elemen Digital Twin</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><Mountain size={20} /></div>
          <div className="stat-value">{stats.terrain ?? 0}</div>
          <div className="stat-label">Titik Elevasi</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon amber"><Leaf size={20} /></div>
          <div className="stat-value">{stats.soil ?? 0}</div>
          <div className="stat-label">Zona Tanah</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue"><Truck size={20} /></div>
          <div className="stat-value">{stats.irrigation ?? 0}</div>
          <div className="stat-label">Zona Pengairan</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple"><Truck size={20} /></div>
          <div className="stat-value">{stats.drainage ?? 0}</div>
          <div className="stat-label">Zona Drainase</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon indigo"><Cpu size={20} /></div>
          <div className="stat-value">{stats.infrastructure ?? 0}</div>
          <div className="stat-label">Elemen Infrastruktur</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon pink"><BarChart3 size={20} /></div>
          <div className="stat-value">{stats.simulations ?? 0}</div>
          <div className="stat-label">Simulasi</div>
        </div>
      </section>

      <section className="dt-elements">
        <h2>Elemen Digital Twin</h2>
        <div className="element-grid">
          {ELEMENTS.map((el) => {
            const Icon = ICONS[el.key] ?? Compass;
            return (
              <a
                key={el.key}
                href={`/digital-twin/${el.key}`}
                className="element-card"
              >
                <div className="element-icon"><Icon size={24} /></div>
                <div className="element-info">
                  <strong>{el.label}</strong>
                  <span>{stats[el.key] ?? 0} entitas</span>
                </div>
                <ArrowUpRight size={14} className="element-arrow" />
              </a>
            );
          })}
        </div>
      </section>
    </main>
  );
}








