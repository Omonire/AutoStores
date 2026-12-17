import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Mail, MessageSquare } from 'lucide-react';
import { useApp } from '../../context';
import { api, formatDateTime, timeAgo } from '../../lib/api';
import { EmptyState, ErrorNotice, PageLoader, StatusPill } from '../../components/UI';

interface Enquiry {
  id: string;
  productId: string;
  productName: string;
  buyerName: string;
  buyerEmail: string;
  message: string;
  status: string;
  createdAt: string;
}

export default function SellerEnquiries() {
  const { toast } = useApp();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const load = () => {
    setLoading(true);
    api<{ enquiries: Enquiry[] }>('/api/seller/enquiries')
      .then((result) => setEnquiries(result.enquiries))
      .catch((err) => setError(err.message || 'Could not load enquiries.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    try {
      await api(`/api/seller/enquiries/${id}`, { method: 'PATCH', json: { status } });
      setEnquiries((list) => list.map((item) => (item.id === id ? { ...item, status } : item)));
      toast('success', status === 'replied' ? 'Marked as replied.' : 'Marked as read.');
    } catch (err: any) {
      toast('error', err.message || 'Could not update the enquiry.');
    }
  };

  const filtered = enquiries.filter((item) => filter === 'all' || item.status === filter);

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">Buyer enquiries</span>
          <h1>Buyer messages</h1>
          <p>Reply to buyers directly by email. AutoStore does not send or process payments.</p>
        </div>
      </div>

      <div className="segmented">
        {['all', 'new', 'read', 'replied'].map((status) => (
          <button key={status} type="button" className={filter === status ? 'active' : ''} onClick={() => setFilter(status)}>
            {status === 'all' ? 'All' : status[0].toUpperCase() + status.slice(1)}
            <span>{status === 'all' ? enquiries.length : enquiries.filter((item) => item.status === status).length}</span>
          </button>
        ))}
      </div>

      <ErrorNotice message={error} />
      {loading ? (
        <PageLoader label="Loading enquiries…" />
      ) : filtered.length ? (
        <div className="enquiry-list">
          {filtered.map((enquiry) => (
            <article key={enquiry.id} className="card enquiry-card">
              <div className="enquiry-card-head">
                <div className="enquiry-buyer">
                  <span className="enquiry-avatar">{enquiry.buyerName.slice(0, 2).toUpperCase()}</span>
                  <div>
                    <strong>{enquiry.buyerName}</strong>
                    <a href={`mailto:${enquiry.buyerEmail}`}>{enquiry.buyerEmail}</a>
                  </div>
                </div>
                <div className="enquiry-meta">
                  <StatusPill status={enquiry.status} />
                  <span title={formatDateTime(enquiry.createdAt)}>{timeAgo(enquiry.createdAt)}</span>
                </div>
              </div>
              <Link to={`/product/${enquiry.productId}`} className="enquiry-product-link">
                <MessageSquare size={15} /> About: {enquiry.productName}
              </Link>
              <p className="enquiry-message">{enquiry.message}</p>
              <div className="enquiry-card-actions">
                <a href={`mailto:${enquiry.buyerEmail}?subject=${encodeURIComponent(`Re: ${enquiry.productName}`)}`} className="btn btn-primary btn-sm">
                  <Mail size={15} /> Reply by email
                </a>
                {enquiry.status === 'new' ? (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => void updateStatus(enquiry.id, 'read')}>Mark as read</button>
                ) : null}
                {enquiry.status !== 'replied' ? (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => void updateStatus(enquiry.id, 'replied')}>Mark as replied</button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState icon={<Bell size={26} />} title={filter === 'all' ? 'No enquiries yet' : `No ${filter} enquiries`}>
          Buyer messages from your product pages will appear here.
        </EmptyState>
      )}
    </div>
  );
}
