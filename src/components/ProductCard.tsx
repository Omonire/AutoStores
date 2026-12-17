import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin, Store } from 'lucide-react';
import type { Product } from '../lib/types';
import { conditionLabel, formatMoney, timeAgo } from '../lib/api';
import { useApp } from '../context';

export default function ProductCard({ product, showStatus = false }: { product: Product; showStatus?: boolean }) {
  const { settings } = useApp();
  const sold = product.status === 'sold';
  const outOfStock = product.availability === 'out_of_stock' && product.status === 'active';
  return (
    <article className={`product-card${sold ? ' product-sold' : ''}`}>
      <Link to={`/product/${product.id}`} className="product-media" aria-label={product.name}>
        <img src={product.image} alt={product.name} loading="lazy" />
        <div className="product-badges">
          {product.isSponsored ? <span className="badge badge-gold">Sponsored</span> : null}
          {product.isFeatured && !product.isSponsored ? <span className="badge badge-light">Featured</span> : null}
          {showStatus && product.status !== 'active' ? (
            <span className="badge badge-dark">{sold ? 'Sold' : product.status === 'inactive' ? 'Paused' : 'Removed'}</span>
          ) : null}
        </div>
        {sold || outOfStock ? <span className="product-overlay-label">{sold ? 'Sold' : 'Out of stock'}</span> : null}
      </Link>
      <div className="product-body">
        <div className="product-meta-row">
          <span className="product-category">{product.subcategoryName || product.categoryName}</span>
          <span className="product-condition">{conditionLabel(product.condition)}</span>
        </div>
        <Link to={`/product/${product.id}`} className="product-title">
          {product.name}
        </Link>
        <div className="product-price">{formatMoney(product.priceCents, settings.currency)}</div>
        <div className="product-foot">
          <span className="product-store">
            <Store size={14} /> {product.store.name}
          </span>
          <span className="product-location">
            <MapPin size={14} /> {product.location || product.store.location || 'Remote'}
          </span>
        </div>
        <div className="product-subfoot">
          <span>{timeAgo(product.createdAt)}</span>
          <Link to={`/product/${product.id}`} className="product-go" aria-label={`View ${product.name}`}>
            View <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}
