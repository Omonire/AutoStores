import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, ImagePlus, Save, Store, Trash2 } from 'lucide-react';
import { useApp } from '../../context';
import { api, fileToDataUrl } from '../../lib/api';
import type { Store as StoreType } from '../../lib/types';
import { ErrorNotice, InfoNotice, PageLoader } from '../../components/UI';

export default function StoreManagement() {
  const { refreshUser, toast } = useApp();
  const [store, setStore] = useState<StoreType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api<{ store: StoreType }>('/api/seller/store')
      .then((result) => {
        setStore(result.store);
        setName(result.store.name);
        setDescription(result.store.description || '');
        setLocation(result.store.location || '');
        setContactEmail(result.store.contactEmail || '');
        setLogoUrl(result.store.logoUrl || '');
      })
      .catch((err) => setError(err.message || 'Could not load your store.'))
      .finally(() => setLoading(false));
  }, []);

  const uploadLogo = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      setError('Upload a PNG, JPG, WebP or GIF image.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError('The logo image must be 3 MB or smaller.');
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const result = await api<{ url: string }>('/api/media', { method: 'POST', json: { dataUrl } });
      setLogoUrl(result.url);
      toast('success', 'Logo uploaded. Save changes to publish it.');
    } catch (err: any) {
      setError(err.message || 'Could not upload the logo.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSaved('');
    setSaving(true);
    try {
      const result = await api<{ store: StoreType; message: string }>('/api/seller/store', {
        method: 'PUT',
        json: { name, description, location, contactEmail, logoUrl },
      });
      setStore(result.store);
      setSaved(result.message || 'Storefront updated.');
      await refreshUser();
      toast('success', result.message || 'Storefront updated.');
    } catch (err: any) {
      setError(err.message || 'Could not update your store.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader label="Loading store settings…" />;
  if (!store) return <ErrorNotice message={error || 'Store not found.'} />;

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">Store management</span>
          <h1>Your storefront</h1>
          <p>Update the public name, description, location, contact email and logo buyers see.</p>
        </div>
        <Link to={`/store/${store.slug}`} className="btn btn-secondary"><ExternalLink size={16} /> View public store</Link>
      </div>

      <div className="store-editor-layout">
        <form className="card panel stack-form" onSubmit={submit}>
          <div className="panel-head">
            <div>
              <h2><Store size={19} /> Store details</h2>
              <p>Your store URL stays the same when you change the store name.</p>
            </div>
          </div>
          <div className="form-grid two">
            <div className="field">
              <label htmlFor="store-name">Store name</label>
              <input id="store-name" className="input" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={100} />
            </div>
            <div className="field">
              <label htmlFor="store-location">Location</label>
              <input id="store-location" className="input" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="City or Remote" maxLength={100} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="store-email">Store email</label>
            <input id="store-email" className="input" type="email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} required />
            <span className="field-hint">Buyers can use this email to contact your store directly.</span>
          </div>
          <div className="field">
            <label htmlFor="store-description">Store description</label>
            <textarea id="store-description" className="textarea" rows={5} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What do you sell? What makes your store useful to buyers?" maxLength={2000} />
            <span className="field-hint">{description.length}/2000 characters</span>
          </div>
          <div className="field">
            <label>Store logo</label>
            <div className="logo-upload-row">
              <div className="store-avatar">{logoUrl ? <img src={logoUrl} alt="" /> : name.slice(0, 2).toUpperCase()}</div>
              <div className="inline-actions">
                <label className="btn btn-secondary btn-sm">
                  <ImagePlus size={16} /> {uploading ? 'Uploading…' : 'Upload logo'}
                  <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(event) => void uploadLogo(event.target.files?.[0])} disabled={uploading} />
                </label>
                {logoUrl ? (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLogoUrl('')}><Trash2 size={15} /> Remove logo</button>
                ) : null}
              </div>
            </div>
            <span className="field-hint">PNG, JPG, WebP or GIF, up to 3 MB.</span>
          </div>
          <ErrorNotice message={error} />
          {saved ? <InfoNotice>{saved}</InfoNotice> : null}
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving || uploading}><Save size={16} /> {saving ? 'Saving…' : 'Save storefront'}</button>
          </div>
        </form>

        <aside className="store-preview-card card">
          <span className="eyebrow eyebrow-small">Live preview</span>
          <div className="store-hero store-hero-compact">
            <div className="store-hero-avatar">{logoUrl ? <img src={logoUrl} alt="" /> : (name || 'S').slice(0, 2).toUpperCase()}</div>
            <div>
              <h2>{name || 'Your store name'}</h2>
              <p>{description || 'Your store description will appear here so buyers know what you sell.'}</p>
              <span className="store-preview-location">{location || 'Location not set'}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
