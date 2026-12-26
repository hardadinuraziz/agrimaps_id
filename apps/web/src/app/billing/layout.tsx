import Link from 'next/link';

export const metadata = {
  title: 'Langganan | AgriMap AI',
  description: 'Kelola paket langganan, pembayaran, dan faktur AgriMap AI.',
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

const billingNav = [
  { label: 'Ringkasan', href: '/billing', icon: '📊' },
  { label: 'Paket', href: '/billing/plans', icon: '📦' },
  { label: 'Checkout', href: '/billing/checkout', icon: '💳' },
  { label: 'Faktur', href: '/billing/invoices', icon: '🧾' },
];

export default function BillingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link href="/" className="brand" aria-label="AgriMap AI home">
          <span className="brand-mark">🌿</span>
          <span>agri<span className="brand-light">map</span><sup>AI</sup></span>
        </Link>
        <div className="nav-section-label">Langganan</div>
        <nav className="side-nav" aria-label="Billing navigation">
          {billingNav.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="nav-link"
            >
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
            <strong>Langganan</strong>
          </div>
        </header>
        <div className="dashboard-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">Pengelolaan Langganan</div>
              <h1>Langganan Anda</h1>
              <p>Kelola paket, pembayaran, dan faktur AgriMap AI.</p>
            </div>
          </div>
          {children}
        </div>
      </section>
    </div>
  );
}
