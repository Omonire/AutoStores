import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bell,
  LayoutDashboard,
  Megaphone,
  Package,
  PlusCircle,
  Settings,
  Sparkles,
  Store,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context';
import { PageLoader } from '../../components/UI';

const NAV_ITEMS = [
  { to: '/seller', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/seller/products', label: 'My Products', icon: Package, end: true },
  { to: '/seller/products/new', label: 'Add Product', icon: PlusCircle },
  { to: '/seller/enquiries', label: 'Buyer Enquiries', icon: Bell },
  { to: '/seller/store', label: 'Store Management', icon: Store },
  { to: '/seller/promotions', label: 'Promotions', icon: Megaphone },
  { to: '/seller/finance', label: 'Sales & Expenses', icon: Wallet },
  { to: '/seller/insights', label: 'AI Insights', icon: Sparkles, premium: true },
];

export default function SellerLayout() {
  const { user, authLoading, settings } = useApp();
  const location = useLocation();

  if (authLoading) return <PageLoader label="Opening seller hub…" />;
  if (!user) {
    return (
      <div className="container page-pad">
        <div className="access-card card">
          <h1>Sign in to open your seller hub</h1>
          <p>Use your seller account to manage products, enquiries and store settings.</p>
          <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className="btn btn-primary">Sign in <ArrowRight size={16} /></Link>
        </div>
      </div>
    );
  }
  if (user.role === 'buyer') {
    return (
      <div className="container page-pad">
        <div className="access-card card">
          <span className="eyebrow">Seller access required</span>
          <h1>Open a free storefront first</h1>
          <p>Your buyer account can become a seller account in a few seconds. Then you can add products and manage them here.</p>
          <Link to="/account?become=seller" className="btn btn-accent">Become a seller <ArrowRight size={16} /></Link>
        </div>
      </div>
    );
  }
  if (user.role === 'admin') {
    return (
      <div className="container page-pad">
        <div className="access-card card">
          <span className="eyebrow">Administrator account</span>
          <h1>Use the admin dashboard</h1>
          <p>Administrator accounts manage the platform rather than a seller storefront.</p>
          <Link to="/admin" className="btn btn-primary">Open admin dashboard <ArrowRight size={16} /></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-shell">
      <div className="container dashboard-grid">
        <aside className="dashboard-sidebar">
          <div className="dashboard-store-card">
            <div className="store-avatar small">{user.store?.logoUrl ? <img src={user.store.logoUrl} alt="" /> : (user.store?.name || 'S').slice(0, 2).toUpperCase()}</div>
            <div>
              <span className="eyebrow eyebrow-small">Seller hub</span>
              <strong>{user.store?.name || 'Your store'}</strong>
            </div>
            <span className={`badge ${user.isPremium ? 'badge-gold' : 'badge-neutral'}`}>{user.isPremium ? 'Premium' : 'Free'}</span>
          </div>
          <nav className="dash-nav" aria-label="Seller dashboard">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `dash-link${isActive ? ' active' : ''}`}>
                  <Icon size={18} />
                  <span>{item.label}</span>
                  {item.premium ? <small className="dash-premium-tag">Premium</small> : null}
                </NavLink>
              );
            })}
            <Link to="/account" className="dash-link">
              <Settings size={18} /> <span>Account Settings</span>
            </Link>
          </nav>
          <div className="dash-side-promo">
            <BarChart3 size={20} />
            <strong>{user.isPremium ? 'Premium is active' : 'Grow with Premium'}</strong>
            <p>{user.isPremium ? 'Your financial analysis and AI recommendations are ready.' : 'Unlock financial tracking, trends and plain-language recommendations.'}</p>
            <Link to="/seller/insights" className="text-btn">{user.isPremium ? 'View insights' : 'Explore Premium'} <ArrowRight size={14} /></Link>
          </div>
        </aside>
        <main className="dashboard-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
