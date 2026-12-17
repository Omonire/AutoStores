import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { useApp } from '../context';
import { CategoryIcon, PageLoader } from '../components/UI';

export default function Categories() {
  const { categories, authLoading } = useApp();
  const [openId, setOpenId] = useState<string | null>(categories[0]?.id ?? null);

  if (authLoading && !categories.length) return <PageLoader label="Loading categories…" />;

  return (
    <div className="container page-pad">
      <div className="page-heading">
        <span className="eyebrow">Browse the marketplace</span>
        <h1>Categories</h1>
        <p>Open a category to see its subcategories and start exploring products.</p>
      </div>

      <div className="categories-list">
        {categories.map((category) => {
          const open = openId === category.id;
          return (
            <section key={category.id} className={`category-panel${open ? ' open' : ''}`}>
              <div className="category-panel-head">
                <button
                  type="button"
                  className="category-toggle"
                  onClick={() => setOpenId(open ? null : category.id)}
                  aria-expanded={open}
                >
                  <span className="category-panel-icon"><CategoryIcon name={category.icon} size={26} /></span>
                  <span className="category-panel-copy">
                    <strong>{category.name}</strong>
                    <span>{category.description}</span>
                  </span>
                  <span className="category-panel-meta">
                    {category.productCount} listing{category.productCount === 1 ? '' : 's'}
                  </span>
                  {open ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>
                <Link to={`/explore?category=${category.slug}`} className="btn btn-secondary btn-sm category-explore">
                  Explore all <ArrowRight size={15} />
                </Link>
              </div>
              {open ? (
                <div className="category-panel-body">
                  <div className="subcategory-grid">
                    {category.children.map((child) => (
                      <Link
                        key={child.id}
                        to={`/explore?category=${category.slug}&subcategory=${child.slug}`}
                        className="subcategory-card"
                      >
                        <div>
                          <strong>{child.name}</strong>
                          <span>{child.description}</span>
                        </div>
                        <span className="subcategory-count">
                          {child.productCount} <ArrowRight size={14} />
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
