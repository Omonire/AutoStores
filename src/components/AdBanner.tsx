import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Megaphone } from 'lucide-react';
import type { Ad } from '../lib/types';
import { api } from '../lib/api';

export default function AdBanner({ ad, variant = 'banner' }: { ad: Ad; variant?: 'banner' | 'compact' }) {
  useEffect(() => {
    const key = `autostore_ad_seen_${ad.id}`;
    try {
      if (window.localStorage.getItem(key)) return;
      window.localStorage.setItem(key, '1');
    } catch {
      // Ignore storage errors.
    }
    void api(`/api/ads/${ad.id}/event`, { method: 'POST', json: { type: 'impression' } }).catch(() => undefined);
  }, [ad.id]);

  const trackClick = () => {
    void api(`/api/ads/${ad.id}/event`, { method: 'POST', json: { type: 'click' } }).catch(() => undefined);
  };

  const internal = ad.targetUrl.startsWith('/');
  const content = (
    <>
      {ad.imageUrl ? <img src={ad.imageUrl} alt="" className="ad-image" loading="lazy" /> : null}
      <div className="ad-copy">
        <span className="ad-label">
          <Megaphone size={13} /> Sponsored · {ad.advertiserName}
        </span>
        <h3>{ad.title}</h3>
        <p>{ad.body}</p>
        <span className="ad-cta">
          Visit {ad.advertiserName} <ArrowRight size={15} />
        </span>
      </div>
    </>
  );

  return internal ? (
    <Link to={ad.targetUrl} className={`ad-card ad-${variant}`} onClick={trackClick}>
      {content}
    </Link>
  ) : (
    <a href={ad.targetUrl} target="_blank" rel="noreferrer" className={`ad-card ad-${variant}`} onClick={trackClick}>
      {content}
    </a>
  );
}
