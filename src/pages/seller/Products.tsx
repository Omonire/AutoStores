import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  Megaphone,
  PauseCircle,
  Pencil,
  PlusCircle,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context';
import { api, availabilityLabel, formatMoney } from '../../lib/api';
import type { Product } from '../../lib/types';
import { EmptyState, ErrorNotice, PageLoader, StatusPill } from '../../components/UI';

export default function SellerProducts() {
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
    api<{ products: Product[] }>(`/api/seller/products?${params.toString()}`)
      .then((result) => setProducts(result.products))
      .catch((err) => setError(err.message || 'Could not load your products.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const timer = window.setTimeout(load, 200);
    return () => window.clearTimeout(timer);
  }, [q, status]);

  const changeStatus = async (product: Product, nextStatus: string) => {
    setBusyId(product.id);
    try {
      const result = await api<{ product: Product }>(`/api/seller/products/${product.id}/status`, {
        method: 'POST',
        json: { status: nextStatus },
      });
      setProducts((list) =>
        list
          .map((item) => (item.id === product.id ? { ...item, ...result.product } : item))
          .filter((item) => status === 'all' || item.status === status),
      );
      toast('success', nextStatus === 'sold' ? 'Listing marked as sold.' : nextStatus === 'inactive' ? 'Listing paused.' : 'Listing is active again.');
    } catch (err: any) {
      toast('error', err.message || 'Could not update the listing.');
    } finally {
      setBusyId(null);
    }
  };

  const removeProduct = async (product: Product) => {
    if (!window.confirm(`Remove “${product.name}” permanently? This cannot be undone.`)) return;
    setBusyId(product.id);
    try {
      await api(`/api/seller/products/${product.id}`, { method: 'DELETE' });
      setProducts((list) => list.filter((item) => item.id !== product.id));
      toast('success', 'Listing removed.');
    } catch (err: any) {
      toast('error', err.message || 'Could not remove the listing.');
    } finally {
      setBusyId(null);
    }
  };

  const counts = {
    all: products.length,
    active: products.filter((p) => p.status === 'active').length,
    inactive: products.filter((p) => p.status === 'inactive').length,
    sold: products.filter((p) => p.status === 'sold').length,
  };

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">My products</span>
          <h1>Manage listings</h1>
          <p>View, search, edit, pause, mark as sold or remove your products.</p>
        </div>
        <Link to="/seller/products/new" className="btn btn-primary"><PlusCircle size={17} /> Add product</Link>
      </div>

      <div className="list-toolbar">
        <div className="search-input">
          <Search size={17} />
          <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search your products" aria-label="Search your products" />
        </div>
        <div className="segmented">
          {['all', 'active', 'inactive', 'sold'].map((value) => (
            <button key={value} type="button" className={status === value ? 'active' : ''} onClick={() => setStatus(value)}>
              {value === 'all' ? 'All' : value === 'inactive' ? 'Paused' : value[0].toUpperCase() + value.slice(1)}
              <span>{counts[value as keyof typeof counts]}</span>
            </button>
          ))}
        </div>
      </div>

      <ErrorNotice message={error} />
      {loading && !products.length ? (
        <PageLoader label="Loading your products…" />
      ) : products.length ? (
        <div className="table-wrap card">
          <table className="data-table product-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Price</th>
                <th>Status</th>
                <th>Views</th>
                <th>Enquiries</th>
                <th className="align-right">Actions</th>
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
                        <span>
                          {product.categoryName}{product.subcategoryName ? ` · ${product.subcategoryName}` : ''}
                        </span>
                        <div className="table-product-badges">
                          {product.isSponsored ? <span className="badge badge-gold">Sponsored</span> : null}
                          {product.isFeatured ? <span className="badge badge-light">Featured</span> : null}
                          <span className="availability-text">{availabilityLabel(product)}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td><strong>{formatMoney(product.priceCents, settings.currency)}</strong></td>
                  <td><StatusPill status={product.status} /></td>
                  <td>{product.views}</td>
                  <td>{product.enquiryCount}</td>
                  <td>
                    <div className="row-actions">
                      <Link to={`/seller/products/${product.id}/edit`} className="btn btn-secondary btn-xs" title="Edit listing"><Pencil size={14} /> Edit</Link>
                      <Link to={`/seller/promotions?product=${product.id}`} className="btn btn-secondary btn-xs" title="Promote listing"><Megaphone size={14} /> Promote</Link>
                      {product.status === 'active' ? (
                        <>
                          <button type="button" className="btn btn-secondary btn-xs" disabled={busyId === product.id} onClick={() => void changeStatus(product, 'inactive')}><PauseCircle size={14} /> Pause</button>
                          <button type="button" className="btn btn-secondary btn-xs" disabled={busyId === product.id} onClick={() => void changeStatus(product, 'sold')}><CheckCircle2 size={14} /> Mark sold</button>
                        </>
                      ) : (
                        <button type="button" className="btn btn-secondary btn-xs" disabled={busyId === product.id} onClick={() => void changeStatus(product, 'active')}><RotateCcw size={14} /> {product.status === 'sold' ? 'Relist' : 'Activate'}</button>
                      )}
                      <Link to={`/product/${product.id}`} className="icon-btn" title="View listing"><Eye size={17} /></Link>
                      <button type="button" className="icon-btn danger" disabled={busyId === product.id} onClick={() => void removeProduct(product)} title="Remove listing"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          icon={<PlusCircle size={26} />}
          title={q || status !== 'all' ? 'No products match this view' : 'You have no products yet'}
          action={q || status !== 'all' ? <button type="button" className="btn btn-secondary" onClick={() => { setQ(''); setStatus('all'); }}>Clear filters</button> : <Link to="/seller/products/new" className="btn btn-primary">Add your first product</Link>}
        >
          {q || status !== 'all' ? 'Try a different search or status.' : 'Publish a product with clear photos, price and availability.'}
        </EmptyState>
      )}
    </div>
  );
}
