import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  FileClock,
  Flag,
  FolderTree,
  LayoutDashboard,
  Mail,
  Megaphone,
  Package,
  Rocket,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context';
import { PageLoader } from '../../components/UI';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users & sellers', icon: Users },
  { to: '/admin/products', label: 'Listings', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/reports', label: 'Reports & moderation', icon: Flag },
  { to: '/admin/ads', label: 'Advertisements', icon: Megaphone },
  { to: '/admin/promotions', label: 'Promotions', icon: Rocket },
  { to: '/admin/subscriptions', label: 'Subscriptions', icon: Wallet },
  { to: '/admin/messages', label: 'Contact messages', icon: Mail },
  { to: '/admin/settings', label: 'Platform settings', icon: Settings },
  { to: '/admin/audit', label: 'Audit log', icon: FileClock },
];

export default function AdminLayout() {
  const { user, authLoading } = useApp();
  const location = useLocation();

  if (authLoading) return <PageLoader label="Opening admin console…" />;
  if (!user) {
    return (
      <div className="container page-pad">
        <div className="access-card card">
          <h1>Sign in to open the admin console</h1>
          <p>Use an administrator account to manage AutoStore.</p>
          <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className="btn btn-primary">Sign in <ArrowRight size={16} /></Link>
        </div>
      </div>
    );
  }
  if (user.role !== 'admin') {
    return (
      <div className="container page-pad">
        <div className="access-card card">
          <span className="eyebrow">Administrator access required</span>
          <h1>This area is for AutoStore administrators</h1>
          <p>Your account does not have permission to open the admin dashboard.</p>
          <Link to={user.role === 'seller' ? '/seller' : '/'} className="btn btn-primary">
            {user.role === 'seller' ? 'Go to seller hub' : 'Back to AutoStore'} <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-shell admin-shell">
      <div className="container dashboard-grid">
        <aside className="dashboard-sidebar admin-sidebar">
          <div className="dashboard-store-card admin-console-card">
            <div className="store-avatar small admin-avatar"><ShieldCheck size={20} /></div>
            <div>
              <span className="eyebrow eyebrow-small">Admin console</span>
              <strong>{user.name}</strong>
            </div>
          </div>
          <nav className="dash-nav" aria-label="Admin dashboard">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `dash-link${isActive ? ' active' : ''}`}>
                  <Icon size={18} /> <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
          <div className="dash-side-promo admin-side-note">
            <BarChart3 size={19} />
            <strong>Trust first</strong>
            <p>Paid promotion never bypasses moderation. Sensitive admin actions are logged.</p>
            <Link to="/" className="text-btn">View marketplace <ArrowRight size={14} /></Link>
          </div>
        </aside>
        <main className="dashboard-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
