import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Eye,
  Info,
  Loader2,
  MessageSquare,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context';
import { api, formatDateTime, formatMoney } from '../../lib/api';
import { ErrorNotice, InfoNotice, PageLoader } from '../../components/UI';

interface Summary {
  revenueCents: number;
  productCostsCents: number;
  expensesCents: number;
  profitCents: number;
  unitsSold: number;
}

interface ProductPerf {
  id: string;
  name: string;
  status: string;
  priceCents: number;
  viewsTotal: number;
  viewsCurrent: number;
  viewsPrevious: number;
  enquiriesTotal: number;
  enquiriesCurrent: number;
}

interface InsightData {
  generatedAt: string;
  periodDays: number;
  currency: string;
  summary: Summary;
  previous: Summary;
  changes: { revenuePct: number | null; profitPct: number | null; expensesPct: number | null; unitsPct: number | null };
  topProducts: ProductPerf[];
  attentionProducts: ProductPerf[];
  products: ProductPerf[];
  categoryTrends: Array<{ category: string; viewsCurrent: number; viewsPrevious: number; enquiriesCurrent: number; enquiriesPrevious: number; viewsChangePct: number | null }>;
  recommendations: Array<{ title: string; body: string; tone: 'positive' | 'attention' | 'neutral' }>;
  disclaimer: string;
}

function ChangeBadge({ value, suffix = '%' }: { value: number | null; suffix?: string }) {
  if (value === null) return <span className="change-badge change-new">New</span>;
  if (value === 0) return <span className="change-badge change-flat">No change</span>;
  const up = value > 0;
  return (
    <span className={`change-badge ${up ? 'change-up' : 'change-down'}`}>
      {up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
      {up ? '+' : ''}{value}{suffix}
    </span>
  );
}

export default function SellerInsights() {
  const { user, refreshUser, toast } = useApp();
  const [period, setPeriod] = useState<30 | 90>(30);
  const [data, setData] = useState<InsightData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activating, setActivating] = useState(false);

  const load = (days: 30 | 90) => {
    setLoading(true);
    setError('');
    api<InsightData>(`/api/seller/insights?period=${days}`)
      .then(setData)
      .catch((err) => setError(err.message || 'Could not load insights.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user?.isPremium) load(period);
  }, [user?.isPremium, period]);

  const activatePremium = async () => {
    setActivating(true);
    setError('');
    try {
      const result = await api<{ message: string }>('/api/seller/subscription', { method: 'POST', json: { plan: 'premium' } });
      await refreshUser();
      toast('success', result.message);
    } catch (err: any) {
      setError(err.message || 'Could not activate Premium preview.');
    } finally {
      setActivating(false);
    }
  };

  const downgrade = async () => {
    if (!window.confirm('Switch back to the Free seller plan? Premium insights and financial tracking will be locked.')) return;
    try {
      const result = await api<{ message: string }>('/api/seller/subscription', { method: 'POST', json: { plan: 'free' } });
      await refreshUser();
      setData(null);
      toast('info', result.message);
    } catch (err: any) {
      toast('error', err.message || 'Could not change your plan.');
    }
  };

  if (!user?.isPremium) {
    return (
      <div className="dash-page">
        <div className="dash-heading">
          <div>
            <span className="eyebrow">AutoStore AI Insights</span>
            <h1>Understand your store performance</h1>
            <p>A Premium toolkit that turns your own records and marketplace activity into clearer decisions.</p>
          </div>
        </div>
        <section className="premium-locked card">
          <span className="premium-locked-icon"><Sparkles size={28} /></span>
          <span className="eyebrow eyebrow-small">Premium seller plan</span>
          <h2>See what is working — and what needs attention</h2>
          <p>
            Keep the free plan for storefronts, uploads, enquiries and basic stats. Upgrade to Premium for financial
            tracking, sales trends, product performance reports and plain-language recommendations.
          </p>
          <div className="premium-feature-grid">
            <div><Wallet size={19} /><span>Record sales, costs and expenses privately</span></div>
            <div><BarChart3 size={19} /><span>Compare this period with the previous period</span></div>
            <div><Eye size={19} /><span>Spot listings with views but few enquiries</span></div>
            <div><TrendingUp size={19} /><span>See marketplace category trends</span></div>
          </div>
          <ErrorNotice message={error} />
          <button type="button" className="btn btn-accent btn-lg" onClick={() => void activatePremium()} disabled={activating}>
            {activating ? <Loader2 size={18} className="spin" /> : <Sparkles size={18} />}
            {activating ? 'Activating…' : 'Activate Premium preview'}
          </button>
          <span className="field-hint">Preview upgrade — no payment is taken. Exact subscription pricing is not final.</span>
        </section>
        <section className="card panel premium-preview-panel">
          <div className="panel-head">
            <div>
              <h2>What the Free plan includes</h2>
              <p>Basic seller access stays useful without a subscription.</p>
            </div>
          </div>
          <div className="plan-compare">
            <div>
              <h3>Free Seller Plan</h3>
              <ul>
                <li><Check size={15} /> Storefront and public profile</li>
                <li><Check size={15} /> Product uploads and listing management</li>
                <li><Check size={15} /> Buyer enquiries</li>
                <li><Check size={15} /> Basic listing statistics</li>
                <li><Check size={15} /> Optional promoted listings</li>
              </ul>
            </div>
            <div className="plan-featured">
              <h3>Premium Seller Plan</h3>
              <ul>
                <li><Check size={15} /> Everything in Free</li>
                <li><Check size={15} /> AutoStore AI Insights</li>
                <li><Check size={15} /> Financial tracking and profit estimates</li>
                <li><Check size={15} /> Product performance reports</li>
                <li><Check size={15} /> Personalised recommendations</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">AutoStore AI Insights</span>
          <h1>Your store, in clearer focus</h1>
          <p>Private analysis based on your recorded sales, expenses and listing activity.</p>
        </div>
        <div className="inline-actions">
          <div className="segmented">
            <button type="button" className={period === 30 ? 'active' : ''} onClick={() => setPeriod(30)}>30 days</button>
            <button type="button" className={period === 90 ? 'active' : ''} onClick={() => setPeriod(90)}>90 days</button>
          </div>
          <Link to="/seller/finance" className="btn btn-secondary">Sales & expenses</Link>
        </div>
      </div>

      <InfoNotice>
        <strong>Estimates, not confirmed sales:</strong> figures use records you entered. Estimated Profit = Recorded Revenue − Product Costs − Other Expenses. Views and enquiries are not sales.
      </InfoNotice>
      <ErrorNotice message={error} />

      {loading && !data ? (
        <PageLoader label="Analysing your data…" />
      ) : data ? (
        <>
          <div className="finance-summary-grid insight-summary">
            <div className="stat-card">
              <span className="stat-label">Recorded revenue</span>
              <strong>{formatMoney(data.summary.revenueCents, data.currency)}</strong>
              <ChangeBadge value={data.changes.revenuePct} />
              <small>Previous: {formatMoney(data.previous.revenueCents, data.currency)}</small>
            </div>
            <div className="stat-card">
              <span className="stat-label">Product costs</span>
              <strong>{formatMoney(data.summary.productCostsCents, data.currency)}</strong>
              <small>{data.summary.unitsSold} unit{data.summary.unitsSold === 1 ? '' : 's'} recorded</small>
            </div>
            <div className="stat-card">
              <span className="stat-label">Other expenses</span>
              <strong>{formatMoney(data.summary.expensesCents, data.currency)}</strong>
              <ChangeBadge value={data.changes.expensesPct} />
              <small>Previous: {formatMoney(data.previous.expensesCents, data.currency)}</small>
            </div>
            <div className="stat-card stat-highlight">
              <span className="stat-label">Estimated profit</span>
              <strong>{formatMoney(data.summary.profitCents, data.currency)}</strong>
              <ChangeBadge value={data.changes.profitPct} />
              <small>Previous: {formatMoney(data.previous.profitCents, data.currency)}</small>
            </div>
          </div>

          <section className="insight-section">
            <div className="section-head compact">
              <div>
                <span className="eyebrow">AI recommendations</span>
                <h2 className="section-title">What deserves your attention</h2>
              </div>
              <span className="generated-note">Generated {formatDateTime(data.generatedAt)}</span>
            </div>
            <div className="recommendation-grid">
              {data.recommendations.map((rec, index) => (
                <article key={index} className={`recommendation-card rec-${rec.tone}`}>
                  <span className="rec-icon">
                    {rec.tone === 'positive' ? <TrendingUp size={19} /> : rec.tone === 'attention' ? <AlertTriangle size={19} /> : <Info size={19} />}
                  </span>
                  <div>
                    <h3>{rec.title}</h3>
                    <p>{rec.body}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <div className="insight-two-col">
            <section className="card panel">
              <div className="panel-head">
                <div>
                  <h2><TrendingUp size={19} /> Strongest performers</h2>
                  <p>Based on tracked views and buyer enquiries this period.</p>
                </div>
              </div>
              {data.topProducts.length ? (
                <div className="perf-list">
                  {data.topProducts.map((product, index) => (
                    <div key={product.id} className="perf-row">
                      <span className="perf-rank">{index + 1}</span>
                      <div className="perf-copy">
                        <Link to={`/product/${product.id}`}>{product.name}</Link>
                        <span>{product.status} · {formatMoney(product.priceCents, data.currency)}</span>
                      </div>
                      <div className="perf-stats">
                        <span><Eye size={14} /> {product.viewsCurrent}</span>
                        <span><MessageSquare size={14} /> {product.enquiriesCurrent}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted-copy">No product activity to rank yet.</p>
              )}
            </section>

            <section className="card panel">
              <div className="panel-head">
                <div>
                  <h2><AlertTriangle size={19} /> Needs attention</h2>
                  <p>Listings with views but few or no enquiries.</p>
                </div>
              </div>
              {data.attentionProducts.length ? (
                <div className="perf-list">
                  {data.attentionProducts.map((product) => (
                    <div key={product.id} className="perf-row perf-row-attention">
                      <span className="perf-rank warning"><AlertTriangle size={15} /></span>
                      <div className="perf-copy">
                        <Link to={`/seller/products/${product.id}/edit`}>{product.name}</Link>
                        <span>Consider reviewing its description, photos or price.</span>
                      </div>
                      <div className="perf-stats">
                        <span><Eye size={14} /> {product.viewsCurrent || product.viewsTotal}</span>
                        <span><MessageSquare size={14} /> {product.enquiriesCurrent}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted-copy">No listings need attention right now.</p>
              )}
            </section>
          </div>

          <section className="card panel">
            <div className="panel-head">
              <div>
                <h2><BarChart3 size={19} /> Marketplace category trends</h2>
                <p>Anonymous, aggregated listing views and enquiries across AutoStore.</p>
              </div>
            </div>
            {data.categoryTrends.length ? (
              <div className="trend-list">
                {data.categoryTrends.map((trend) => {
                  const max = Math.max(...data.categoryTrends.map((item) => item.viewsCurrent), 1);
                  return (
                    <div key={trend.category} className="trend-row">
                      <div className="trend-label">
                        <strong>{trend.category}</strong>
                        <span>{trend.viewsCurrent} views · {trend.enquiriesCurrent} enquiries</span>
                      </div>
                      <div className="trend-bar-wrap">
                        <div className="trend-bar" style={{ width: `${Math.max(4, Math.round((trend.viewsCurrent / max) * 100))}%` }} />
                      </div>
                      <div className="trend-change">
                        <ChangeBadge value={trend.viewsChangePct} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="muted-copy">Category trend data will appear as marketplace activity grows.</p>
            )}
          </section>

          <div className="insight-footer">
            <p className="disclaimer-text">{data.disclaimer}</p>
            <div className="inline-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => void downgrade()}>Switch to Free plan</button>
              <Link to="/seller/finance" className="btn btn-primary btn-sm">Manage records <ArrowRight size={15} /></Link>
            </div>
          </div>
        </>
      ) : (
        <ErrorNotice message={error || 'No insights available.'} />
      )}
    </div>
  );
}
