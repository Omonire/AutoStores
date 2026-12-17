import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Eye,
  Mail,
  Package,
  PlusCircle,
  Sparkles,
  Store,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../../context';
import { api, formatMoney, timeAgo } from '../../lib/api';
import type { Product } from '../../lib/types';
import { EmptyState, ErrorNotice, PageLoader, StatusPill } from '../../components/UI';

interface OverviewData {
  stats: { active: number; sold: number; total: number; views: number; enquiries: number; newEnquiries: number };
  recentEnquiries: Array<{ id: string; productId: string; productName: string; buyerName: string; buyerEmail: string; message: string; status: string; createdAt: string }>;
  recentProducts: Product[];
  store: { name: string; slug: string } | null;
}

export default function SellerOverview() {
  const { user, settings, toast } = useApp();
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    api<OverviewData>('/api/seller/overview')
      .then(setData)
      .catch((err) => setError(err.message || 'Could not load your dashboard.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markEnquiry = async (id: string, status: string) => {
    try {
      await api(`/api/seller/enquiries/${id}`, { method: 'PATCH', json: { status } });
      toast('success', status === 'replied' ? 'Enquiry marked as replied.' : 'Enquiry marked as read.');
      load();
    } catch (err: any) {
      toast('error', err.message || 'Could not update the enquiry.');
    }
  };

  if (loading && !data) return <PageLoader label="Loading your overview…" />;
  if (error && !data) return <ErrorNotice message={error} />;
  if (!data) return null;

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">Seller overview</span>
          <h1>Welcome back, {user?.name.split(' ')[0]}</h1>
          <p>Here is what is happening with {data.store?.name || 'your store'} right now.</p>
        </div>
        <div className="inline-actions">
          <Link to="/seller/products/new" className="btn btn-primary"><PlusCircle size={17} /> Add product</Link>
          {data.store ? <Link to={`/store/${data.store.slug}`} className="btn btn-secondary"><Store size={16} /> View store</Link> : null}
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-icon"><Package size={20} /></span>
          <span className="stat-label">Active listings</span>
          <strong>{data.stats.active}</strong>
          <small>{data.stats.total} total listing{data.stats.total === 1 ? '' : 's'}</small>
        </div>
        <div className="stat-card">
          <span className="stat-icon"><TrendingUp size={20} /></span>
          <span className="stat-label">Sold products</span>
          <strong>{data.stats.sold}</strong>
          <small>Marked sold by you</small>
        </div>
        <div className="stat-card">
          <span className="stat-icon"><Eye size={20} /></span>
          <span className="stat-label">Listing views</span>
          <strong>{data.stats.views}</strong>
          <small>All-time across your listings</small>
        </div>
        <div className="stat-card">
          <span className="stat-icon"><Bell size={20} /></span>
          <span className="stat-label">Buyer enquiries</span>
          <strong>{data.stats.enquiries}</strong>
          <small>{data.stats.newEnquiries} new to review</small>
        </div>
      </div>

      {user && !user.isPremium ? (
        <section className="premium-cta card">
          <span className="premium-cta-icon"><Sparkles size={22} /></span>
          <div>
            <span className="eyebrow eyebrow-small">AutoStore AI Insights</span>
            <h2>Turn your listing activity into clearer decisions</h2>
            <p>Premium adds financial tracking, sales trends, product performance reports and plain-language recommendations.</p>
          </div>
          <Link to="/seller/insights" className="btn btn-accent">Explore Premium <ArrowRight size={16} /></Link>
        </section>
      ) : null}

      <div className="dash-two-col">
        <section className="card panel">
          <div className="panel-head">
            <div>
              <h2><Bell size={19} /> Recent enquiries</h2>
              <p>Messages from buyers interested in your listings.</p>
            </div>
            <Link to="/seller/enquiries" className="link-more">View all <ArrowRight size={15} /></Link>
          </div>
          {data.recentEnquiries.length ? (
            <div className="enquiry-mini-list">
              {data.recentEnquiries.map((enquiry) => (
                <div key={enquiry.id} className="enquiry-mini">
                  <div className="enquiry-mini-top">
                    <strong>{enquiry.buyerName}</strong>
                    <span>{timeAgo(enquiry.createdAt)}</span>
                  </div>
                  <Link to={`/product/${enquiry.productId}`} className="enquiry-mini-product">{enquiry.productName}</Link>
                  <p>{enquiry.message}</p>
                  <div className="enquiry-mini-actions">
                    <StatusPill status={enquiry.status} />
                    <a href={`mailto:${enquiry.buyerEmail}`} className="text-btn"><Mail size={14} /> Reply by email</a>
                    {enquiry.status === 'new' ? (
                      <button type="button" className="text-btn" onClick={() => void markEnquiry(enquiry.id, 'read')}>Mark read</button>
                    ) : null}
                    {enquiry.status !== 'replied' ? (
                      <button type="button" className="text-btn" onClick={() => void markEnquiry(enquiry.id, 'replied')}>Mark replied</button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={<Bell size={24} />} title="No enquiries yet">
              When a buyer contacts you about a listing, the message will appear here and in Buyer Enquiries.
            </EmptyState>
          )}
        </section>

        <section className="card panel">
          <div className="panel-head">
            <div>
              <h2><Package size={19} /> Recent activity</h2>
              <p>Your most recently updated listings.</p>
            </div>
            <Link to="/seller/products" className="link-more">My products <ArrowRight size={15} /></Link>
          </div>
          {data.recentProducts.length ? (
            <div className="recent-product-list">
              {data.recentProducts.map((product) => (
                <Link key={product.id} to={`/seller/products/${product.id}/edit`} className="recent-product">
                  <img src={product.image} alt="" />
                  <div>
                    <strong>{product.name}</strong>
                    <span>{formatMoney(product.priceCents, settings.currency)} · {product.views} views</span>
                  </div>
                  <StatusPill status={product.status} />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Package size={24} />}
              title="You have no listings yet"
              action={<Link to="/seller/products/new" className="btn btn-primary btn-sm">Add your first product</Link>}
            >
              Publish a product so buyers can discover your store.
            </EmptyState>
          )}
        </section>
      </div>
    </div>
  );
}
