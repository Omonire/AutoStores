import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Check,
  Eye,
  Flag,
  FolderTree,
  Mail,
  Megaphone,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../../context';
import { api, formatDate, formatDateTime, formatMoney, timeAgo } from '../../lib/api';
import type { Category, Product } from '../../lib/types';
import { CategoryIcon, EmptyState, ErrorNotice, InfoNotice, PageLoader, StatusPill } from '../../components/UI';

interface OverviewData {
  counts: {
    users: number;
    sellers: number;
    buyers: number;
    activeProducts: number;
    totalProducts: number;
    openReports: number;
    newMessages: number;
    pendingAds: number;
    activePromos: number;
    activeSubscriptions: number;
  };
  revenue: { promotionCents: number; subscriptionCents: number; totalCents: number; note: string };
  recentUsers: Array<{ id: string; name: string; email: string; role: string; plan: string; suspended: boolean; createdAt: string }>;
  recentProducts: Product[];
  openReports: Array<{ id: string; targetType: string; targetId: string; targetLabel: string; reason: string; details: string; reporterName: string; status: string; createdAt: string }>;
}

export function AdminOverview() {
  const { settings } = useApp();
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api<OverviewData>('/api/admin/overview')
      .then(setData)
      .catch((err) => setError(err.message || 'Could not load admin overview.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading platform overview…" />;
  if (error || !data) return <ErrorNotice message={error || 'Could not load overview.'} />;

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">Platform overview</span>
          <h1>AutoStore at a glance</h1>
          <p>Users, listings, moderation, paid services and recent activity.</p>
        </div>
        <div className="inline-actions">
          <Link to="/admin/reports" className="btn btn-primary"><Flag size={16} /> Review reports {data.counts.openReports ? `(${data.counts.openReports})` : ''}</Link>
          <Link to="/" className="btn btn-secondary">View marketplace</Link>
        </div>
      </div>

      <div className="stat-grid">
        <Link to="/admin/users" className="stat-card stat-link">
          <span className="stat-icon"><Users size={20} /></span>
          <span className="stat-label">Total users</span>
          <strong>{data.counts.users}</strong>
          <small>{data.counts.sellers} sellers · {data.counts.buyers} buyers</small>
        </Link>
        <Link to="/admin/products" className="stat-card stat-link">
          <span className="stat-icon"><ShieldCheck size={20} /></span>
          <span className="stat-label">Active listings</span>
          <strong>{data.counts.activeProducts}</strong>
          <small>{data.counts.totalProducts} total visible or moderated</small>
        </Link>
        <Link to="/admin/reports" className="stat-card stat-link">
          <span className="stat-icon"><Flag size={20} /></span>
          <span className="stat-label">Open reports</span>
          <strong>{data.counts.openReports}</strong>
          <small>{data.counts.pendingAds} ads pending review</small>
        </Link>
        <Link to="/admin/promotions" className="stat-card stat-link stat-highlight">
          <span className="stat-icon"><Wallet size={20} /></span>
          <span className="stat-label">Preview revenue</span>
          <strong>{formatMoney(data.revenue.totalCents, settings.currency)}</strong>
          <small>{data.revenue.note}</small>
        </Link>
      </div>

      <div className="admin-quick-grid">
        <Link to="/admin/promotions" className="admin-quick-card"><Megaphone size={19} /><div><strong>{data.counts.activePromos}</strong><span>Active promotions</span></div><ArrowRight size={16} /></Link>
        <Link to="/admin/subscriptions" className="admin-quick-card"><BadgeCheck size={19} /><div><strong>{data.counts.activeSubscriptions}</strong><span>Premium subscriptions</span></div><ArrowRight size={16} /></Link>
        <Link to="/admin/messages" className="admin-quick-card"><Mail size={19} /><div><strong>{data.counts.newMessages}</strong><span>New contact messages</span></div><ArrowRight size={16} /></Link>
        <Link to="/admin/ads" className="admin-quick-card"><TrendingUp size={19} /><div><strong>{data.counts.pendingAds}</strong><span>Ads awaiting approval</span></div><ArrowRight size={16} /></Link>
      </div>

      <div className="dash-two-col">
        <section className="card panel">
          <div className="panel-head">
            <div>
              <h2><Flag size={19} /> Open moderation reports</h2>
              <p>Reports that still need a decision.</p>
            </div>
            <Link to="/admin/reports" className="link-more">All reports <ArrowRight size={15} /></Link>
          </div>
          {data.openReports.length ? (
            <div className="report-mini-list">
              {data.openReports.map((report) => (
                <Link key={report.id} to="/admin/reports" className="report-mini">
                  <span className="report-mini-icon"><AlertTriangle size={17} /></span>
                  <div>
                    <strong>{report.reason} · {report.targetLabel || report.targetType}</strong>
                    <p>{report.details || 'No extra details provided.'}</p>
                    <span>Reported by {report.reporterName || 'Guest'} · {timeAgo(report.createdAt)}</span>
                  </div>
                  <ArrowRight size={16} />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState icon={<Check size={24} />} title="No open reports">The moderation queue is clear.</EmptyState>
          )}
        </section>

        <section className="card panel">
          <div className="panel-head">
            <div>
              <h2><Users size={19} /> Newest users</h2>
              <p>Recent account registrations.</p>
            </div>
            <Link to="/admin/users" className="link-more">Manage users <ArrowRight size={15} /></Link>
          </div>
          <div className="recent-user-list">
            {data.recentUsers.map((user) => (
              <div key={user.id} className="recent-user">
                <span className="enquiry-avatar">{user.name.slice(0, 2).toUpperCase()}</span>
                <div>
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>
                <span className="badge badge-outline">{user.role}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card panel">
        <div className="panel-head">
          <div>
            <h2>Recent listings</h2>
            <p>Newest products across the marketplace.</p>
          </div>
          <Link to="/admin/products" className="link-more">Moderate listings <ArrowRight size={15} /></Link>
        </div>
        <div className="table-wrap flush">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Store</th>
                <th>Price</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {data.recentProducts.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div className="table-product">
                      <img src={product.image} alt="" />
                      <Link to={`/product/${product.id}`} className="table-product-name">{product.name}</Link>
                    </div>
                  </td>
                  <td>{product.store.name}</td>
                  <td>{formatMoney(product.priceCents, settings.currency)}</td>
                  <td><StatusPill status={product.status} /></td>
                  <td>{formatDate(product.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  plan: string;
  planStatus: string;
  isPremium: boolean;
  suspended: boolean;
  createdAt: string;
  storeId: string | null;
  storeName: string | null;
  storeSlug: string | null;
  listingCount: number;
}

export function AdminUsers() {
  const { user: me, toast } = useApp();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [role, setRole] = useState('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (role !== 'all') params.set('role', role);
    api<{ users: AdminUser[] }>(`/api/admin/users?${params.toString()}`)
      .then((result) => setUsers(result.users))
      .catch((err) => setError(err.message || 'Could not load users.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const timer = window.setTimeout(load, 200);
    return () => window.clearTimeout(timer);
  }, [q, role]);

  const updateUser = async (target: AdminUser, changes: Record<string, any>, message: string) => {
    setBusyId(target.id);
    try {
      await api(`/api/admin/users/${target.id}`, { method: 'PATCH', json: changes });
      toast('success', message);
      load();
    } catch (err: any) {
      toast('error', err.message || 'Could not update the user.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">Users & sellers</span>
          <h1>Manage accounts</h1>
          <p>Change roles, suspend accounts, grant Premium access and review stores.</p>
        </div>
      </div>

      <div className="list-toolbar">
        <div className="search-input">
          <Search size={17} />
          <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search name, email or store" aria-label="Search users" />
        </div>
        <div className="segmented">
          {['all', 'buyer', 'seller', 'admin'].map((value) => (
            <button key={value} type="button" className={role === value ? 'active' : ''} onClick={() => setRole(value)}>
              {value === 'all' ? 'All roles' : value[0].toUpperCase() + value.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <ErrorNotice message={error} />
      {loading && !users.length ? (
        <PageLoader label="Loading users…" />
      ) : users.length ? (
        <div className="table-wrap card">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Plan</th>
                <th>Store</th>
                <th>Status</th>
                <th>Joined</th>
                <th className="align-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((account) => (
                <tr key={account.id} className={account.suspended ? 'row-muted' : ''}>
                  <td>
                    <div className="user-cell">
                      <span className="enquiry-avatar">{account.name.slice(0, 2).toUpperCase()}</span>
                      <div>
                        <strong>{account.name} {account.id === me?.id ? <small className="muted">(you)</small> : null}</strong>
                        <span>{account.email}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <select
                      className="select select-sm"
                      value={account.role}
                      disabled={busyId === account.id || account.id === me?.id}
                      onChange={(event) => void updateUser(account, { role: event.target.value }, `Role changed to ${event.target.value}.`)}
                      aria-label={`Role for ${account.name}`}
                    >
                      <option value="buyer">Buyer</option>
                      <option value="seller">Seller</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>
                    {account.role === 'seller' ? (
                      <button
                        type="button"
                        className={`badge ${account.plan === 'premium' ? 'badge-gold' : 'badge-neutral'} badge-btn`}
                        disabled={busyId === account.id}
                        onClick={() => void updateUser(account, { plan: account.plan === 'premium' ? 'free' : 'premium' }, account.plan === 'premium' ? 'Premium removed.' : 'Premium granted.')}
                        title="Toggle Premium plan"
                      >
                        {account.plan === 'premium' ? 'Premium' : 'Free'}
                      </button>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td>
                    {account.storeId ? (
                      <Link to={`/store/${account.storeSlug}`} className="table-link">{account.storeName}</Link>
                    ) : (
                      <span className="muted">No store</span>
                    )}
                  </td>
                  <td><StatusPill status={account.suspended ? 'suspended' : 'active'} /></td>
                  <td>{formatDate(account.createdAt)}</td>
                  <td>
                    <div className="row-actions">
                      {account.id !== me?.id ? (
                        <button
                          type="button"
                          className={`btn btn-xs ${account.suspended ? 'btn-secondary' : 'btn-danger-outline'}`}
                          disabled={busyId === account.id}
                          onClick={() => {
                            if (!account.suspended && !window.confirm(`Suspend ${account.name}? Their active sessions will end.`)) return;
                            void updateUser(account, { suspended: !account.suspended }, account.suspended ? 'Account restored.' : 'Account suspended.');
                          }}
                        >
                          {account.suspended ? 'Restore' : 'Suspend'}
                        </button>
                      ) : (
                        <span className="muted">Protected</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={<Users size={26} />} title="No users match this view">Try another search or role filter.</EmptyState>
      )}
    </div>
  );
}

export function AdminProducts() {
  const { settings, toast } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (status !== 'all') params.set('status', status);
    api<{ products: Product[] }>(`/api/admin/products?${params.toString()}`)
      .then((result) => setProducts(result.products))
      .catch((err) => setError(err.message || 'Could not load listings.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const timer = window.setTimeout(load, 200);
    return () => window.clearTimeout(timer);
  }, [q, status]);

  const setProductStatus = async (product: Product, nextStatus: string) => {
    if (nextStatus === 'removed' && !window.confirm(`Remove “${product.name}” from the marketplace? The seller will no longer be able to edit it.`)) return;
    setBusyId(product.id);
    try {
      await api(`/api/admin/products/${product.id}`, { method: 'PATCH', json: { status: nextStatus } });
      toast('success', `Listing marked ${nextStatus}.`);
      load();
    } catch (err: any) {
      toast('error', err.message || 'Could not update the listing.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">Listings</span>
          <h1>Moderate products</h1>
          <p>Review, pause, restore or remove listings. Paid placements follow the same rules.</p>
        </div>
      </div>

      <div className="list-toolbar">
        <div className="search-input">
          <Search size={17} />
          <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search product, store or seller" aria-label="Search listings" />
        </div>
        <div className="segmented">
          {['all', 'active', 'inactive', 'sold', 'removed'].map((value) => (
            <button key={value} type="button" className={status === value ? 'active' : ''} onClick={() => setStatus(value)}>
              {value === 'all' ? 'All' : value === 'inactive' ? 'Paused' : value[0].toUpperCase() + value.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <ErrorNotice message={error} />
      {loading && !products.length ? (
        <PageLoader label="Loading listings…" />
      ) : products.length ? (
        <div className="table-wrap card">
          <table className="data-table product-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Store / seller</th>
                <th>Price</th>
                <th>Status</th>
                <th>Flags</th>
                <th className="align-right">Moderation</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div className="table-product">
                      <img src={product.image} alt="" />
                      <div>
                        <Link to={`/product/${product.id}`} className="table-product-name">{product.name}</Link>
                        <span>{product.categoryName}{product.subcategoryName ? ` · ${product.subcategoryName}` : ''}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <Link to={`/store/${product.store.slug}`} className="table-link">{product.store.name}</Link>
                    <small className="table-note">{product.seller.name}</small>
                  </td>
                  <td>{formatMoney(product.priceCents, settings.currency)}</td>
                  <td><StatusPill status={product.status} /></td>
                  <td>
                    <div className="table-product-badges">
                      {product.isSponsored ? <span className="badge badge-gold">Sponsored</span> : null}
                      {product.isFeatured ? <span className="badge badge-light">Featured</span> : null}
                      {!product.isSponsored && !product.isFeatured ? <span className="muted">—</span> : null}
                    </div>
                  </td>
                  <td>
                    <div className="row-actions">
                      <select
                        className="select select-sm"
                        value={product.status}
                        disabled={busyId === product.id}
                        onChange={(event) => void setProductStatus(product, event.target.value)}
                        aria-label={`Status for ${product.name}`}
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Paused</option>
                        <option value="sold">Sold</option>
                        <option value="removed">Removed</option>
                      </select>
                      <Link to={`/product/${product.id}`} className="icon-btn" title="View listing"><Eye size={17} /></Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={<ShieldCheck size={26} />} title="No listings match this view">Try another search or status.</EmptyState>
      )}
    </div>
  );
}

const ICON_OPTIONS = ['smartphone', 'shirt', 'armchair', 'book-open', 'sparkles', 'dumbbell', 'briefcase', 'tag'];

export function AdminCategories() {
  const { toast, refreshCategories } = useApp();
  const [tree, setTree] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Category | { id: string; name: string; slug: string; description: string; icon: string; parentId: string | null; sortOrder: number; children?: any[] } | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('tag');
  const [parentId, setParentId] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    api<{ categories: Category[] }>('/api/admin/categories')
      .then((result) => setTree(result.categories))
      .catch((err) => setError(err.message || 'Could not load categories.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setDescription('');
    setIcon('tag');
    setParentId('');
    setSortOrder('0');
    setError('');
  };

  const startEdit = (category: any) => {
    setEditing(category);
    setName(category.name);
    setSlug(category.slug);
    setDescription(category.description || '');
    setIcon(category.icon || 'tag');
    setParentId(category.parentId || category.parent_id || '');
    setSortOrder(String(category.sortOrder ?? category.sort_order ?? 0));
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = { name, slug, description, icon, parentId: parentId || null, sortOrder: Number(sortOrder) || 0 };
      if (editing) {
        await api(`/api/admin/categories/${editing.id}`, { method: 'PUT', json: payload });
        toast('success', 'Category updated.');
      } else {
        await api('/api/admin/categories', { method: 'POST', json: payload });
        toast('success', 'Category created.');
      }
      resetForm();
      load();
      await refreshCategories();
    } catch (err: any) {
      setError(err.message || 'Could not save the category.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (category: { id: string; name: string }) => {
    if (!window.confirm(`Delete the category “${category.name}”?`)) return;
    try {
      await api(`/api/admin/categories/${category.id}`, { method: 'DELETE' });
      toast('success', 'Category deleted.');
      load();
      await refreshCategories();
    } catch (err: any) {
      toast('error', err.message || 'Could not delete the category.');
    }
  };

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">Categories</span>
          <h1>Organise the marketplace</h1>
          <p>Categories have two levels: a main category and its subcategories.</p>
        </div>
      </div>

      <div className="category-admin-layout">
        <div className="category-admin-list">
          <ErrorNotice message={!editing ? error : ''} />
          {loading ? (
            <PageLoader label="Loading categories…" />
          ) : (
            tree.map((parent) => (
              <section key={parent.id} className="card panel category-admin-card">
                <div className="category-admin-head">
                  <span className="category-panel-icon"><CategoryIcon name={parent.icon} size={22} /></span>
                  <div>
                    <h2>{parent.name}</h2>
                    <p>{parent.description || 'No description'} · /{parent.slug}</p>
                  </div>
                  <div className="row-actions">
                    <button type="button" className="btn btn-secondary btn-xs" onClick={() => startEdit(parent)}><Pencil size={13} /> Edit</button>
                    <button type="button" className="btn btn-danger-outline btn-xs" onClick={() => void remove(parent)}><Trash2 size={13} /> Delete</button>
                  </div>
                </div>
                <div className="category-admin-children">
                  {parent.children.length ? (
                    parent.children.map((child) => (
                      <div key={child.id} className="category-admin-child">
                        <div>
                          <strong>{child.name}</strong>
                          <span>{child.productCount} listing{child.productCount === 1 ? '' : 's'} · /{child.slug}</span>
                        </div>
                        <div className="row-actions">
                          <button type="button" className="btn btn-ghost btn-xs" onClick={() => startEdit(child)}><Pencil size={13} /> Edit</button>
                          <button type="button" className="btn btn-ghost btn-xs danger-text" onClick={() => void remove(child)}><Trash2 size={13} /> Delete</button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <span className="muted">No subcategories yet.</span>
                  )}
                </div>
              </section>
            ))
          )}
        </div>

        <form className="card panel stack-form category-admin-form" onSubmit={submit}>
          <div className="panel-head">
            <div>
              <h2><FolderTree size={19} /> {editing ? 'Edit category' : 'Add category'}</h2>
              <p>{editing ? 'Update the category details below.' : 'Create a main category or a subcategory.'}</p>
            </div>
            {editing ? <button type="button" className="icon-btn" onClick={resetForm} title="Cancel editing"><X size={18} /></button> : null}
          </div>
          <div className="field">
            <label htmlFor="cat-name">Name</label>
            <input id="cat-name" className="input" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={60} />
          </div>
          <div className="form-grid two">
            <div className="field">
              <label htmlFor="cat-slug">Slug</label>
              <input id="cat-slug" className="input" value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="auto from name" maxLength={60} />
            </div>
            <div className="field">
              <label htmlFor="cat-icon">Icon</label>
              <select id="cat-icon" className="select" value={icon} onChange={(event) => setIcon(event.target.value)}>
                {ICON_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="cat-description">Description</label>
            <textarea id="cat-description" className="textarea" rows={3} value={description} onChange={(event) => setDescription(event.target.value)} maxLength={300} />
          </div>
          <div className="form-grid two">
            <div className="field">
              <label htmlFor="cat-parent">Parent category</label>
              <select id="cat-parent" className="select" value={parentId} onChange={(event) => setParentId(event.target.value)}>
                <option value="">None (main category)</option>
                {tree.filter((parent) => !editing || parent.id !== editing.id).map((parent) => (
                  <option key={parent.id} value={parent.id}>{parent.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="cat-order">Sort order</label>
              <input id="cat-order" className="input" type="number" min="0" max="999" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} />
            </div>
          </div>
          <ErrorNotice message={editing ? error : ''} />
          <div className="form-actions">
            {editing ? <button type="button" className="btn btn-ghost" onClick={resetForm}>Cancel</button> : null}
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save category' : <><Plus size={16} /> Add category</>}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
