import Link from 'next/link';

export const metadata = {
  title: 'Pembayaran | AgriMap AI',
  description: 'Kelola checkout, transaksi, dan faktur pembayaran AgriMap AI.',
};

const paymentsNav = [
  { label: 'Ringkasan', href: '/payments', icon: '💳' },
  { label: 'Checkout', href: '/payments/checkout', icon: '🛒' },
  { label: 'Faktur', href: '/payments/invoices', icon: '🧾' },
  { label: 'Transaksi', href: '/payments/transactions', icon: '📋' },
];

export default function PaymentsLayout({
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
        <div className="nav-section-label">Pembayaran</div>
        <nav className="side-nav" aria-label="Payments navigation">
          {paymentsNav.map((item) => (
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
            <strong>Pembayaran</strong>
          </div>
        </header>
        <div className="dashboard-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">Pengelolaan Pembayaran</div>
              <h1>Pembayaran Anda</h1>
              <p>Kelola checkout, transaksi, dan faktur pembayaran AgriMap AI.</p>
            </div>
          </div>
          {children}
        </div>
      </section>
    </div>
  );
}
