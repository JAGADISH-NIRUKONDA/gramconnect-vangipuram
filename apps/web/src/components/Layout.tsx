import { Link, NavLink, Outlet } from 'react-router-dom';

function Header() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link className="brand" to="/">
          <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
            <rect width="36" height="36" rx="10" fill="currentColor" />
            <path d="M7 18 18 8l11 10M11 17v10h5v-6h4v6h5V17" fill="none" stroke="white" strokeWidth="2.4" strokeLinejoin="round" />
          </svg>
          GramConnect
        </Link>
        <nav aria-label="Dashboards">
          <NavLink to="/" end>Public Visitor</NavLink>
          <NavLink to="/citizen">Citizen</NavLink>
          <NavLink to="/ward-member">Ward Member</NavLink>
          <NavLink to="/staff">Staff</NavLink>
          <NavLink to="/admin">Admin</NavLink>
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="container site-footer">
      <strong>Vangipuram, Andhra Pradesh</strong>
      <span>Independent community initiative · Not an official government portal</span>
    </footer>
  );
}

export function Layout() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header />
      <main id="main" className="container" tabIndex={-1}><Outlet /></main>
      <Footer />
    </>
  );
}
