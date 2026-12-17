import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  ChevronRight,
  Handshake,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  Users,
} from 'lucide-react';
import { useApp } from '../context';
import { api, formatMoney } from '../lib/api';
import type { Ad, Category, Product, Store as StoreType } from '../lib/types';
import ProductCard from '../components/ProductCard';
import AdBanner from '../components/AdBanner';
import { CategoryIcon, EmptyState, ErrorNotice, PageLoader } from '../components/UI';

interface HomeData {
  settings: Record<string, string>;
  categories: Category[];
  featured: Product[];
  recent: Product[];
  sponsored: Product[];
  stores: StoreType[];
  ads: Ad[];
  stats: { activeListings: number; sellers: number; categories: number };
}

export default function Home() {
  const { settings, user } = useApp();
  const navigate = useNavigate();
  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    api<HomeData>('/api/home')
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load the marketplace.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    navigate(query.trim() ? `/explore?q=${encodeURIComponent(query.trim())}` : '/explore');
  };

  if (loading) return <PageLoader label="Opening AutoStore…" />;
  if (error || !data) {
    return (
      <div className="container page-pad">
        <ErrorNotice message={error || 'Could not load the marketplace.'} />
      </div>
    );
  }

  const featured = data.featured.length ? data.featured : data.recent.slice(0, 8);
  const featuredMain = featured[0] || data.recent[0];
  const featuredSecond = featured[1] || data.recent[1];
  const featuredThird = data.sponsored[0] || data.recent[2];
  const sellLink = !user ? '/register?role=seller' : user.role === 'seller' ? '/seller' : user.role === 'buyer' ? '/account?become=seller' : '/admin';

  return (
    <div className="home-page">
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">
              <Sparkles size={14} /> A marketplace for everyone
            </span>
            <h1>
              Discover what you need.
              <br />
              <span className="hero-highlight">Connect</span> with sellers you trust.
            </h1>
            <p className="hero-lead">
              AutoStore brings buyers together with students, independent sellers and established stores.
              Search across the marketplace, compare options and contact sellers directly.
            </p>
            <form className="hero-search" onSubmit={submitSearch} role="search">
              <Search size={20} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search phones, fashion, furniture, books…"
                aria-label="Search the marketplace"
              />
              <button type="submit" className="btn btn-primary">
                Search
              </button>
            </form>
            <div className="quick-tags">
              <span>Popular:</span>
              {data.categories.slice(0, 4).map((category) => (
                <Link key={category.id} to={`/explore?category=${category.slug}`}>
                  {category.name}
                </Link>
              ))}
            </div>
            <div className="hero-stats">
              <div>
                <strong>{data.stats.activeListings}</strong>
                <span>Live listings</span>
              </div>
              <div>
                <strong>{data.stats.sellers}</strong>
                <span>Seller stores</span>
              </div>
              <div>
                <strong>{data.stats.categories}</strong>
                <span>Main categories</span>
              </div>
            </div>
            <div className="hero-trust">
              <span><BadgeCheck size={16} /> Free to browse</span>
              <span><Store size={16} /> Free to sell</span>
              <span><ShieldCheck size={16} /> Clear sponsored labels</span>
            </div>
          </div>

          <div className="hero-visual" aria-label="Featured product preview">
            <div className="hero-glow" aria-hidden="true" />
            {featuredMain ? (
              <Link to={`/product/${featuredMain.id}`} className="hero-main-card">
                <img src={featuredMain.image} alt={featuredMain.name} />
                <div className="hero-main-info">
                  <div>
                    <span className="hero-card-label">{featuredMain.isSponsored ? 'Sponsored' : 'Featured find'}</span>
                    <h3>{featuredMain.name}</h3>
                  </div>
                  <strong>{formatMoney(featuredMain.priceCents, settings.currency)}</strong>
                </div>
              </Link>
            ) : null}
            {featuredSecond ? (
              <Link to={`/product/${featuredSecond.id}`} className="hero-float-card hero-float-one">
                <img src={featuredSecond.image} alt="" />
                <div>
                  <span>{featuredSecond.subcategoryName || featuredSecond.categoryName}</span>
                  <strong>{featuredSecond.name}</strong>
                  <em>{formatMoney(featuredSecond.priceCents, settings.currency)}</em>
                </div>
              </Link>
            ) : null}
            {featuredThird ? (
              <Link to={`/product/${featuredThird.id}`} className="hero-float-card hero-float-two">
                <img src={featuredThird.image} alt="" />
                <div>
                  <span>{featuredThird.isSponsored ? 'Sponsored' : 'Popular now'}</span>
                  <strong>{featuredThird.name}</strong>
                  <em>{formatMoney(featuredThird.priceCents, settings.currency)}</em>
                </div>
              </Link>
            ) : null}
            <div className="hero-badge-float">
              <span className="hero-badge-icon"><ShieldCheck size={17} /></span>
              <div>
                <strong>Buy and sell with clarity</strong>
                <span>Contact sellers directly</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container section section-tight">
        <div className="category-grid">
          {data.categories.map((category) => (
            <Link key={category.id} to={`/explore?category=${category.slug}`} className="category-card">
              <span className="category-icon"><CategoryIcon name={category.icon} /></span>
              <span className="category-copy">
                <strong>{category.name}</strong>
                <span>{category.productCount} listing{category.productCount === 1 ? '' : 's'}</span>
              </span>
              <ChevronRight size={17} className="category-arrow" />
            </Link>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <div>
            <span className="eyebrow">Hand-picked for you</span>
            <h2 className="section-title">Featured finds</h2>
            <p className="section-sub">Standout products from sellers across the marketplace.</p>
          </div>
          <Link to="/explore?sort=featured" className="link-more">
            Explore all products <ArrowRight size={16} />
          </Link>
        </div>
        {featured.length ? (
          <div className="product-grid">
            {featured.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <EmptyState title="No featured listings yet" icon={<Tag />}>New listings will appear here as sellers publish them.</EmptyState>
        )}
      </section>

      {data.ads[0] && settings.allow_ads !== '0' ? (
        <section className="container section section-tight">
          <AdBanner ad={data.ads[0]} />
        </section>
      ) : null}

      {data.sponsored.length ? (
        <section className="container section">
          <div className="section-head">
            <div>
              <span className="eyebrow">Promoted by sellers</span>
              <h2 className="section-title">Promoted listings</h2>
              <p className="section-sub">Paid placements are always labelled. Sellers never pay to skip moderation.</p>
            </div>
          </div>
          <div className="product-grid">
            {data.sponsored.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="container section">
        <div className="section-head">
          <div>
            <span className="eyebrow">Fresh on AutoStore</span>
            <h2 className="section-title">Recent listings</h2>
            <p className="section-sub">The newest products from independent sellers and stores.</p>
          </div>
          <Link to="/explore?sort=newest" className="link-more">
            Browse newest <ArrowRight size={16} />
          </Link>
        </div>
        <div className="product-grid">
          {data.recent.slice(0, 8).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="sell-band">
        <div className="container sell-band-inner">
          <div>
            <span className="eyebrow eyebrow-gold">Sell with AutoStore</span>
            <h2>Have something to sell? Open a storefront for free.</h2>
            <p>List products, manage availability and hear from buyers. Upgrade only when you want advanced tools.</p>
          </div>
          <div className="sell-band-actions">
            <Link to={sellLink} className="btn btn-accent btn-lg">
              {user?.role === 'seller' ? 'Open seller hub' : 'Start selling'} <ArrowRight size={18} />
            </Link>
            <Link to="/help#sellers" className="btn btn-outline-light btn-lg">
              Seller guide
            </Link>
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <div>
            <span className="eyebrow">How it works</span>
            <h2 className="section-title">From listing to handshake in four steps</h2>
            <p className="section-sub">AutoStore is a product-discovery and seller-connection marketplace.</p>
          </div>
        </div>
        <div className="steps-grid">
          {[
            { icon: Store, num: '01', title: 'Seller lists', copy: 'A seller creates a listing with clear photos, price, condition and availability.' },
            { icon: Search, num: '02', title: 'Buyer discovers', copy: 'The buyer searches, filters and opens the product page to compare options.' },
            { icon: Handshake, num: '03', title: 'Buyer contacts', copy: 'The buyer sends an enquiry from the listing using the seller contact option.' },
            { icon: BadgeCheck, num: '04', title: 'Parties arrange', copy: 'Buyer and seller agree on payment and delivery or collection directly.' },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.num} className="step-card">
                <div className="step-top">
                  <span className="step-icon"><Icon size={22} /></span>
                  <span className="step-num">{step.num}</span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
              </div>
            );
          })}
        </div>
        <div className="safety-strip">
          <ShieldCheck size={20} />
          <p>
            <strong>Payments happen outside AutoStore.</strong> Arrange payment and delivery or collection directly with
            the seller, and meet in a safe public place where possible. Read our <Link to="/help#safety">safety guidance</Link>.
          </p>
        </div>
      </section>

      <section className="container section section-last">
        <div className="section-head">
          <div>
            <span className="eyebrow">Seller highlights</span>
            <h2 className="section-title">Meet the people behind the listings</h2>
            <p className="section-sub">Individual sellers, students, small businesses and established stores.</p>
          </div>
          <Link to="/stores" className="link-more">
            View all stores <ArrowRight size={16} />
          </Link>
        </div>
        <div className="store-grid">
          {data.stores.map((store) => (
            <Link key={store.id} to={`/store/${store.slug}`} className="store-card">
              <div className="store-avatar">
                {store.logoUrl ? <img src={store.logoUrl} alt="" /> : store.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="store-card-body">
                <h3>{store.name}</h3>
                <p>{store.description}</p>
                <div className="store-card-meta">
                  <span><MapPin size={14} /> {store.location || 'Online'}</span>
                  <span><Users size={14} /> {store.listingCount ?? 0} listing{store.listingCount === 1 ? '' : 's'}</span>
                </div>
              </div>
              <ArrowRight size={18} className="store-card-arrow" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
