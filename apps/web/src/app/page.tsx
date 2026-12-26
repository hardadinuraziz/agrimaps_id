'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Bell,
  Blocks,
  Check,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Cloud,
  Compass,
  CreditCard,
  FileText,
  Grid2X2,
  Layers,
  Leaf,
  Map,
  MapPinned,
  Search,
  Settings,
  Sprout,
  Tractor,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import MapWorkspace from './ui/map-workspace';
import { farmsApi, type FarmSummary } from './farms/api';
import { organizationsApi, type Organization } from './organizations/api';
import { usersApi, type User as UserType } from './users/api';

const navigation = [
  { label: 'Overview', href: '/', icon: Grid2X2, active: true },
  { label: 'Farms & Kebun', href: '/farms', icon: Sprout },
  { label: 'Interactive map', href: '#field-workspace', icon: MapPinned },
  { label: 'Measurements', href: '/measurements', icon: Compass },
  { label: 'Digital Twin', href: '/digital-twin', icon: Layers },
  { label: 'Agriculture Ops', href: '/agriculture', icon: Tractor },
  { label: 'Satellite & NDVI', href: '/satellite-observations', icon: Leaf, premium: true },
  { label: 'Reports & BI', href: '/analytics/dashboard', icon: FileText },
];

const QUICK_ROUTES = [
  { label: 'Farms & Petak Kebun', href: '/farms', keywords: 'farm kebun lahan sawah field' },
  { label: 'Peta Satelit & Ukur Poligon', href: '#field-workspace', keywords: 'map satelit earth poligon ukur gis' },
  { label: 'Kalkulator Pengukuran Lahan', href: '/measurements', keywords: 'measurements ukur luas hektar' },
  { label: 'Digital Twin Kebun', href: '/digital-twin', keywords: 'digital twin kontur tanah irigasi drainase overlap' },
  { label: 'Operasional Pertanian', href: '/agriculture', keywords: 'agriculture tanam pupuk panen siklus' },
  { label: 'Observasi Satelit & NDVI', href: '/satellite-observations', keywords: 'satellite citra ndvi vegetasi' },
  { label: 'Analitik Satelit', href: '/satellite-analytics', keywords: 'satellite analytics grafik ndvi' },
  { label: 'Prediksi AI Pertanian', href: '/ai-predictions', keywords: 'ai prediksi panen hama penyakit' },
  { label: 'Siklus Tanam (Crop Cycles)', href: '/crop-cycles', keywords: 'crop cycle musim tanam' },
  { label: 'Aktivitas Kebun', href: '/farm-activities', keywords: 'activity aktivitas lapangan kerja' },
  { label: 'Perintah Kerja (Work Orders)', href: '/work-orders', keywords: 'work order tugas spk' },
  { label: 'Inventori & Gudang', href: '/inventory', keywords: 'inventory stok pupuk benih' },
  { label: 'Hasil Panen (Harvests)', href: '/harvests', keywords: 'harvest panen tonase' },
  { label: 'Traceability Batch', href: '/traceability', keywords: 'traceability lacak rantai pasok' },
  { label: 'Keuangan & Buku Besar', href: '/finance', keywords: 'finance keuangan akuntansi jurnal ledger' },
  { label: 'Laporan Keuangan', href: '/finance/financial-reports', keywords: 'financial report laba rugi neraca' },
  { label: 'Analytics & KPI Dashboard', href: '/analytics/dashboard', keywords: 'analytics bi kpi laporan' },
  { label: 'Executive Command Center', href: '/executive/command-center', keywords: 'executive direksi ringkasan' },
  { label: 'Organisasi', href: '/organizations', keywords: 'organization organisasi perusahaan' },
  { label: 'Paket Harga & Langganan', href: '/pricing', keywords: 'pricing paket harga pro enterprise' },
  { label: 'Billing & Tagihan', href: '/billing', keywords: 'billing invoice tagihan pembayaran' },
  { label: 'Portal Pelanggan & Bantuan', href: '/portal', keywords: 'portal bantuan tiket support' },
  { label: 'Master Data (MDM)', href: '/mdm', keywords: 'mdm master satuan mata uang material' },
];

export default function DashboardPage() {
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [summary, setSummary] = useState<FarmSummary | null>(null);
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      farmsApi.getFarmSummary().catch((err) => {
        console.error('Failed to load farm summary:', err);
        return null;
      }),
      organizationsApi.listOrganizations().catch((err) => {
        console.error('Failed to load organizations:', err);
        return [];
      }),
      usersApi.getMe().catch((err) => {
        console.error('Failed to load current user:', err);
        return null;
      }),
    ])
      .then(([farmSummary, organizations, user]) => {
        if (!active) return;
        setSummary(farmSummary ?? null);
        setOrgs(organizations ?? []);
        setCurrentUser(user ?? null);
        setLoading(false);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat data dasbor.');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (event.key === 'Escape') {
        setSearchOpen(false);
        setGuideOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const primaryOrgId = orgs[0]?.id;
  const workspaceLinks = useMemo(
    () => [
      { label: 'Organizations', href: '/organizations', icon: Users },
      { label: 'Finance & Ledger', href: '/finance', icon: Wallet },
      {
        label: 'Team & access',
        href: primaryOrgId ? `/memberships/${primaryOrgId}` : '/users',
        icon: Blocks,
      },
      { label: 'Billing & Plans', href: '/billing', icon: CreditCard },
      { label: 'Settings', href: '/organizations/profile', icon: Settings },
    ],
    [primaryOrgId],
  );

  const filteredRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return QUICK_ROUTES.slice(0, 7);
    return QUICK_ROUTES.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.keywords.includes(q) || item.href.includes(q),
    ).slice(0, 8);
  }, [searchQuery]);

  const recentFarms = (summary?.farms ?? []).slice(0, 5);
  const workspaceComplete =
    ((summary?.farmCount ?? 0) > 0 ? 1 : 0) +
    ((summary?.fieldCount ?? 0) > 0 ? 1 : 0) +
    ((summary?.totalAreaHectares ?? 0) > 0 ? 1 : 0);

  const renderSidebar = () => (
    <aside className="sidebar">
      <Link className="brand" href="/" aria-label="AgriMap AI home">
        <span className="brand-mark">
          <Leaf size={19} strokeWidth={2.5} />
        </span>
        <span>
          agri<span className="brand-light">map</span>
          <sup>AI</sup>
        </span>
      </Link>

      <button
        className="workspace-switch"
        type="button"
        onClick={() => router.push('/organizations')}
        title="Kelola organisasi"
      >
        <span className="workspace-avatar">{currentUser?.name?.charAt(0) ?? 'A'}</span>
        <span className="workspace-copy">
          <strong>{orgs[0]?.name ?? currentUser?.name ?? 'Field workspace'}</strong>
          <small>{currentUser?.email ?? 'Pilih / buat organisasi'}</small>
        </span>
        <ChevronDown size={16} />
      </button>

      <div className="nav-section-label">Workspace</div>
      <nav className="side-nav" aria-label="Main navigation">
        {navigation.map(({ label, href, icon: Icon, active, premium }) =>
          href.startsWith('#') ? (
            <a className={`nav-link${active ? ' active' : ''}`} href={href} key={label}>
              <Icon size={18} />
              <span>{label}</span>
              {premium ? <span className="premium-tag">PRO</span> : null}
            </a>
          ) : (
            <Link className={`nav-link${active ? ' active' : ''}`} href={href} key={label}>
              <Icon size={18} />
              <span>{label}</span>
              {premium ? <span className="premium-tag">PRO</span> : null}
            </Link>
          ),
        )}
      </nav>

      <div className="nav-section-label management-label">Management</div>
      <nav className="side-nav" aria-label="Workspace management">
        {workspaceLinks.map(({ label, href, icon: Icon }) => (
          <Link className="nav-link" href={href} key={label}>
            <Icon size={18} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="help-card">
          <div className="help-icon">
            <CircleHelp size={17} />
          </div>
          <strong>Butuh panduan cepat?</strong>
          <p>Pelajari cara memetakan poligon kebun di citra satelit & mengelola lahan.</p>
          <button
            type="button"
            className="text-button"
            onClick={() => setGuideOpen(true)}
          >
            Buka panduan <ArrowUpRight size={13} />
          </button>
        </div>
        <button
          className="profile-button"
          type="button"
          onClick={() => router.push('/users')}
          title="Pengaturan akun pengguna"
        >
          <span className="profile-avatar">{currentUser?.name?.charAt(0) ?? 'AM'}</span>
          <span className="profile-copy">
            <strong>{currentUser?.name ?? 'Account owner'}</strong>
            <small>{currentUser?.role ?? 'Kelola akun'}</small>
          </span>
          <Settings size={16} />
        </button>
      </div>
    </aside>
  );

  if (loading) {
    return (
      <main className="app-shell">
        {renderSidebar()}
        <section className="main-panel">
          <header className="topbar">
            <div className="breadcrumbs">
              <span>Workspace</span>
              <span className="crumb-slash">/</span>
              <strong>Overview</strong>
            </div>
          </header>
          <div className="dashboard-content">
            <div className="page-heading">
              <div>
                <div className="eyebrow">
                  <span className="status-dot" /> MEMUAT…
                </div>
                <h1>Dasbor</h1>
                <p>Memuat data workspace Anda.</p>
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (error) {
    return (
      <main className="app-shell">
        {renderSidebar()}
        <section className="main-panel">
          <header className="topbar">
            <div className="breadcrumbs">
              <span>Workspace</span>
              <span className="crumb-slash">/</span>
              <strong>Overview</strong>
            </div>
          </header>
          <div className="dashboard-content">
            <div className="page-heading">
              <div>
                <div className="eyebrow">
                  <span className="status-dot" style={{ background: '#ef4444' }} /> KESALAHAN
                </div>
                <h1>Gagal memuat dasbor</h1>
                <p>{error}</p>
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      {renderSidebar()}

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <span className="crumb-slash">/</span>
            <strong>Overview</strong>
          </div>
          <div className="topbar-actions">
            <div className="quick-search-wrapper">
              <label className="search-box">
                <Search size={16} />
                <input
                  ref={searchInputRef}
                  aria-label="Search modules"
                  placeholder="Cari menu / fitur..."
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && filteredRoutes[0]) {
                      const target = filteredRoutes[0].href;
                      setSearchOpen(false);
                      if (target.startsWith('#')) {
                        window.location.hash = target;
                      } else {
                        router.push(target);
                      }
                    }
                  }}
                />
                <kbd>⌘ K</kbd>
              </label>
              {searchOpen ? (
                <div className="quick-search-dropdown" role="listbox">
                  {filteredRoutes.length === 0 ? (
                    <div className="quick-search-empty">Tidak ada menu yang cocok</div>
                  ) : (
                    filteredRoutes.map((route) => (
                      <button
                        key={route.href + route.label}
                        type="button"
                        className="quick-search-item"
                        onMouseDown={() => {
                          setSearchOpen(false);
                          if (route.href.startsWith('#')) {
                            window.location.hash = route.href;
                          } else {
                            router.push(route.href);
                          }
                        }}
                      >
                        <span>{route.label}</span>
                        <small>{route.href}</small>
                      </button>
                    ))
                  )}
                </div>
              ) : null}
            </div>
            <Link
              href="/portal"
              className="icon-button"
              aria-label="Notifications & Customer Portal"
              title="Portal & Notifikasi"
            >
              <Bell size={18} />
              <i />
            </Link>
            <div className="topbar-divider" />
            <Link href="/users" className="top-avatar" title="Profil pengguna">
              {currentUser?.name?.charAt(0) ?? 'AM'}
            </Link>
          </div>
        </header>

        <div className="dashboard-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span className="status-dot" /> YOUR LAND, IN FOCUS
              </div>
              <h1>
                Good morning<span className="heading-period">.</span>
              </h1>
              <p>Here&apos;s what&apos;s happening across your workspace.</p>
            </div>
            <div className="heading-actions">
              <Link href="/farm-activities" className="button button-outline">
                <ClipboardList size={16} /> View activity
              </Link>
              <a className="button button-primary" href="#field-workspace">
                <MapPinned size={16} /> Map a field
              </a>
            </div>
          </div>

          <section className="stats-grid" aria-label="Workspace summary">
            <article className="stat-card">
              <div className="stat-top">
                <span className="stat-icon green">
                  <Map size={17} />
                </span>
                <span className="stat-period">
                  <Activity size={13} /> Workspace
                </span>
              </div>
              <div className="stat-value">{summary?.farmCount ?? 0}</div>
              <div className="stat-label">
                Mapped farms{' '}
                <span>
                  {summary?.farmCount === 0
                    ? 'No farms added yet'
                    : `${orgs.length} organization(s)`}
                </span>
              </div>
              <div className="stat-foot">
                <span
                  className={
                    summary?.farmCount === 0 ? 'stat-foot-neutral' : 'stat-foot-indicator'
                  }
                >
                  <Check size={12} />
                </span>
                {summary?.farmCount === 0
                  ? 'Start by mapping a field'
                  : `${orgs.length} organization(s) connected`}
              </div>
            </article>
            <article className="stat-card">
              <div className="stat-top">
                <span className="stat-icon blue">
                  <Compass size={17} />
                </span>
                <span className="stat-period">Land overview</span>
              </div>
              <div className="stat-value">
                {summary?.totalAreaHectares?.toFixed(2) ?? '0'} <small>ha</small>
              </div>
              <div className="stat-label">
                Total land area{' '}
                <span>{summary?.farmCount === 0 ? 'Measured area' : 'Across all farms'}</span>
              </div>
              <div className="stat-foot">
                <span className="stat-foot-neutral">
                  <MapPinned size={12} />
                </span>
                {summary?.farmCount === 0
                  ? 'Area appears after measurement'
                  : `${summary?.fieldCount ?? 0} field(s) tracked`}
              </div>
            </article>
            <article className="stat-card">
              <div className="stat-top">
                <span className="stat-icon amber">
                  <Leaf size={17} />
                </span>
                <span className="stat-period">Crop records</span>
              </div>
              <div className="stat-value">{summary?.fieldCount ?? 0}</div>
              <div className="stat-label">
                Fields tracked{' '}
                <span>{summary?.farmCount === 0 ? 'Field plots' : 'Across your farms'}</span>
              </div>
              <div className="stat-foot">
                <span className="stat-foot-neutral">
                  <Sprout size={12} />
                </span>
                {summary?.farmCount === 0 ? 'No field records yet' : 'Field data is current'}
              </div>
            </article>
            <article className="stat-card premium-stat">
              <div className="stat-top">
                <span className="stat-icon purple">
                  <BarChart3 size={17} />
                </span>
                <span className="stat-period">PRO feature</span>
              </div>
              <div className="stat-value stat-placeholder">Satellite insights</div>
              <div className="stat-label">
                Vegetation intelligence <span>NDVI &amp; Analitik</span>
              </div>
              <Link className="stat-upgrade" href="/satellite-analytics">
                Buka Satellite Analytics <ArrowUpRight size={13} />
              </Link>
            </article>
          </section>

          <div className="section-heading">
            <div>
              <h2>Field workspace</h2>
              <p>Gambar, impor, dan ukur batas lahan kebun di atas citra satelit atau peta jalan.</p>
            </div>
            <Link className="text-button" href="/farms">
              View all fields <ArrowUpRight size={14} />
            </Link>
          </div>

          <MapWorkspace />

          <section className="bottom-grid">
            <article className="activity-card">
              <div className="card-title-row">
                <div>
                  <h3>Recent activity</h3>
                  <p>Updates from your workspace</p>
                </div>
                <Link
                  className="more-button"
                  href="/farm-activities"
                  aria-label="More activity options"
                  title="Lihat semua aktivitas kebun"
                >
                  ···
                </Link>
              </div>
              {recentFarms.length === 0 ? (
                <div className="empty-activity">
                  <span className="empty-icon">
                    <Activity size={18} />
                  </span>
                  <strong>All quiet for now</strong>
                  <p>Activity will appear here as you map and manage fields.</p>
                </div>
              ) : (
                <div className="recent-activity-list">
                  {recentFarms.map((farm) => (
                    <Link key={farm.id} href="/farms" className="activity-row">
                      <div className="activity-icon">
                        <Map size={14} />
                      </div>
                      <div className="activity-info">
                        <div className="activity-title">{farm.name}</div>
                        <div className="activity-meta">
                          {farm.status} &bull;{' '}
                          {new Date(farm.updatedAt).toLocaleDateString('id-ID')}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </article>
            <article className="plan-card">
              <div className="plan-top">
                <span className="plan-icon">
                  <Cloud size={17} />
                </span>
                <span className="plan-badge">WORKSPACE</span>
              </div>
              <h3>Start with the essentials</h3>
              <p>Map your land and keep your field records organized in one place.</p>
              <div className="plan-progress">
                <span style={{ width: `${Math.round((workspaceComplete / 3) * 100)}%` }} />
              </div>
              <div className="plan-progress-label">
                <span>Workspace setup</span>
                <strong>{workspaceComplete} of 3</strong>
              </div>
              <Link href="/pricing" className="plan-link">
                Compare plans <ArrowUpRight size={14} />
              </Link>
            </article>
          </section>
          <footer className="page-footer">
            <span>
              AgriMap AI <span className="footer-dot">·</span> Built for better land decisions
            </span>
            <span>Satellite &amp; OpenStreetMap imagery</span>
          </footer>
        </div>
      </section>

      {guideOpen ? (
        <div className="guide-modal-backdrop" onClick={() => setGuideOpen(false)}>
          <div
            className="guide-modal"
            role="dialog"
            aria-label="Panduan Pemetaan Lahan"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="guide-modal-header">
              <strong>Panduan Cepat Pemetaan Kebun</strong>
              <button
                type="button"
                className="icon-button"
                aria-label="Tutup panduan"
                onClick={() => setGuideOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <ol className="guide-steps">
              <li>
                <strong>Pilih Mode Peta Satelit / Hybrid:</strong> Pada sudut kiri atas peta, ubah layer ke{' '}
                <em>Satellite (Earth)</em> atau <em>Hybrid (Satelit + Jalan)</em> agar batas tajuk tanaman/petak sawah terlihat jelas.
              </li>
              <li>
                <strong>Cari Lokasi Kebun:</strong> Ketik nama daerah/kecamatan atau koordinat (mis.{' '}
                <code>-6.2845, 107.8192</code>) pada kolom cari lokasi di atas peta, atau tekan tombol GPS lokasi saya.
              </li>
              <li>
                <strong>Gambar &amp; Ukur Poligon:</strong> Klik minimal 3 titik mengelilingi batas kebun lalu klik{' '}
                <em>Complete boundary</em> untuk menghitung luas (m² &amp; ha), keliling, dan titik tengah otomatis.
              </li>
              <li>
                <strong>Ekspor / Kelola Lahan:</strong> Unduh hasil batas sebagai file <code>.geojson</code> atau kelola data kebun di menu{' '}
                <Link href="/farms" onClick={() => setGuideOpen(false)}>
                  Farms &amp; Kebun
                </Link>
                .
              </li>
            </ol>
            <div className="guide-modal-actions">
              <a
                href="http://127.0.0.1:3000/docs"
                target="_blank"
                rel="noreferrer"
                className="button button-outline button-small"
              >
                Swagger API Docs <ArrowUpRight size={13} />
              </a>
              <button
                type="button"
                className="button button-primary button-small"
                onClick={() => setGuideOpen(false)}
              >
                Mulai Petakan
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
