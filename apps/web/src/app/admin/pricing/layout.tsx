import Link from 'next/link';

export const metadata = {
  title: 'Admin Pricing | AgriMap AI',
  description: 'Kelola paket, harga, fitur, dan kuota langganan AgriMap AI.',
};

const adminNav = [
  { label: 'Plan Builder', href: '/admin/pricing', icon: '📦' },
  { label: 'Pricing Publik', href: '/pricing', icon: '🏷️' },
  { label: 'Dashboard', href: '/', icon: '📊' },
];

export default function AdminPricingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link href="/" className="brand" aria-label="AgriMap AI home">
          <span className="brand-mark">🌿</span>
          <span>
            agri<span className="brand-light">map</span>
            <sup>AI</sup>
          </span>
        </Link>
        <div className="nav-section-label">Administrasi</div>
        <nav className="side-nav" aria-label="Admin navigation">
          {adminNav.map((item) => (
            <Link key={item.label} href={item.href} className="nav-link">
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <span className="crumb-slash">/</span>
            <strong>Admin · Pricing</strong>
          </div>
        </header>
        <div className="dashboard-content">{children}</div>
      </section>
    </div>
  );
}