import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Megaphone,
  Pencil,
  Plus,
  Rocket,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context';
import { api, fileToDataUrl, formatDate, formatDateTime, formatMoney, timeAgo } from '../../lib/api';
import type { Ad } from '../../lib/types';
import { EmptyState, ErrorNotice, InfoNotice, PageLoader, StatusPill } from '../../components/UI';

interface AdminReport {
  id: string;
  reporterId: string | null;
  reporterName: string | null;
  reporterEmail: string | null;
  targetType: string;
  targetId: string;
  targetLabel: string | null;
  reason: string;
  details: string;
  status: string;
  adminNote: string;
  createdAt: string;
  resolvedAt: string | null;
}

export function AdminReports() {
  const { toast } = useApp();
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('all');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = (nextStatus = status) => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (nextStatus !== 'all') params.set('status', nextStatus);
    api<{ reports: AdminReport[] }>(`/api/admin/reports?${params.toString()}`)
      .then((result) => {
        setReports(result.reports);
        const nextNotes: Record<string, string> = {};
        for (const report of result.reports) nextNotes[report.id] = report.adminNote || '';
        setNotes(nextNotes);
      })
      .catch((err) => setError(err.message || 'Could not load reports.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [status]);

  const updateReport = async (report: AdminReport, nextStatus: string) => {
    setBusyId(report.id);
    try {
      await api(`/api/admin/reports/${report.id}`, {
        method: 'PATCH',
        json: { status: nextStatus, adminNote: notes[report.id] ?? report.adminNote ?? '' },
      });
      toast('success', nextStatus === 'resolved' ? 'Report resolved.' : nextStatus === 'dismissed' ? 'Report dismissed.' : 'Report reopened.');
      load();
    } catch (err: any) {
      toast('error', err.message || 'Could not update the report.');
    } finally {
      setBusyId(null);
    }
  };

  const targetLink = (report: AdminReport) => {
    if (report.targetType === 'product') return `/product/${report.targetId}`;
    if (report.targetType === 'store') return `/store/${report.targetId}`;
    return null;
  };

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">Reports & moderation</span>
          <h1>Keep the marketplace trustworthy</h1>
          <p>Review reports about products, stores and accounts. Record a decision in the admin note.</p>
        </div>
        <Link to="/admin/products" className="btn btn-secondary">Open listing moderation <ArrowRight size={16} /></Link>
      </div>

      <div className="segmented">
        {['all', 'open', 'resolved', 'dismissed'].map((value) => (
          <button key={value} type="button" className={status === value ? 'active' : ''} onClick={() => setStatus(value)}>
            {value === 'all' ? 'All reports' : value[0].toUpperCase() + value.slice(1)}
          </button>
        ))}
      </div>

      <ErrorNotice message={error} />
      {loading && !reports.length ? (
        <PageLoader label="Loading reports…" />
      ) : reports.length ? (
        <div className="report-list">
          {reports.map((report) => {
            const link = targetLink(report);
            return (
              <article key={report.id} className="card report-card">
                <div className="report-card-head">
                  <div className="report-title">
                    <span className={`report-icon tone-${report.status}`}><AlertTriangle size={18} /></span>
                    <div>
                      <h2>{report.reason}</h2>
                      <span>
                        {report.targetType}: {link ? <Link to={link} className="table-link">{report.targetLabel || report.targetId}</Link> : <strong>{report.targetLabel || report.targetId}</strong>}
                        {' '}· reported {timeAgo(report.createdAt)}
                      </span>
                    </div>
                  </div>
                  <StatusPill status={report.status} />
                </div>
                <p className="report-details">{report.details || 'No extra details were supplied.'}</p>
                <div className="report-reporter">
                  <Users size={15} /> Reported by <strong>{report.reporterName || 'Deleted user'}</strong>
                  {report.reporterEmail ? <a href={`mailto:${report.reporterEmail}`}>{report.reporterEmail}</a> : null}
                </div>
                <div className="report-note-row">
                  <label htmlFor={`note-${report.id}`}>Admin note</label>
                  <textarea
                    id={`note-${report.id}`}
                    className="textarea"
                    rows={2}
                    value={notes[report.id] ?? ''}
                    onChange={(event) => setNotes((current) => ({ ...current, [report.id]: event.target.value }))}
                    placeholder="Record what you checked and why you made this decision."
                    maxLength={1000}
                  />
                </div>
                <div className="report-actions">
                  <button type="button" className="btn btn-primary btn-sm" disabled={busyId === report.id || report.status === 'resolved'} onClick={() => void updateReport(report, 'resolved')}>
                    <CheckCircle2 size={15} /> Resolve
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={busyId === report.id || report.status === 'dismissed'} onClick={() => void updateReport(report, 'dismissed')}>
                    <XCircle size={15} /> Dismiss
                  </button>
                  {report.status !== 'open' ? (
                    <button type="button" className="btn btn-ghost btn-sm" disabled={busyId === report.id} onClick={() => void updateReport(report, 'open')}>Reopen</button>
                  ) : null}
                  {report.targetType === 'product' ? (
                    <Link to="/admin/products" className="btn btn-ghost btn-sm">Moderate listing <ArrowRight size={14} /></Link>
                  ) : null}
                  {report.resolvedAt ? <span className="report-resolved">Decided {formatDateTime(report.resolvedAt)}</span> : null}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={<ShieldCheck size={26} />} title="No reports in this view">
          Reports from buyers and visitors will appear here for review.
        </EmptyState>
      )}
    </div>
  );
}

const PLACEMENT_LABELS: Record<string, string> = {
  home_banner: 'Homepage banner',
  category: 'Category pages',
  search: 'Search results',
};

function toLocalInput(iso: string | Date): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return '';
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AdminAds() {
  const { toast } = useApp();
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [advertiserName, setAdvertiserName] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [placement, setPlacement] = useState('home_banner');
  const [targetUrl, setTargetUrl] = useState('/explore');
  const [startsAt, setStartsAt] = useState(() => toLocalInput(new Date()));
  const [endsAt, setEndsAt] = useState(() => toLocalInput(new Date(Date.now() + 21 * 86_400_000)));
  const [status, setStatus] = useState('pending');
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = () => {
    setLoading(true);
    api<{ ads: Ad[] }>('/api/admin/ads')
      .then((result) => setAds(result.ads))
      .catch((err) => setError(err.message || 'Could not load ads.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setAdvertiserName('');
    setTitle('');
    setBody('');
    setImageUrl('');
    setPlacement('home_banner');
    setTargetUrl('/explore');
    setStartsAt(toLocalInput(new Date()));
    setEndsAt(toLocalInput(new Date(Date.now() + 21 * 86_400_000)));
    setStatus('pending');
    setError('');
  };

  const startEdit = (ad: Ad) => {
    setEditingId(ad.id);
    setAdvertiserName(ad.advertiserName);
    setTitle(ad.title);
    setBody(ad.body);
    setImageUrl(ad.imageUrl || '');
    setPlacement(ad.placement);
    setTargetUrl(ad.targetUrl);
    setStartsAt(toLocalInput(ad.startsAt));
    setEndsAt(toLocalInput(ad.endsAt));
    setStatus(ad.status || 'pending');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const uploadImage = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      setError('Upload a PNG, JPG, WebP or GIF image.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError('The creative image must be 3 MB or smaller.');
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const result = await api<{ url: string }>('/api/media', { method: 'POST', json: { dataUrl } });
      setImageUrl(result.url);
      toast('success', 'Ad image uploaded.');
    } catch (err: any) {
      setError(err.message || 'Could not upload the image.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    const startDate = new Date(startsAt);
    const endDate = new Date(endsAt);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      setError('Choose valid start and end dates.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        advertiserName,
        title,
        body,
        imageUrl,
        placement,
        targetUrl,
        startsAt: startDate.toISOString(),
        endsAt: endDate.toISOString(),
        status,
      };
      if (editingId) {
        await api(`/api/admin/ads/${editingId}`, { method: 'PUT', json: payload });
        toast('success', 'Ad updated.');
      } else {
        await api('/api/admin/ads', { method: 'POST', json: payload });
        toast('success', 'Ad created.');
      }
      resetForm();
      load();
    } catch (err: any) {
      setError(err.message || 'Could not save the ad.');
    } finally {
      setSaving(false);
    }
  };

  const quickStatus = async (ad: Ad, nextStatus: string) => {
    try {
      await api(`/api/admin/ads/${ad.id}`, {
        method: 'PUT',
        json: {
          advertiserName: ad.advertiserName,
          title: ad.title,
          body: ad.body,
          imageUrl: ad.imageUrl || '',
          placement: ad.placement,
          targetUrl: ad.targetUrl,
          startsAt: ad.startsAt,
          endsAt: ad.endsAt,
          status: nextStatus,
        },
      });
      toast('success', nextStatus === 'approved' ? 'Ad approved and live.' : `Ad marked ${nextStatus}.`);
      load();
    } catch (err: any) {
      toast('error', err.message || 'Could not update the ad.');
    }
  };

  const remove = async (ad: Ad) => {
    if (!window.confirm(`Delete the ad “${ad.title}”?`)) return;
    try {
      await api(`/api/admin/ads/${ad.id}`, { method: 'DELETE' });
      toast('success', 'Ad deleted.');
      if (editingId === ad.id) resetForm();
      load();
    } catch (err: any) {
      toast('error', err.message || 'Could not delete the ad.');
    }
  };

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">Advertisements</span>
          <h1>Campaigns & placements</h1>
          <p>Create and approve ad campaigns. Advertisers see campaign stats, never private buyer information.</p>
        </div>
        {editingId ? <button type="button" className="btn btn-secondary" onClick={resetForm}>New ad</button> : null}
      </div>

      <div className="admin-commerce-layout">
        <div className="admin-commerce-list">
          {loading && !ads.length ? <PageLoader label="Loading ads…" /> : null}
          {ads.length ? (
            ads.map((ad) => {
              const ctr = ad.impressions > 0 ? ((ad.clicks / ad.impressions) * 100).toFixed(1) : '0.0';
              return (
                <article key={ad.id} className="card admin-ad-card">
                  <div className="admin-ad-main">
                    {ad.imageUrl ? <img src={ad.imageUrl} alt="" className="admin-ad-image" /> : null}
                    <div className="admin-ad-copy">
                      <span className="eyebrow eyebrow-small">{PLACEMENT_LABELS[ad.placement] || ad.placement} · {ad.advertiserName}</span>
                      <h2>{ad.title}</h2>
                      <p>{ad.body}</p>
                      <span className="admin-ad-schedule">{formatDate(ad.startsAt)} → {formatDate(ad.endsAt)} · <Link to={ad.targetUrl} className="table-link">{ad.targetUrl}</Link></span>
                    </div>
                    <StatusPill status={ad.status || 'pending'} />
                  </div>
                  <div className="admin-ad-foot">
                    <div className="ad-stats">
                      <span><strong>{ad.impressions.toLocaleString()}</strong> impressions</span>
                      <span><strong>{ad.clicks.toLocaleString()}</strong> clicks</span>
                      <span><strong>{ctr}%</strong> CTR</span>
                    </div>
                    <div className="row-actions">
                      {ad.status !== 'approved' ? <button type="button" className="btn btn-primary btn-xs" onClick={() => void quickStatus(ad, 'approved')}><Check size={14} /> Approve</button> : null}
                      {ad.status !== 'rejected' ? <button type="button" className="btn btn-secondary btn-xs" onClick={() => void quickStatus(ad, 'rejected')}><XCircle size={14} /> Reject</button> : null}
                      <button type="button" className="btn btn-secondary btn-xs" onClick={() => startEdit(ad)}><Pencil size={14} /> Edit</button>
                      <button type="button" className="icon-btn danger" onClick={() => void remove(ad)} title="Delete ad"><Trash2 size={16} /></button>
                    </div>
                  </div>
                </article>
              );
            })
          ) : !loading ? (
            <EmptyState icon={<Megaphone size={26} />} title="No ads yet">Create a campaign with the form to start a placement.</EmptyState>
          ) : null}
        </div>

        <form className="card panel stack-form admin-form-card" onSubmit={submit}>
          <div className="panel-head">
            <div>
              <h2><Megaphone size={19} /> {editingId ? 'Edit campaign' : 'New campaign'}</h2>
              <p>Sponsored placements are clearly labelled on the marketplace.</p>
            </div>
            {editingId ? <button type="button" className="icon-btn" onClick={resetForm} title="Cancel editing"><XCircle size={18} /></button> : null}
          </div>
          <div className="field">
            <label htmlFor="ad-advertiser">Advertiser name</label>
            <input id="ad-advertiser" className="input" value={advertiserName} onChange={(event) => setAdvertiserName(event.target.value)} placeholder="e.g. Nova Tech" required maxLength={100} />
          </div>
          <div className="field">
            <label htmlFor="ad-title">Headline</label>
            <input id="ad-title" className="input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Short campaign headline" required maxLength={120} />
          </div>
          <div className="field">
            <label htmlFor="ad-body">Description</label>
            <textarea id="ad-body" className="textarea" rows={3} value={body} onChange={(event) => setBody(event.target.value)} placeholder="One or two clear sentences." maxLength={500} />
          </div>
          <div className="field">
            <label>Creative image</label>
            <div className="ad-image-upload">
              {imageUrl ? <img src={imageUrl} alt="" /> : <span className="upload-icon"><ImagePlus size={22} /></span>}
              <div className="inline-actions">
                <button type="button" className="btn btn-secondary btn-sm" disabled={uploading} onClick={() => fileRef.current?.click()}>{uploading ? 'Uploading…' : imageUrl ? 'Change image' : 'Upload image'}</button>
                {imageUrl ? <button type="button" className="btn btn-ghost btn-sm" onClick={() => setImageUrl('')}><Trash2 size={14} /> Remove</button> : null}
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(event) => void uploadImage(event.target.files?.[0])} />
              </div>
            </div>
          </div>
          <div className="form-grid two">
            <div className="field">
              <label htmlFor="ad-placement">Placement</label>
              <select id="ad-placement" className="select" value={placement} onChange={(event) => setPlacement(event.target.value)}>
                <option value="home_banner">Homepage banner</option>
                <option value="category">Category pages</option>
                <option value="search">Search results</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="ad-status">Status</label>
              <select id="ad-status" className="select" value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="pending">Pending review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="ad-target">Target URL</label>
            <input id="ad-target" className="input" value={targetUrl} onChange={(event) => setTargetUrl(event.target.value)} placeholder="/store/st-nova or https://…" required maxLength={500} />
            <span className="field-hint">Internal links start with /. External links must use https://.</span>
          </div>
          <div className="form-grid two">
            <div className="field">
              <label htmlFor="ad-start">Starts</label>
              <input id="ad-start" className="input" type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="ad-end">Ends</label>
              <input id="ad-end" className="input" type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} required />
            </div>
          </div>
          <ErrorNotice message={error} />
          <div className="form-actions">
            {editingId ? <button type="button" className="btn btn-ghost" onClick={resetForm}>Cancel</button> : null}
            <button type="submit" className="btn btn-primary" disabled={saving || uploading}>{saving ? 'Saving…' : editingId ? 'Save campaign' : <><Plus size={16} /> Create campaign</>}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface AdminPromotion {
  id: string;
  productId: string;
  productName: string;
  productStatus: string;
  sellerName: string;
  sellerEmail: string;
  package: string;
  label: string;
  amountCents: number;
  startsAt: string;
  endsAt: string;
  status: string;
  createdAt: string;
}

export function AdminPromotions() {
  const { settings, toast } = useApp();
  const [promotions, setPromotions] = useState<AdminPromotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    api<{ promotions: AdminPromotion[] }>('/api/admin/promotions')
      .then((result) => setPromotions(result.promotions))
      .catch((err) => setError(err.message || 'Could not load promotions.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (promotion: AdminPromotion, nextStatus: string) => {
    const verb = nextStatus === 'cancelled' ? 'Cancel' : nextStatus === 'active' ? 'reactivate' : 'expire';
    if (!window.confirm(`${verb[0].toUpperCase() + verb.slice(1)} the ${promotion.label} for “${promotion.productName}”?`)) return;
    try {
      await api(`/api/admin/promotions/${promotion.id}`, { method: 'PATCH', json: { status: nextStatus } });
      toast('success', `Promotion marked ${nextStatus}.`);
      load();
    } catch (err: any) {
      toast('error', err.message || 'Could not update the promotion.');
    }
  };

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">Promotions</span>
          <h1>Seller placements</h1>
          <p>Monitor paid placements and moderate them when needed. Paid promotion never bypasses moderation.</p>
        </div>
      </div>
      <InfoNotice>Preview payments are recorded for testing. No real money was collected, and exact package prices are not final.</InfoNotice>
      <ErrorNotice message={error} />
      {loading && !promotions.length ? (
        <PageLoader label="Loading promotions…" />
      ) : promotions.length ? (
        <div className="table-wrap card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Seller</th>
                <th>Package</th>
                <th>Recorded amount</th>
                <th>Starts</th>
                <th>Ends</th>
                <th>Status</th>
                <th className="align-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {promotions.map((promotion) => (
                <tr key={promotion.id}>
                  <td>
                    <Link to={`/product/${promotion.productId}`} className="table-link">{promotion.productName}</Link>
                    <small className="table-note">Listing: {promotion.productStatus}</small>
                  </td>
                  <td>
                    <strong>{promotion.sellerName}</strong>
                    <small className="table-note">{promotion.sellerEmail}</small>
                  </td>
                  <td>{promotion.label}</td>
                  <td>{formatMoney(promotion.amountCents, settings.currency)}</td>
                  <td>{formatDate(promotion.startsAt)}</td>
                  <td>{formatDateTime(promotion.endsAt)}</td>
                  <td><StatusPill status={promotion.status} /></td>
                  <td>
                    <div className="row-actions">
                      {promotion.status === 'active' ? (
                        <>
                          <button type="button" className="btn btn-secondary btn-xs" onClick={() => void updateStatus(promotion, 'cancelled')}><XCircle size={14} /> Cancel</button>
                          <button type="button" className="btn btn-ghost btn-xs" onClick={() => void updateStatus(promotion, 'expired')}>Expire</button>
                        </>
                      ) : (
                        <button type="button" className="btn btn-primary btn-xs" onClick={() => void updateStatus(promotion, 'active')}><Rocket size={14} /> Reactivate</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={<Rocket size={26} />} title="No promotions yet">Promotions purchased by sellers will appear here.</EmptyState>
      )}
    </div>
  );
}

interface AdminSubscription {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerEmail: string;
  plan: string;
  status: string;
  amountCents: number;
  startedAt: string;
  endsAt: string | null;
  createdAt: string;
}

export function AdminSubscriptions() {
  const { settings, toast } = useApp();
  const [subscriptions, setSubscriptions] = useState<AdminSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    api<{ subscriptions: AdminSubscription[] }>('/api/admin/subscriptions')
      .then((result) => setSubscriptions(result.subscriptions))
      .catch((err) => setError(err.message || 'Could not load subscriptions.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (subscription: AdminSubscription, nextStatus: string) => {
    if (nextStatus === 'cancelled' && !window.confirm(`Cancel ${subscription.sellerName}'s Premium subscription?`)) return;
    try {
      await api(`/api/admin/subscriptions/${subscription.id}`, { method: 'PATCH', json: { status: nextStatus } });
      toast('success', nextStatus === 'active' ? 'Subscription activated.' : 'Subscription cancelled.');
      load();
    } catch (err: any) {
      toast('error', err.message || 'Could not update the subscription.');
    }
  };

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">Subscriptions</span>
          <h1>Premium seller plans</h1>
          <p>Review seller subscriptions and manage access. Preview upgrades have no charge.</p>
        </div>
      </div>
      <InfoNotice>Premium pricing is not final. Subscriptions in this preview record a zero amount and grant Premium access for testing.</InfoNotice>
      <ErrorNotice message={error} />
      {loading && !subscriptions.length ? (
        <PageLoader label="Loading subscriptions…" />
      ) : subscriptions.length ? (
        <div className="table-wrap card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Seller</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Recorded amount</th>
                <th>Started</th>
                <th>Ends</th>
                <th className="align-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.map((subscription) => (
                <tr key={subscription.id}>
                  <td>
                    <strong>{subscription.sellerName}</strong>
                    <small className="table-note">{subscription.sellerEmail}</small>
                  </td>
                  <td><span className={`badge ${subscription.plan === 'premium' ? 'badge-gold' : 'badge-neutral'}`}>{subscription.plan}</span></td>
                  <td><StatusPill status={subscription.status} /></td>
                  <td>{formatMoney(subscription.amountCents, settings.currency)}</td>
                  <td>{formatDate(subscription.startedAt)}</td>
                  <td>{subscription.endsAt ? formatDate(subscription.endsAt) : '—'}</td>
                  <td>
                    <div className="row-actions">
                      {subscription.status === 'active' ? (
                        <button type="button" className="btn btn-secondary btn-xs" onClick={() => void updateStatus(subscription, 'cancelled')}><XCircle size={14} /> Cancel</button>
                      ) : (
                        <button type="button" className="btn btn-primary btn-xs" onClick={() => void updateStatus(subscription, 'active')}><Check size={14} /> Activate</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={<Wallet size={26} />} title="No subscriptions yet">Premium seller subscriptions will appear here.</EmptyState>
      )}
    </div>
  );
}
