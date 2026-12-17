import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, MapPin, Store as StoreIcon, Users } from 'lucide-react';
import { api, formatDate } from '../lib/api';
import type { Product, Store } from '../lib/types';
import ProductCard from '../components/ProductCard';
import { EmptyState, ErrorNotice, PageLoader } from '../components/UI';

export function Stores() {
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api<{ stores: Store[] }>('/api/stores?limit=48')
      .then((result) => {
        if (active) setStores(result.stores);
      })
      .catch((err) => active && setError(err.message || 'Could not load stores.'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <PageLoader label="Loading seller stores…" />;

  return (
    <div className="container page-pad">
      <div className="page-heading">
        <span className="eyebrow">Seller storefronts</span>
        <h1>Meet the sellers</h1>
        <p>Individual sellers, students, small businesses and established stores on AutoStore.</p>
      </div>
      <ErrorNotice message={error} />
      {stores.length ? (
        <div className="store-grid store-grid-page">
          {stores.map((store) => (
            <Link key={store.id} to={`/store/${store.slug}`} className="store-card store-card-large">
              <div className="store-avatar">
                {store.logoUrl ? <img src={store.logoUrl} alt="" /> : store.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="store-card-body">
                <h3>{store.name}</h3>
                <p>{store.description || 'This seller has not added a store description yet.'}</p>
                <div className="store-card-meta">
                  <span><MapPin size={14} /> {store.location || 'Online'}</span>
                  <span><Users size={14} /> {store.listingCount ?? 0} listing{store.listingCount === 1 ? '' : 's'}</span>
                  {store.sellerName ? <span><StoreIcon size={14} /> {store.sellerName}</span> : null}
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState icon={<StoreIcon />} title="No stores yet">Seller storefronts will appear here.</EmptyState>
      )}
    </div>
  );
}

interface StoreResponse {
  store: Store;
  products: Product[];
}

export function StoreDetail() {
  const { key } = useParams();
  const [data, setData] = useState<StoreResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api<StoreResponse>(`/api/stores/${key}`)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => active && setError(err.message || 'Could not load this store.'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [key]);

  if (loading) return <PageLoader label="Opening store…" />;
  if (error || !data) {
    return (
      <div className="container page-pad">
        <ErrorNotice message={error || 'Store not found.'} />
        <Link to="/stores" className="btn btn-secondary"><ArrowLeft size={16} /> All stores</Link>
      </div>
    );
  }

  const { store, products } = data;
  return (
    <div className="container page-pad">
      <Link to="/stores" className="back-link"><ArrowLeft size={16} /> All stores</Link>
      <section className="store-hero">
        <div className="store-hero-avatar">
          {store.logoUrl ? <img src={store.logoUrl} alt="" /> : store.name.slice(0, 2).toUpperCase()}
        </div>
        <div className="store-hero-copy">
          <span className="eyebrow">AutoStore seller</span>
          <h1>{store.name}</h1>
          <p>{store.description || 'This seller has not added a store description yet.'}</p>
          <div className="store-hero-meta">
            <span><MapPin size={15} /> {store.location || 'Online'}</span>
            <span><Users size={15} /> {store.listingCount ?? products.length} active listing{(store.listingCount ?? products.length) === 1 ? '' : 's'}</span>
            {store.sellerName ? <span><StoreIcon size={15} /> {store.sellerName}</span> : null}
            {store.createdAt ? <span>Joined {formatDate(store.createdAt)}</span> : null}
          </div>
        </div>
        {store.contactEmail ? (
          <a href={`mailto:${store.contactEmail}`} className="btn btn-secondary">
            <Mail size={17} /> Email store
          </a>
        ) : null}
      </section>

      <section className="section section-tight">
        <div className="section-head">
          <div>
            <span className="eyebrow">Available products</span>
            <h2 className="section-title">Listings from {store.name}</h2>
          </div>
        </div>
        {products.length ? (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <EmptyState icon={<StoreIcon />} title="No active listings right now">
            This seller does not have active products. Check back later or browse <Link to="/explore">Explore</Link>.
          </EmptyState>
        )}
      </section>
    </div>
  );
}
