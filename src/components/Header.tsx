import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Menu, Moon, Search, ShieldCheck, Store, Sun, X } from 'lucide-react';
import { useApp } from '../context';

export default function Header() {
  const { user, settings, logout } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem('autostore_theme');
      if (saved === 'light' || saved === 'dark') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem('autostore_theme', theme);
    } catch {
      // Ignore storage failures.
    }
  }, [theme]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    navigate(value ? `/explore?q=${encodeURIComponent(value)}` : '/explore');
  };

  const navClass = ({ isActive }: { isActive: boolean }) => `nav-link${isActive ? ' active' : ''}`;
  const dashboardPath = user?.role === 'admin' ? '/admin' : user?.role === 'seller' ? '/seller' : '/account';
  const dashboardLabel = user?.role === 'admin' ? 'Admin' : user?.role === 'seller' ? 'Seller hub' : 'Account';

  return (
    <>
      {settings.announcement ? <div className="announcement">{settings.announcement}</div> : null}
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand" aria-label="AutoStore home">
            <span className="brand-mark">A</span>
            <span className="brand-copy">
              <span className="brand-name">AutoStore</span>
              <span className="brand-tag">Discover. Connect. Trade.</span>
            </span>
          </Link>

          <nav className="main-nav" aria-label="Main navigation">
            <NavLink to="/" end className={navClass}>
              Home
            </NavLink>
            <NavLink to="/explore" className={navClass}>
              Explore
            </NavLink>
            <NavLink to="/categories" className={navClass}>
              Categories
            </NavLink>
            <NavLink to="/stores" className={navClass}>
              Sellers
            </NavLink>
            <NavLink to="/help" className={navClass}>
              Help
            </NavLink>
          </nav>

          <form className="header-search" onSubmit={submitSearch} role="search">
            <Search size={17} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search products"
              aria-label="Search products"
            />
          </form>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setTheme((value) => (value === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              title={theme === 'light' ? 'Dark mode' : 'Light mode'}
            >
              {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
            </button>

            {user ? (
              <>
                <Link to={dashboardPath} className="btn btn-secondary btn-sm header-dashboard">
                  {user.role === 'admin' ? <ShieldCheck size={16} /> : user.role === 'seller' ? <Store size={16} /> : <LayoutDashboard size={16} />}
                  <span>{dashboardLabel}</span>
                </Link>
                {user.role === 'buyer' ? (
                  <Link to="/account?become=seller" className="btn btn-accent btn-sm header-sell">
                    Start selling
                  </Link>
                ) : null}
                <button type="button" className="icon-btn" onClick={() => void logout()} title="Sign out" aria-label="Sign out">
                  <LogOut size={19} />
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm header-signin">
                  Sign in
                </Link>
                <Link to="/register?role=seller" className="btn btn-primary btn-sm header-sell">
                  Start selling
                </Link>
              </>
            )}
            <button
              type="button"
              className="icon-btn mobile-toggle"
              onClick={() => setMobileOpen((value) => !value)}
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <div className="mobile-nav">
            <div className="container">
              <form className="mobile-search" onSubmit={submitSearch} role="search">
                <Search size={17} />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search AutoStore"
                  aria-label="Search AutoStore"
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  Search
                </button>
              </form>
              <nav aria-label="Mobile navigation">
                <NavLink to="/" end className={navClass}>
                  Home
                </NavLink>
                <NavLink to="/explore" className={navClass}>
                  Explore products
                </NavLink>
                <NavLink to="/categories" className={navClass}>
                  Categories
                </NavLink>
                <NavLink to="/stores" className={navClass}>
                  Seller stores
                </NavLink>
                <NavLink to="/help" className={navClass}>
                  Help centre
                </NavLink>
                {user ? (
                  <NavLink to={dashboardPath} className={navClass}>
                    {dashboardLabel}
                  </NavLink>
                ) : (
                  <>
                    <NavLink to="/login" className={navClass}>
                      Sign in
                    </NavLink>
                    <NavLink to="/register?role=seller" className={navClass}>
                      Start selling
                    </NavLink>
                  </>
                )}
              </nav>
            </div>
          </div>
        ) : null}
      </header>
    </>
  );
}
