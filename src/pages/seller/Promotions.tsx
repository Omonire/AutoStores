import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Clock, Megaphone, Rocket, Sparkles, Star } from 'lucide-react';
import { useApp } from '../../context';
import { api, formatDate, formatDateTime, formatMoney } from '../../lib/api';
import type { Product } from '../../lib/types';
import { EmptyState, ErrorNotice, InfoNotice, PageLoader, StatusPill } from '../../components/UI';

interface Promotion {
  id: string;
  productId: string;
  productName: string;
  productStatus: string;
  package: string;
  label: string;
  amountCents: number;
  startsAt: string;
  endsAt: string;
  status: string;
  createdAt: string;
}

interface PromotionData {
  promotions: Promotion[];
  packages: Array<{ key: string; label: string; amountCents: number; days: number; featured: boolean }>;
  products: Product[];
}

export default function SellerPromotions() {
  const { settings, toast } = useApp();
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<PromotionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(searchParams.get('product') || '');
  const [selectedPackage, setSelectedPackage] = useState('boost');
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    api<PromotionData>('/api/seller/promotions')
      .then((result) => {
        setData(result);
        setSelectedProduct((current) => current || searchParams.get('product') || result.products[0]?.id || '');
      })
      .catch((err) => setError(err.message || 'Could not load promotions.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedProduct) {
      setError('Choose an active listing to promote.');
      return;
    }
    const product = data?.products.find((item) => item.id === selectedProduct);
    const pkg = data?.packages.find((item) => item.key === selectedPackage);
    if (!product || !pkg) return;
    if (!window.confirm(`Activate ${pkg.label} for “${product.name}”?\n\nPreview payment only — no real charge will be made.`)) return;
    setError('');
    setSubmitting(true);
    try {
      const result = await api<{ message: string }>(`/api/seller/products/${product.id}/promote`, {
        method: 'POST',
        json: { package: selectedPackage },
      });
      toast('success', result.message);
      load();
    } catch (err: any) {
      setError(err.message || 'Could not activate the promotion.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !data) return <PageLoader label="Loading promotions…" />;

  const packages = data?.packages || [];
  const activePromotions = data?.promotions.filter((promo) => promo.status === 'active') || [];

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">Promotions</span>
          <h1>Give your listings more visibility</h1>
          <p>Choose an active product, pick a package and review your promotion history.</p>
        </div>
        <Link to="/seller/products" className="btn btn-secondary">My products <ArrowRight size={16} /></Link>
      </div>

      <InfoNotice>
        <strong>Preview payments:</strong> promotions are activated immediately and recorded for testing. No real charge is made. Exact prices and packages are not yet approved.
      </InfoNotice>
      <ErrorNotice message={error} />

      <div className="promo-layout">
        <form className="card panel stack-form" onSubmit={submit}>
          <div className="panel-head">
            <div>
              <h2><Megaphone size={19} /> New promotion</h2>
              <p>Promoted listings are clearly labelled as Sponsored. They still follow the same moderation rules.</p>
            </div>
          </div>
          <div className="field">
            <label htmlFor="promo-product">Choose an active listing</label>
            <select id="promo-product" className="select" value={selectedProduct} onChange={(event) => setSelectedProduct(event.target.value)} disabled={!data?.products.length}>
              {!data?.products.length ? <option value="">No active listings</option> : null}
              {data?.products.map((product) => (
                <option key={product.id} value={product.id}>{product.name} — {formatMoney(product.priceCents, settings.currency)}</option>
              ))}
            </select>
            <span className="field-hint">Only active listings can be promoted. Paused or sold listings stay hidden.</span>
          </div>

          <div className="promo-options">
            {packages.map((pkg) => {
              const selected = selectedPackage === pkg.key;
              const Icon = pkg.featured ? Star : Rocket;
              return (
                <button key={pkg.key} type="button" className={`promo-option${selected ? ' selected' : ''}`} onClick={() => setSelectedPackage(pkg.key)}>
                  <span className="promo-option-icon"><Icon size={20} /></span>
                  <span className="promo-option-copy">
                    <strong>{pkg.label}</strong>
                    <small>{pkg.days} days · {pkg.featured ? 'Homepage + search visibility' : 'Higher placement in search'}</small>
                  </span>
                  <span className="promo-option-price">
                    <strong>{formatMoney(pkg.amountCents, settings.currency)}</strong>
                    <small>preview</small>
                  </span>
                  <span className={`promo-radio${selected ? ' selected' : ''}`}>{selected ? <Check size={13} /> : null}</span>
                </button>
              );
            })}
          </div>

          <ul className="promo-benefits">
            <li><Check size={15} /> Clearly labelled as Sponsored on product cards and detail pages</li>
            <li><Check size={15} /> Priority placement in default search and category results</li>
            <li><Check size={15} /> Featured placements can appear on the homepage</li>
            <li><Check size={15} /> Moderation standards apply to paid and unpaid listings equally</li>
          </ul>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting || !data?.products.length}>
              <Megaphone size={17} /> {submitting ? 'Activating…' : 'Activate preview promotion'}
            </button>
          </div>
        </form>

        <aside className="promo-summary card">
          <span className="eyebrow eyebrow-small">Seller promotions</span>
          <div className="promo-summary-stat">
            <strong>{activePromotions.length}</strong>
            <span>active promotion{activePromotions.length === 1 ? '' : 's'}</span>
          </div>
          <p>Promotions end automatically. Expired placements are removed from the Sponsored label.</p>
          <Link to="/seller/finance" className="text-btn">Sales & expenses <ArrowRight size={15} /></Link>
          {!settings.allow_premium ? <small className="field-hint">Premium subscriptions are disabled.</small> : null}
          <div className="promo-tip">
            <Sparkles size={17} />
            <span>Want recommendations about which listing to promote? Premium AI Insights uses your views and enquiries.</span>
          </div>
        </aside>
      </div>

      <section className="card panel promos-history">
        <div className="panel-head">
          <div>
            <h2><Clock size={19} /> Promotion history</h2>
            <p>Active and past placements for your listings.</p>
          </div>
        </div>
        {data?.promotions.length ? (
          <div className="table-wrap flush">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Package</th>
                  <th>Recorded amount</th>
                  <th>Runs from</th>
                  <th>Ends</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.promotions.map((promo) => (
                  <tr key={promo.id}>
                    <td><Link to={`/product/${promo.productId}`} className="table-link">{promo.productName}</Link></td>
                    <td>{promo.label}</td>
                    <td>{formatMoney(promo.amountCents, settings.currency)} <small className="muted">preview</small></td>
                    <td>{formatDate(promo.startsAt)}</td>
                    <td>{formatDateTime(promo.endsAt)}</td>
                    <td><StatusPill status={promo.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={<Megaphone size={24} />} title="No promotions yet">
            Choose a listing and package above to run your first preview promotion.
          </EmptyState>
        )}
      </section>
    </div>
  );
}
