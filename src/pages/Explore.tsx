import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Filter, ListFilter, Search, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context';
import { api, formatMoney } from '../lib/api';
import type { Product } from '../lib/types';
import ProductCard from '../components/ProductCard';
import { EmptyState, ErrorNotice, PageLoader } from '../components/UI';

interface ProductResponse {
  items: Product[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export default function Explore() {
  const { categories, settings } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [data, setData] = useState<ProductResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [minInput, setMinInput] = useState(() => {
    const value = Number(searchParams.get('minPrice'));
    return Number.isFinite(value) && searchParams.get('minPrice') ? String(value / 100) : '';
  });
  const [maxInput, setMaxInput] = useState(() => {
    const value = Number(searchParams.get('maxPrice'));
    return Number.isFinite(value) && searchParams.get('maxPrice') ? String(value / 100) : '';
  });

  const queryString = searchParams.toString();

  useEffect(() => {
    setSearchInput(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api<ProductResponse>(`/api/products?${queryString}`)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load products.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [queryString]);

  const updateParam = useCallback(
    (key: string, value: string, resetPage = true) => {
      const next = new URLSearchParams(searchParams);
      if (value) next.set(key, value);
      else next.delete(key);
      if (resetPage) next.delete('page');
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const applyPrice = (event: FormEvent) => {
    event.preventDefault();
    const next = new URLSearchParams(searchParams);
    const min = Number(minInput);
    const max = Number(maxInput);
    if (minInput.trim() && Number.isFinite(min) && min >= 0) next.set('minPrice', String(Math.round(min * 100)));
    else next.delete('minPrice');
    if (maxInput.trim() && Number.isFinite(max) && max >= 0) next.set('maxPrice', String(Math.round(max * 100)));
    else next.delete('maxPrice');
    next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setMinInput('');
    setMaxInput('');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const selectedCategorySlug = searchParams.get('category') || '';
  const selectedSubcategorySlug = searchParams.get('subcategory') || '';
  const selectedCategory = categories.find((category) => category.slug === selectedCategorySlug);
  const selectedCondition = searchParams.get('condition') || '';
  const selectedSort = searchParams.get('sort') || 'featured';
  const page = Number(searchParams.get('page') || '1') || 1;
  const activeFilters = useMemo(() => {
    const list: Array<{ key: string; label: string; clear: () => void }> = [];
    if (searchParams.get('q')) list.push({ key: 'q', label: `“${searchParams.get('q')}”`, clear: () => updateParam('q', '') });
    if (selectedCategory) list.push({ key: 'category', label: selectedCategory.name, clear: () => setSearchParams(removeKeys(searchParams, ['category', 'subcategory', 'page']), { replace: true }) });
    if (selectedSubcategorySlug) {
      const child = selectedCategory?.children.find((item) => item.slug === selectedSubcategorySlug);
      list.push({ key: 'subcategory', label: child?.name || selectedSubcategorySlug, clear: () => updateParam('subcategory', '') });
    }
    if (selectedCondition) list.push({ key: 'condition', label: selectedCondition.replace('_', ' '), clear: () => updateParam('condition', '') });
    if (searchParams.get('minPrice')) list.push({ key: 'minPrice', label: `Min ${formatMoney(Number(searchParams.get('minPrice')), settings.currency)}`, clear: () => { setMinInput(''); updateParam('minPrice', ''); } });
    if (searchParams.get('maxPrice')) list.push({ key: 'maxPrice', label: `Max ${formatMoney(Number(searchParams.get('maxPrice')), settings.currency)}`, clear: () => { setMaxInput(''); updateParam('maxPrice', ''); } });
    if (searchParams.get('inStock') === '1') list.push({ key: 'inStock', label: 'In stock only', clear: () => updateParam('inStock', '') });
    return list;
  }, [searchParams, selectedCategory, selectedCategorySlug, selectedCondition, selectedSubcategorySlug, settings.currency, updateParam, setSearchParams]);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    updateParam('q', searchInput.trim());
  };

  const goToPage = (nextPage: number) => {
    updateParam('page', nextPage > 1 ? String(nextPage) : '', false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="container page-pad explore-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Explore AutoStore</span>
          <h1>Find your next find</h1>
          <p>Search the full marketplace and filter by category, price, condition and availability.</p>
        </div>
      </div>

      <div className="explore-toolbar">
        <form className="explore-search" onSubmit={submitSearch} role="search">
          <Search size={18} />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search all listings, sellers and categories"
            aria-label="Search all listings"
          />
          <button type="submit" className="btn btn-primary btn-sm">Search</button>
        </form>
        <button type="button" className="btn btn-secondary filters-toggle" onClick={() => setFiltersOpen((value) => !value)}>
          <SlidersHorizontal size={17} /> Filters {activeFilters.length ? `(${activeFilters.length})` : ''}
        </button>
        <div className="sort-control">
          <label htmlFor="sort-select">Sort by</label>
          <select id="sort-select" className="select" value={selectedSort} onChange={(event) => updateParam('sort', event.target.value)}>
            <option value="featured">Featured first</option>
            <option value="newest">Newest first</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="popular">Most viewed</option>
          </select>
        </div>
      </div>

      <div className="explore-layout">
        <aside className={`filters-panel${filtersOpen ? ' open' : ''}`}>
          <div className="filters-head">
            <h2><ListFilter size={18} /> Filters</h2>
            <button type="button" className="text-btn" onClick={resetFilters}>Reset all</button>
          </div>
          <div className="filter-group">
            <label htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              className="select"
              value={selectedCategorySlug}
              onChange={(event) => {
                const next = new URLSearchParams(searchParams);
                if (event.target.value) next.set('category', event.target.value);
                else next.delete('category');
                next.delete('subcategory');
                next.delete('page');
                setSearchParams(next, { replace: true });
              }}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.slug}>{category.name}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="filter-subcategory">Subcategory</label>
            <select
              id="filter-subcategory"
              className="select"
              value={selectedSubcategorySlug}
              disabled={!selectedCategory}
              onChange={(event) => updateParam('subcategory', event.target.value)}
            >
              <option value="">{selectedCategory ? 'All subcategories' : 'Choose a category first'}</option>
              {selectedCategory?.children.map((child) => (
                <option key={child.id} value={child.slug}>{child.name}</option>
              ))}
            </select>
          </div>
          <form className="filter-group" onSubmit={applyPrice}>
            <label>Price range ({settings.currency})</label>
            <div className="price-row">
              <input
                className="input"
                type="number"
                min="0"
                step="1"
                placeholder="Min"
                value={minInput}
                onChange={(event) => setMinInput(event.target.value)}
                aria-label="Minimum price"
              />
              <span>to</span>
              <input
                className="input"
                type="number"
                min="0"
                step="1"
                placeholder="Max"
                value={maxInput}
                onChange={(event) => setMaxInput(event.target.value)}
                aria-label="Maximum price"
              />
            </div>
            <button type="submit" className="btn btn-secondary btn-sm btn-block">Apply price</button>
          </form>
          <div className="filter-group">
            <label htmlFor="filter-condition">Condition</label>
            <select id="filter-condition" className="select" value={selectedCondition} onChange={(event) => updateParam('condition', event.target.value)}>
              <option value="">Any condition</option>
              <option value="new">New</option>
              <option value="like_new">Like new</option>
              <option value="used">Used</option>
              <option value="refurbished">Refurbished</option>
            </select>
          </div>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={searchParams.get('inStock') === '1'}
              onChange={(event) => updateParam('inStock', event.target.checked ? '1' : '')}
            />
            <span>In stock only</span>
          </label>
        </aside>

        <section className="results-panel">
          <div className="results-head">
            <span>
              {data ? (
                <>
                  <strong>{data.total}</strong> product{data.total === 1 ? '' : 's'}
                  {searchParams.get('q') ? <> for “{searchParams.get('q')}”</> : null}
                </>
              ) : (
                'Searching…'
              )}
            </span>
            {activeFilters.length ? (
              <div className="active-chips">
                {activeFilters.map((filter) => (
                  <button key={filter.key} type="button" className="chip" onClick={filter.clear}>
                    {filter.label} <X size={13} />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {error ? <ErrorNotice message={error} /> : null}
          {loading ? (
            <PageLoader label="Finding products…" />
          ) : data && data.items.length ? (
            <>
              <div className="product-grid product-grid-three">
                {data.items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              {data.pages > 1 ? (
                <div className="pagination">
                  <button type="button" className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => goToPage(page - 1)}>
                    Previous
                  </button>
                  <div className="pagination-pages">
                    {Array.from({ length: data.pages }, (_, index) => index + 1).map((number) => (
                      <button
                        key={number}
                        type="button"
                        className={`page-num${number === page ? ' active' : ''}`}
                        onClick={() => goToPage(number)}
                      >
                        {number}
                      </button>
                    ))}
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={page >= data.pages} onClick={() => goToPage(page + 1)}>
                    Next
                  </button>
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState
              icon={<Filter size={26} />}
              title="No products match these filters"
              action={<button type="button" className="btn btn-primary" onClick={resetFilters}>Clear filters</button>}
            >
              Try a different search term, widen the price range or choose another category.
            </EmptyState>
          )}
        </section>
      </div>
    </div>
  );
}

function removeKeys(params: URLSearchParams, keys: string[]): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const key of keys) next.delete(key);
  return next;
}

export function CategoryRedirect() {
  const { slug } = useParams();
  const navigate = useNavigate();
  useEffect(() => {
    navigate(`/explore?category=${encodeURIComponent(slug || '')}`, { replace: true });
  }, [navigate, slug]);
  return <PageLoader label="Opening category…" />;
}

export function ExploreLinkHint() {
  return <Link to="/explore">Explore</Link>;
}
