import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Bell, Compass, LockKeyhole, ShieldCheck, Sparkles, Store, UserRound } from 'lucide-react';
import { useApp } from '../context';
import { api, formatDate } from '../lib/api';
import type { User } from '../lib/types';
import { ErrorNotice, InfoNotice, PageLoader } from '../components/UI';

export default function Account() {
  const { user, authLoading, refreshUser, toast, startOnboarding } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const becomeRequested = searchParams.get('become') === 'seller';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [storeDescription, setStoreDescription] = useState('');
  const [storeLocation, setStoreLocation] = useState('');
  const [sellerError, setSellerError] = useState('');
  const [sellerSaving, setSellerSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  if (authLoading) return <PageLoader label="Loading your account…" />;
  if (!user) {
    const next = encodeURIComponent(`/account${becomeRequested ? '?become=seller' : ''}`);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setProfileError('');
    if (newPassword && newPassword !== confirmPassword) {
      setProfileError('The two new passwords do not match.');
      return;
    }
    setProfileSaving(true);
    try {
      const result = await api<{ user: User; message: string }>('/api/auth/account', {
        method: 'PATCH',
        json: {
          name,
          email,
          currentPassword: newPassword ? currentPassword : '',
          newPassword: newPassword || '',
        },
      });
      await refreshUser();
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast('success', result.message || 'Account settings saved.');
    } catch (err: any) {
      setProfileError(err.message || 'Could not save your account settings.');
    } finally {
      setProfileSaving(false);
    }
  };

  const becomeSeller = async (event: FormEvent) => {
    event.preventDefault();
    setSellerError('');
    setSellerSaving(true);
    try {
      const result = await api<{ user: User; message: string }>('/api/auth/become-seller', {
        method: 'POST',
        json: { storeName, description: storeDescription, location: storeLocation },
      });
      await refreshUser();
      toast('success', result.message || 'Your storefront is ready.');
      navigate('/seller', { replace: true });
    } catch (err: any) {
      setSellerError(err.message || 'Could not open your storefront.');
    } finally {
      setSellerSaving(false);
    }
  };

  return (
    <div className="container page-pad account-page">
      <div className="page-heading">
        <span className="eyebrow">Your AutoStore</span>
        <h1>Account settings</h1>
        <p>Manage your personal details, security and seller access.</p>
      </div>

      <div className="account-layout">
        <div className="account-main">
          <section className="card panel">
            <div className="panel-head">
              <div>
                <h2><UserRound size={19} /> Personal details</h2>
                <p>Update the name and email linked to your AutoStore account.</p>
              </div>
            </div>
            <form className="stack-form" onSubmit={saveProfile}>
              <div className="form-grid two">
                <div className="field">
                  <label htmlFor="account-name">Full name</label>
                  <input id="account-name" className="input" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={80} />
                </div>
                <div className="field">
                  <label htmlFor="account-email">Email address</label>
                  <input id="account-email" className="input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
                </div>
              </div>
              <div className="divider" />
              <div className="panel-subhead">
                <h3><LockKeyhole size={17} /> Change password</h3>
                <p>Leave these fields blank to keep your current password.</p>
              </div>
              <div className="field">
                <label htmlFor="account-current">Current password</label>
                <input id="account-current" className="input" type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" placeholder="Required only when changing password" />
              </div>
              <div className="form-grid two">
                <div className="field">
                  <label htmlFor="account-new">New password</label>
                  <input id="account-new" className="input" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" placeholder="8+ characters, letter and number" />
                </div>
                <div className="field">
                  <label htmlFor="account-confirm">Confirm new password</label>
                  <input id="account-confirm" className="input" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" />
                </div>
              </div>
              <ErrorNotice message={profileError} />
              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={profileSaving}>
                  {profileSaving ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
          </section>

          {user.role === 'buyer' ? (
            <section className={`card panel seller-upgrade-panel${becomeRequested ? ' highlighted' : ''}`} id="become-seller">
              <div className="panel-head">
                <div>
                  <span className="eyebrow">Free seller plan</span>
                  <h2><Store size={19} /> Open your storefront</h2>
                  <p>Have something to sell? Turn your buyer account into a seller account for free.</p>
                </div>
              </div>
              <form className="stack-form" onSubmit={becomeSeller}>
                <div className="form-grid two">
                  <div className="field">
                    <label htmlFor="become-store">Store name</label>
                    <input id="become-store" className="input" value={storeName} onChange={(event) => setStoreName(event.target.value)} placeholder="e.g. Ada Studio" required minLength={2} maxLength={80} />
                  </div>
                  <div className="field">
                    <label htmlFor="become-location">Location</label>
                    <input id="become-location" className="input" value={storeLocation} onChange={(event) => setStoreLocation(event.target.value)} placeholder="City or Remote" maxLength={100} />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="become-description">Store description (optional)</label>
                  <textarea id="become-description" className="textarea" rows={3} value={storeDescription} onChange={(event) => setStoreDescription(event.target.value)} placeholder="Tell buyers what you sell." maxLength={1000} />
                </div>
                <ErrorNotice message={sellerError} />
                <div className="form-actions">
                  <button type="submit" className="btn btn-accent" disabled={sellerSaving}>
                    {sellerSaving ? 'Opening store…' : 'Open free storefront'} <ArrowRight size={17} />
                  </button>
                </div>
              </form>
            </section>
          ) : null}

          {user.role === 'seller' && user.store ? (
            <section className="card panel">
              <div className="panel-head">
                <div>
                  <span className="eyebrow">Seller storefront</span>
                  <h2><Store size={19} /> {user.store.name}</h2>
                  <p>{user.store.description || 'Add a description so buyers know what you sell.'}</p>
                </div>
                <Link to="/seller/store" className="btn btn-secondary btn-sm">Manage store</Link>
              </div>
              <div className="inline-actions">
                <Link to="/seller" className="btn btn-primary btn-sm">Open seller hub <ArrowRight size={15} /></Link>
                <Link to={`/store/${user.store.slug}`} className="btn btn-secondary btn-sm">View public store</Link>
              </div>
            </section>
          ) : null}

          {user.role === 'admin' ? (
            <section className="card panel">
              <div className="panel-head">
                <div>
                  <span className="eyebrow">Administrator</span>
                  <h2><ShieldCheck size={19} /> Platform administration</h2>
                  <p>Your account manages users, listings, moderation, ads, subscriptions and settings.</p>
                </div>
                <Link to="/admin" className="btn btn-primary btn-sm">Open admin dashboard <ArrowRight size={15} /></Link>
              </div>
            </section>
          ) : null}
        </div>

        <aside className="account-aside">
          <section className="card profile-summary">
            <div className="profile-avatar">{user.name.slice(0, 2).toUpperCase()}</div>
            <h2>{user.name}</h2>
            <span className="profile-email">{user.email}</span>
            <div className="profile-tags">
              <span className="badge badge-outline">{user.role === 'admin' ? 'Administrator' : user.role === 'seller' ? 'Seller' : 'Buyer'}</span>
              {user.role === 'seller' ? (
                <span className={`badge ${user.isPremium ? 'badge-gold' : 'badge-neutral'}`}>{user.isPremium ? 'Premium' : 'Free plan'}</span>
              ) : null}
            </div>
            <div className="profile-meta">
              <div><span>Member since</span><strong>{formatDate(user.createdAt)}</strong></div>
              <div><span>Account status</span><strong><BadgeCheck size={15} /> Active</strong></div>
            </div>
          </section>
          <section className="card quick-links">
            <h3>Quick links</h3>
            <Link to="/explore"><Compass size={17} /> Explore products <ArrowRight size={15} /></Link>
            {user.role === 'seller' ? <Link to="/seller/insights"><Sparkles size={17} /> AI Insights <ArrowRight size={15} /></Link> : null}
            {user.role === 'seller' ? <Link to="/seller/enquiries"><Bell size={17} /> Buyer enquiries <ArrowRight size={15} /></Link> : null}
            <Link to="/help"><ShieldCheck size={17} /> Help & safety <ArrowRight size={15} /></Link>
            <button type="button" className="quick-link-btn" onClick={startOnboarding}><Sparkles size={17} /> Revisit the tour <ArrowRight size={15} /></button>
          </section>
          {user.role === 'buyer' && becomeRequested ? (
            <InfoNotice>Complete the form to open your free storefront. You can add products right after.</InfoNotice>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
