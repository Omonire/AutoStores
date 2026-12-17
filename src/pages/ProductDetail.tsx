import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  Flag,
  Mail,
  MapPin,
  MessageSquare,
  Share2,
  ShieldCheck,
  Store,
  Tag,
} from 'lucide-react';
import { useApp } from '../context';
import { api, availabilityLabel, conditionLabel, formatDateTime, formatMoney, timeAgo } from '../lib/api';
import type { Product } from '../lib/types';
import ProductCard from '../components/ProductCard';
import { ErrorNotice, Modal, PageLoader, StatusPill } from '../components/UI';

interface ProductResponse {
  product: Product;
  related: Product[];
}

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, settings, toast } = useApp();
  const [data, setData] = useState<ProductResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedImage, setSelectedImage] = useState('');
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryName, setEnquiryName] = useState('');
  const [enquiryEmail, setEnquiryEmail] = useState('');
  const [enquiryMessage, setEnquiryMessage] = useState('');
  const [enquiryError, setEnquiryError] = useState('');
  const [enquirySending, setEnquirySending] = useState(false);
  const [enquirySent, setEnquirySent] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading information');
  const [reportDetails, setReportDetails] = useState('');
  const [reportError, setReportError] = useState('');
  const [reportSending, setReportSending] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api<ProductResponse>(`/api/products/${id}`)
      .then((result) => {
        if (!active) return;
        setData(result);
        setSelectedImage(result.product.images?.[0] || result.product.image);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load this product.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (user) {
      setEnquiryName(user.name);
      setEnquiryEmail(user.email);
    }
  }, [user]);

  if (loading) return <PageLoader label="Loading product…" />;
  if (error || !data) {
    return (
      <div className="container page-pad">
        <ErrorNotice message={error || 'Product not found.'} />
        <Link to="/explore" className="btn btn-secondary"><ArrowLeft size={16} /> Back to Explore</Link>
      </div>
    );
  }

  const { product, related } = data;
  const images = product.images?.length ? product.images : [product.image];
  const ownListing = user?.id === product.sellerId;
  const isAdmin = user?.role === 'admin';
  const canEnquire = product.status === 'active';
  const mailHref = `mailto:?subject=${encodeURIComponent(product.name)}&body=${encodeURIComponent(`Look at this listing on AutoStore: ${product.name}`)}`;

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: product.name, url: window.location.href });
      else {
        await navigator.clipboard.writeText(window.location.href);
        toast('success', 'Listing link copied.');
      }
    } catch {
      // The user closed the share sheet or clipboard access was denied.
    }
  };

  const sendEnquiry = async (event: FormEvent) => {
    event.preventDefault();
    setEnquiryError('');
    setEnquirySending(true);
    try {
      const result = await api<{ message: string }>(`/api/products/${product.id}/enquiry`, {
        method: 'POST',
        json: { name: enquiryName, email: enquiryEmail, message: enquiryMessage },
      });
      setEnquirySent(true);
      setEnquiryMessage('');
      toast('success', result.message);
    } catch (err: any) {
      setEnquiryError(err.message || 'Could not send the enquiry.');
    } finally {
      setEnquirySending(false);
    }
  };

  const openEnquiry = () => {
    setEnquirySent(false);
    setEnquiryError('');
    setEnquiryOpen(true);
  };

  const submitReport = async (event: FormEvent) => {
    event.preventDefault();
    setReportError('');
    setReportSending(true);
    try {
      const result = await api<{ message: string }>('/api/reports', {
        method: 'POST',
        json: { targetType: 'product', targetId: product.id, reason: reportReason, details: reportDetails },
      });
      setReportOpen(false);
      setReportDetails('');
      toast('success', result.message);
    } catch (err: any) {
      setReportError(err.message || 'Could not send the report.');
    } finally {
      setReportSending(false);
    }
  };

  return (
    <div className="container page-pad product-page">
      <div className="breadcrumb-row">
        <Link to="/explore" className="back-link"><ArrowLeft size={16} /> Explore</Link>
        <span>/</span>
        <Link to={`/explore?category=${product.categorySlug}`}>{product.categoryName}</Link>
        {product.subcategoryName ? (
          <>
            <span>/</span>
            <Link to={`/explore?category=${product.categorySlug}&subcategory=${product.subcategorySlug}`}>
              {product.subcategoryName}
            </Link>
          </>
        ) : null}
      </div>

      {product.status !== 'active' ? (
        <div className="notice notice-info product-status-notice">
          This listing is <StatusPill status={product.status} /> and is not visible to buyers. Only you and administrators can see this preview.
        </div>
      ) : null}

      <div className="product-layout">
        <div className="product-gallery">
          <div className="gallery-main">
            <img src={selectedImage || product.image} alt={product.name} />
            <div className="gallery-badges">
              {product.isSponsored ? <span className="badge badge-gold">Sponsored</span> : null}
              {product.isFeatured ? <span className="badge badge-light">Featured</span> : null}
            </div>
          </div>
          {images.length > 1 ? (
            <div className="gallery-thumbs">
              {images.map((image) => (
                <button
                  key={image}
                  type="button"
                  className={`gallery-thumb${selectedImage === image ? ' active' : ''}`}
                  onClick={() => setSelectedImage(image)}
                  aria-label="View product image"
                >
                  <img src={image} alt="" />
                </button>
              ))}
            </div>
          ) : null}
          <div className="product-safety-note">
            <ShieldCheck size={19} />
            <p>
              AutoStore does not process payments or deliveries. Agree on payment and collection or delivery directly
              with the seller, and inspect items before paying where possible.
            </p>
          </div>
        </div>

        <div className="product-info">
          <div className="product-info-top">
            <span className="badge badge-outline">{conditionLabel(product.condition)}</span>
            <span className={`badge ${product.availability === 'in_stock' && product.status === 'active' ? 'badge-success' : 'badge-neutral'}`}>
              {availabilityLabel(product)}
            </span>
            {product.isSponsored ? <span className="badge badge-gold">Sponsored placement</span> : null}
          </div>
          <h1>{product.name}</h1>
          <div className="product-info-meta">
            <span><MapPin size={15} /> {product.location || 'Location not stated'}</span>
            <span><Clock size={15} /> Listed {timeAgo(product.createdAt)}</span>
            <span><Eye size={15} /> {product.views} view{product.views === 1 ? '' : 's'}</span>
          </div>
          <div className="product-price-large">{formatMoney(product.priceCents, settings.currency)}</div>

          <div className="divider" />

          <section>
            <h2 className="product-section-title">Description</h2>
            <p className="product-description">{product.description}</p>
          </section>

          <section className="detail-grid">
            <div><span>Condition</span><strong>{conditionLabel(product.condition)}</strong></div>
            <div><span>Availability</span><strong>{availabilityLabel(product)}</strong></div>
            <div><span>Category</span><strong>{product.categoryName}{product.subcategoryName ? ` · ${product.subcategoryName}` : ''}</strong></div>
            <div><span>Location</span><strong>{product.location || 'Not stated'}</strong></div>
            <div><span>Seller</span><strong>{product.seller.name}</strong></div>
            <div><span>Last updated</span><strong>{formatDateTime(product.updatedAt)}</strong></div>
          </section>

          <div className="product-actions">
            {canEnquire && !ownListing ? (
              <button type="button" className="btn btn-primary btn-lg" onClick={openEnquiry}>
                <MessageSquare size={18} /> Contact seller
              </button>
            ) : null}
            {ownListing ? (
              <Link to={`/seller/products/${product.id}/edit`} className="btn btn-primary btn-lg">
                <Store size={18} /> Manage this listing
              </Link>
            ) : null}
            {isAdmin ? (
              <Link to="/admin/products" className="btn btn-secondary btn-lg">Open moderation</Link>
            ) : null}
            <button type="button" className="btn btn-secondary btn-lg" onClick={() => void share()}>
              <Share2 size={17} /> Share
            </button>
            <a href={mailHref} className="btn btn-secondary btn-lg">
              <Mail size={17} /> Email
            </a>
          </div>

          <div className="seller-box">
            <div className="seller-avatar">
              {product.store.logoUrl ? <img src={product.store.logoUrl} alt="" /> : product.store.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="seller-box-copy">
              <span className="eyebrow eyebrow-small">Sold by</span>
              <h3>{product.store.name}</h3>
              <p>Seller: {product.seller.name} · {product.store.location || 'Online'}</p>
            </div>
            <Link to={`/store/${product.store.slug}`} className="btn btn-secondary btn-sm">
              Visit store
            </Link>
          </div>

          <div className="product-utility-row">
            {canEnquire ? <span><Tag size={15} /> Product ID: {product.id.slice(0, 12)}</span> : null}
            <button
              type="button"
              className="text-btn text-btn-danger"
              onClick={() => {
                setReportError('');
                if (!user) navigate(`/login?next=${encodeURIComponent(`/product/${product.id}`)}`);
                else setReportOpen(true);
              }}
            >
              <Flag size={15} /> Report this listing
            </button>
          </div>
        </div>
      </div>

      {related.length ? (
        <section className="section related-section">
          <div className="section-head">
            <div>
              <span className="eyebrow">You might also like</span>
              <h2 className="section-title">Related products</h2>
            </div>
            <Link to={`/explore?category=${product.categorySlug}`} className="link-more">More in {product.categoryName}</Link>
          </div>
          <div className="product-grid">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}

      <Modal
        open={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        title={enquirySent ? 'Enquiry sent' : `Contact ${product.store.name}`}
      >
        {enquirySent ? (
          <div className="success-panel">
            <CheckCircle2 size={40} />
            <h3>Your message is on its way</h3>
            <p>The seller will contact you directly using the details you provided. AutoStore does not handle payment or delivery.</p>
            <button type="button" className="btn btn-primary" onClick={() => setEnquiryOpen(false)}>Close</button>
          </div>
        ) : (
          <form className="stack-form" onSubmit={sendEnquiry}>
            <div className="enquiry-product">
              <img src={product.image} alt="" />
              <div>
                <strong>{product.name}</strong>
                <span>{formatMoney(product.priceCents, settings.currency)}</span>
              </div>
            </div>
            <div className="form-grid two">
              <div className="field">
                <label htmlFor="enq-name">Your name</label>
                <input id="enq-name" className="input" value={enquiryName} onChange={(event) => setEnquiryName(event.target.value)} required maxLength={80} />
              </div>
              <div className="field">
                <label htmlFor="enq-email">Email</label>
                <input id="enq-email" className="input" type="email" value={enquiryEmail} onChange={(event) => setEnquiryEmail(event.target.value)} required maxLength={254} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="enq-message">Message</label>
              <textarea
                id="enq-message"
                className="textarea"
                rows={4}
                value={enquiryMessage}
                onChange={(event) => setEnquiryMessage(event.target.value)}
                placeholder="Ask about availability, condition, inspection or collection."
                required
                minLength={10}
                maxLength={2000}
              />
              <span className="field-hint">Do not share passwords, bank codes or one-time payment codes.</span>
            </div>
            <ErrorNotice message={enquiryError} />
            <div className="form-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setEnquiryOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={enquirySending}>
                {enquirySending ? 'Sending…' : 'Send enquiry'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report this listing">
        <form className="stack-form" onSubmit={submitReport}>
          <div className="notice notice-info">
            <AlertTriangle size={17} /> Reports go to the moderation team. Paid listings are reviewed under the same rules as free listings.
          </div>
          <div className="field">
            <label htmlFor="report-reason">Reason</label>
            <select id="report-reason" className="select" value={reportReason} onChange={(event) => setReportReason(event.target.value)}>
              <option>Misleading information</option>
              <option>Misleading availability</option>
              <option>Suspicious pricing</option>
              <option>Prohibited or unsafe item</option>
              <option>Offensive content</option>
              <option>Other</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="report-details">Details (optional)</label>
            <textarea
              id="report-details"
              className="textarea"
              rows={4}
              value={reportDetails}
              onChange={(event) => setReportDetails(event.target.value)}
              maxLength={1000}
              placeholder="Tell the moderation team what you noticed."
            />
          </div>
          <ErrorNotice message={reportError} />
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setReportOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={reportSending}>{reportSending ? 'Sending…' : 'Submit report'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
