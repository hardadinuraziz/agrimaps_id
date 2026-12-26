import Link from 'next/link';

export const metadata = {
  title: 'Super Admin | AgriMap AI',
  description: 'Enterprise platform administration for AgriMap AI.',
};

const superAdminNav = [
  { label: 'Dashboard', href: '/super-admin', icon: '📊' },
  { label: 'Administrators', href: '/super-admin/administrators', icon: '👥' },
  { label: 'Invitations', href: '/super-admin/invitations', icon: '✉️' },
  { label: 'Sessions', href: '/super-admin/sessions', icon: '🔐' },
  { label: 'MFA', href: '/super-admin/mfa', icon: '🛡️' },
  { label: 'Permissions', href: '/super-admin/permissions', icon: '🔑' },
  { label: 'Audit Log', href: '/super-admin/audit', icon: '📋' },
  { label: 'Security', href: '/super-admin/security', icon: '⚙️' },
  { label: 'Pricing Approvals', href: '/super-admin/pricing', icon: '💰' },
];

export default function SuperAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link href="/super-admin" className="brand" aria-label="AgriMap AI home">
          <span className="brand-mark">🌿</span>
          <span>
            agri<span className="brand-light">map</span>
            <sup>AI</sup>
          </span>
        </Link>
        <div className="nav-section-label">Super Administrator</div>
        <nav className="side-nav" aria-label="Super Admin navigation">
          {superAdminNav.map((item) => (
            <Link key={item.label} href={item.href} className="nav-link">
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="profile-button" aria-label="Profile">
            <span className="profile-avatar">SA</span>
            <span className="profile-copy">
              <strong>Super Admin</strong>
              <small>platform@agrimaps.ai</small>
            </span>
          </button>
        </div>
      </aside>
      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Platform</span>
            <span className="crumb-slash">/</span>
            <strong>Super Admin</strong>
          </div>
          <div className="topbar-actions" />
        </header>
        <div className="dashboard-content">{children}</div>
      </section>
    </div>
  );
}
