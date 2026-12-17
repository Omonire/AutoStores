import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ImagePlus, Loader2, Save, Trash2 } from 'lucide-react';
import { useApp } from '../../context';
import { api, conditionLabel, fileToDataUrl, formatMoney } from '../../lib/api';
import type { Product } from '../../lib/types';
import { ErrorNotice, PageLoader } from '../../components/UI';

export default function ProductEditor() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { categories, settings, user, toast } = useApp();
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [condition, setCondition] = useState('used');
  const [availability, setAvailability] = useState('in_stock');
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [location, setLocation] = useState(user?.store?.location || '');
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEdit) {
      setCategoryId((current) => current || categories[0]?.id || '');
      return;
    }
    let active = true;
    setLoading(true);
    api<{ product: Product }>(`/api/products/${id}`)
      .then((result) => {
        if (!active) return;
        const product = result.product;
        if (user && product.sellerId !== user.id) {
          setError('This listing does not belong to your store.');
          return;
        }
        setName(product.name);
        setDescription(product.description);
        setPrice(String(product.priceCents / 100));
        setCondition(product.condition);
        setAvailability(product.availability === 'in_stock' ? 'in_stock' : 'out_of_stock');
        setCategoryId(product.categoryId);
        setSubcategoryId(product.subcategoryId || '');
        setLocation(product.location || '');
        setImages(product.images || [product.image]);
      })
      .catch((err) => active && setError(err.message || 'Could not load this product.'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id, isEdit, categories, user]);

  const selectedCategory = categories.find((category) => category.id === categoryId);

  const uploadImages = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError('');
    const files = Array.from(fileList);
    if (images.length + files.length > 6) {
      setError('A listing can have up to 6 images.');
      return;
    }
    for (const file of files) {
      if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
        setError('Upload PNG, JPG, WebP or GIF images only.');
        return;
      }
      if (file.size > 3 * 1024 * 1024) {
        setError('Each image must be 3 MB or smaller.');
        return;
      }
    }
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const dataUrl = await fileToDataUrl(file);
        const result = await api<{ url: string }>('/api/media', { method: 'POST', json: { dataUrl } });
        uploaded.push(result.url);
      }
      setImages((list) => [...list, ...uploaded].slice(0, 6));
      toast('success', uploaded.length === 1 ? 'Image uploaded.' : `${uploaded.length} images uploaded.`);
    } catch (err: any) {
      setError(err.message || 'Could not upload one of the images.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    const priceNumber = Number(price);
    if (!Number.isFinite(priceNumber) || priceNumber < 0) {
      setError('Enter a valid price.');
      return;
    }
    if (!categoryId) {
      setError('Choose a category.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name,
        description,
        priceCents: Math.round(priceNumber * 100),
        condition,
        availability,
        categoryId,
        subcategoryId: subcategoryId || null,
        location,
        images,
      };
      if (isEdit) {
        await api(`/api/seller/products/${id}`, { method: 'PUT', json: payload });
        toast('success', 'Product updated.');
      } else {
        await api('/api/seller/products', { method: 'POST', json: payload });
        toast('success', 'Product published.');
      }
      navigate('/seller/products');
    } catch (err: any) {
      setError(err.message || 'Could not save the product.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader label="Loading product…" />;

  const previewImage = images[0] || '/seed/placeholder.svg';

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <Link to="/seller/products" className="back-link"><ArrowLeft size={15} /> My Products</Link>
          <h1>{isEdit ? 'Edit product' : 'Add a product'}</h1>
          <p>{isEdit ? 'Update product details, photos, price and availability.' : 'Give buyers clear information so they can decide with confidence.'}</p>
        </div>
      </div>

      <ErrorNotice message={error} />

      <form className="product-editor-layout" onSubmit={submit}>
        <div className="product-editor-main stack-form">
          <section className="card panel stack-form">
            <div className="panel-head">
              <div>
                <h2>Product details</h2>
                <p>The name, description and category buyers see first.</p>
              </div>
            </div>
            <div className="field">
              <label htmlFor="product-name">Product name</label>
              <input id="product-name" className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. iPhone 13 · 128GB" required minLength={2} maxLength={120} />
            </div>
            <div className="field">
              <label htmlFor="product-description">Description</label>
              <textarea id="product-description" className="textarea" rows={6} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe the product, its condition, what is included and how buyers can inspect or collect it." required minLength={10} maxLength={5000} />
              <span className="field-hint">{description.length}/5000 characters. Be clear about flaws and what is included.</span>
            </div>
            <div className="form-grid two">
              <div className="field">
                <label htmlFor="product-category">Category</label>
                <select
                  id="product-category"
                  className="select"
                  value={categoryId}
                  onChange={(event) => {
                    setCategoryId(event.target.value);
                    setSubcategoryId('');
                  }}
                  required
                >
                  <option value="">Choose a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="product-subcategory">Subcategory (optional)</label>
                <select id="product-subcategory" className="select" value={subcategoryId} onChange={(event) => setSubcategoryId(event.target.value)} disabled={!selectedCategory}>
                  <option value="">{selectedCategory ? 'Choose a subcategory' : 'Choose a category first'}</option>
                  {selectedCategory?.children.map((child) => (
                    <option key={child.id} value={child.id}>{child.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="card panel stack-form">
            <div className="panel-head">
              <div>
                <h2>Photos</h2>
                <p>Add up to 6 images. The first image is the cover photo.</p>
              </div>
              <span className="field-hint">{images.length}/6</span>
            </div>
            <div className="upload-area">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                multiple
                hidden
                onChange={(event) => void uploadImages(event.target.files)}
              />
              <span className="upload-icon">{uploading ? <Loader2 size={24} className="spin" /> : <ImagePlus size={24} />}</span>
              <div>
                <strong>{uploading ? 'Uploading images…' : 'Upload product photos'}</strong>
                <span>PNG, JPG, WebP or GIF, up to 3 MB each. Up to 6 images per listing.</span>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" disabled={uploading || images.length >= 6} onClick={() => fileRef.current?.click()}>
                Choose images
              </button>
            </div>
            {images.length ? (
              <div className="image-grid">
                {images.map((image, index) => (
                  <div key={`${image}-${index}`} className="image-tile">
                    <img src={image} alt={`Product image ${index + 1}`} />
                    {index === 0 ? <span className="image-cover-tag">Cover</span> : null}
                    <button type="button" className="image-remove" onClick={() => setImages((list) => list.filter((_, itemIndex) => itemIndex !== index))} aria-label="Remove image">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted-copy">No photos uploaded yet. A placeholder image will be used until you add one.</p>
            )}
          </section>

          <section className="card panel stack-form">
            <div className="panel-head">
              <div>
                <h2>Price and availability</h2>
                <p>Set a clear price and tell buyers whether the item is in stock.</p>
              </div>
            </div>
            <div className="form-grid three">
              <div className="field">
                <label htmlFor="product-price">Price ({settings.currency})</label>
                <input id="product-price" className="input" type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="0.00" required />
              </div>
              <div className="field">
                <label htmlFor="product-condition">Condition</label>
                <select id="product-condition" className="select" value={condition} onChange={(event) => setCondition(event.target.value)}>
                  <option value="new">New</option>
                  <option value="like_new">Like new</option>
                  <option value="used">Used</option>
                  <option value="refurbished">Refurbished</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="product-availability">Availability</label>
                <select id="product-availability" className="select" value={availability} onChange={(event) => setAvailability(event.target.value)}>
                  <option value="in_stock">In stock</option>
                  <option value="out_of_stock">Out of stock</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="product-location">Location (optional)</label>
              <input id="product-location" className="input" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="City, area or Remote" maxLength={100} />
              <span className="field-hint">Helps buyers know where collection or delivery can be arranged.</span>
            </div>
          </section>

          <div className="form-actions sticky-actions">
            <Link to="/seller/products" className="btn btn-ghost">Cancel</Link>
            <button type="submit" className="btn btn-primary btn-lg" disabled={saving || uploading}>
              <Save size={17} /> {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Publish product'}
            </button>
          </div>
        </div>

        <aside className="product-preview">
          <span className="eyebrow eyebrow-small">Buyer preview</span>
          <div className="card product-preview-card">
            <div className="product-preview-media">
              <img src={previewImage} alt="" />
              <span className="badge badge-light">{conditionLabel(condition)}</span>
            </div>
            <div className="product-preview-body">
              <span className="product-category">{selectedCategory?.name || 'Category'}{subcategoryId ? ` · ${selectedCategory?.children.find((child) => child.id === subcategoryId)?.name || ''}` : ''}</span>
              <h3>{name || 'Product name'}</h3>
              <strong>{formatMoney(Math.round((Number(price) || 0) * 100), settings.currency)}</strong>
              <p>{description ? description.slice(0, 130) + (description.length > 130 ? '…' : '') : 'Your description will appear here.'}</p>
              <span className="availability-text">{availability === 'in_stock' ? 'In stock' : 'Out of stock'} · {location || 'Location not set'}</span>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
