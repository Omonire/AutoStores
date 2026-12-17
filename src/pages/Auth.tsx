import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Eye, EyeOff, KeyRound, LockKeyhole, ShieldCheck, Sparkles, Store, UserPlus } from 'lucide-react';
import { useApp } from '../context';
import { api } from '../lib/api';
import type { User } from '../lib/types';
import { ErrorNotice, InfoNotice } from '../components/UI';

function destinationFor(user: User | null, next: string | null): string {
  if (next && next.startsWith('/') && !next.startsWith('//')) return next;
  if (user?.role === 'admin') return '/admin';
  if (user?.role === 'seller') return '/seller';
  return '/';
}

function AuthShell({
  title,
  subtitle,
  children,
  icon,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="auth-page">
      <div className="container auth-layout">
        <aside className="auth-aside">
          <span className="eyebrow eyebrow-gold">AUTOSTORE</span>
          <h2>Discover. Connect. Trade.</h2>
          <p>A marketplace built for buyers, students, independent sellers and businesses.</p>
          <ul>
            <li><Check size={16} /> Free buyer and seller accounts</li>
            <li><Check size={16} /> Storefronts, listings and buyer enquiries</li>
            <li><Check size={16} /> Premium insights when you are ready to grow</li>
          </ul>
          <div className="auth-aside-card">
            <ShieldCheck size={20} />
            <div>
              <strong>Your account is protected</strong>
              <span>Passwords are hashed. Sessions are private and expire automatically.</span>
            </div>
          </div>
        </aside>
        <section className="auth-card">
          <div className="auth-card-head">
            {icon ? <span className="auth-icon">{icon}</span> : null}
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          {children}
        </section>
      </div>
    </div>
  );
}

function PasswordInput({
  id,
  value,
  onChange,
  placeholder = '••••••••',
  autoComplete,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="password-wrap">
      <input
        id={id}
        className="input"
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required
        minLength={8}
      />
      <button type="button" className="password-toggle" onClick={() => setShow((value) => !value)} aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@autostore.test', password: 'Admin123!', copy: 'Manage users, listings, reports, ads and settings.' },
  { label: 'Premium seller', email: 'nova@autostore.test', password: 'Seller123!', copy: 'Storefront, listings, sales records and AI Insights.' },
  { label: 'Buyer', email: 'buyer@autostore.test', password: 'Buyer123!', copy: 'Browse, enquire and open a seller storefront.' },
];

export function Login() {
  const { user, authLoading, refreshUser, toast, settings } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const next = searchParams.get('next');

  const doLogin = async (loginEmail: string, loginPassword: string) => {
    setError('');
    setLoading(true);
    try {
      const result = await api<{ user: User }>('/api/auth/login', {
        method: 'POST',
        json: { email: loginEmail, password: loginPassword },
      });
      const fresh = await refreshUser();
      toast('success', `Welcome back, ${result.user.name.split(' ')[0]}.`);
      navigate(destinationFor(fresh || result.user, next), { replace: true });
    } catch (err: any) {
      setError(err.message || 'Could not sign in.');
    } finally {
      setLoading(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void doLogin(email.trim(), password);
  };

  if (!authLoading && user && !next) return <Navigate to={destinationFor(user, null)} replace />;

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to manage your listings, enquiries and account." icon={<LockKeyhole size={22} />}>
      <form className="stack-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="login-email">Email address</label>
          <input id="login-email" className="input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" required />
        </div>
        <div className="field">
          <div className="label-row">
            <label htmlFor="login-password">Password</label>
            <Link to="/forgot-password" className="text-btn">Forgot password?</Link>
          </div>
          <PasswordInput id="login-password" value={password} onChange={setPassword} autoComplete="current-password" />
        </div>
        <ErrorNotice message={error} />
        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'} {loading ? null : <ArrowRight size={17} />}
        </button>
      </form>
      <p className="auth-switch">
        New to AutoStore? <Link to="/register">Create an account</Link> or <Link to="/register?role=seller">open a store</Link>.
      </p>

      {settings.demo_mode !== '0' ? (
        <div className="demo-accounts">
          <div className="demo-accounts-head">
            <Sparkles size={15} />
            <div>
              <strong>Preview accounts</strong>
              <span>Use a demo account to explore each role. Change these before a real launch.</span>
            </div>
          </div>
          <div className="demo-account-list">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                className="demo-account"
                disabled={loading}
                onClick={() => void doLogin(account.email, account.password)}
              >
                <div>
                  <strong>{account.label}</strong>
                  <span>{account.copy}</span>
                </div>
                <ArrowRight size={17} />
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </AuthShell>
  );
}

export function Register() {
  const { user, authLoading, refreshUser, toast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [role, setRole] = useState<'buyer' | 'seller'>(searchParams.get('role') === 'seller' ? 'seller' : 'buyer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [storeName, setStoreName] = useState('');
  const [location, setLocation] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setRole(searchParams.get('role') === 'seller' ? 'seller' : 'buyer');
  }, [searchParams]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const result = await api<{ user: User }>('/api/auth/register', {
        method: 'POST',
        json: { name, email, password, role, storeName, location },
      });
      const fresh = await refreshUser();
      toast('success', role === 'seller' ? 'Your storefront is ready.' : 'Welcome to AutoStore.');
      navigate(destinationFor(fresh || result.user, null), { replace: true });
    } catch (err: any) {
      setError(err.message || 'Could not create your account.');
    } finally {
      setLoading(false);
    }
  };

  if (!authLoading && user) return <Navigate to={destinationFor(user, null)} replace />;

  return (
    <AuthShell title="Create your account" subtitle="Join as a buyer or open a free seller storefront." icon={<UserPlus size={22} />}>
      <div className="role-toggle" role="group" aria-label="Account type">
        <button type="button" className={`role-option${role === 'buyer' ? ' active' : ''}`} onClick={() => setRole('buyer')}>
          <span className="role-icon"><Sparkles size={19} /></span>
          <span><strong>I want to buy</strong><small>Browse, save favourites and contact sellers.</small></span>
        </button>
        <button type="button" className={`role-option${role === 'seller' ? ' active' : ''}`} onClick={() => setRole('seller')}>
          <span className="role-icon"><Store size={19} /></span>
          <span><strong>I want to sell</strong><small>Free storefront and product listings.</small></span>
        </button>
      </div>
      <form className="stack-form" onSubmit={submit}>
        <div className="form-grid two">
          <div className="field">
            <label htmlFor="reg-name">Full name</label>
            <input id="reg-name" className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" autoComplete="name" required minLength={2} maxLength={80} />
          </div>
          <div className="field">
            <label htmlFor="reg-email">Email address</label>
            <input id="reg-email" className="input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" required />
          </div>
        </div>
        {role === 'seller' ? (
          <div className="form-grid two">
            <div className="field">
              <label htmlFor="reg-store">Store name</label>
              <input id="reg-store" className="input" value={storeName} onChange={(event) => setStoreName(event.target.value)} placeholder="e.g. Ada Studio" required minLength={2} maxLength={80} />
            </div>
            <div className="field">
              <label htmlFor="reg-location">Location (optional)</label>
              <input id="reg-location" className="input" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="City or Remote" maxLength={100} />
            </div>
          </div>
        ) : null}
        <div className="form-grid two">
          <div className="field">
            <label htmlFor="reg-password">Password</label>
            <PasswordInput id="reg-password" value={password} onChange={setPassword} autoComplete="new-password" />
            <span className="field-hint">8+ characters with a letter and a number.</span>
          </div>
          <div className="field">
            <label htmlFor="reg-confirm">Confirm password</label>
            <PasswordInput id="reg-confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" />
          </div>
        </div>
        <ErrorNotice message={error} />
        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
          {loading ? 'Creating account…' : role === 'seller' ? 'Create seller account' : 'Create buyer account'}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthShell>
  );
}

export function ForgotPassword() {
  const { settings } = useApp();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ message: string; demoResetUrl?: string; demoNotice?: string } | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api<{ message: string; demoResetUrl?: string; demoNotice?: string }>('/api/auth/recover', {
        method: 'POST',
        json: { email },
      });
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Could not start password recovery.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Recover your password" subtitle="Enter your account email to create a one-time reset link." icon={<KeyRound size={22} />}>
      {result ? (
        <div className="stack-form">
          <InfoNotice>{result.message}</InfoNotice>
          {result.demoResetUrl ? (
            <div className="demo-reset">
              <strong>Preview delivery</strong>
              <p>{result.demoNotice || 'Email delivery is not connected. Use the reset link below.'}</p>
              <Link to={result.demoResetUrl.replace('/reset-password', '/reset-password')} className="btn btn-primary btn-block">
                Open one-time reset link <ArrowRight size={17} />
              </Link>
              {settings.demo_mode === '0' ? <span className="field-hint">Demo delivery would be hidden when preview mode is off.</span> : null}
            </div>
          ) : (
            <p className="muted-copy">Check your inbox for the reset link. It expires in 15 minutes.</p>
          )}
          <Link to="/login" className="btn btn-secondary btn-block">Back to sign in</Link>
        </div>
      ) : (
        <form className="stack-form" onSubmit={submit}>
          <div className="field">
            <label htmlFor="forgot-email">Email address</label>
            <input id="forgot-email" className="input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" required />
          </div>
          <ErrorNotice message={error} />
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
            {loading ? 'Creating reset link…' : 'Send reset link'}
          </button>
          <Link to="/login" className="btn btn-ghost btn-block">Back to sign in</Link>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPassword() {
  const { toast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const result = await api<{ message: string }>('/api/auth/reset', {
        method: 'POST',
        json: { token, password },
      });
      setDone(true);
      toast('success', result.message);
    } catch (err: any) {
      setError(err.message || 'Could not reset your password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Set a new password" subtitle="Choose a strong password for your AutoStore account." icon={<LockKeyhole size={22} />}>
      {!token ? (
        <div className="stack-form">
          <ErrorNotice message="This reset link is missing a token." />
          <Link to="/forgot-password" className="btn btn-primary btn-block">Request a new link</Link>
        </div>
      ) : done ? (
        <div className="stack-form">
          <InfoNotice>Your password has been reset. Sign in with your new password.</InfoNotice>
          <button type="button" className="btn btn-primary btn-block" onClick={() => navigate('/login', { replace: true })}>Go to sign in</button>
        </div>
      ) : (
        <form className="stack-form" onSubmit={submit}>
          <div className="field">
            <label htmlFor="reset-password">New password</label>
            <PasswordInput id="reset-password" value={password} onChange={setPassword} autoComplete="new-password" />
            <span className="field-hint">8+ characters with a letter and a number.</span>
          </div>
          <div className="field">
            <label htmlFor="reset-confirm">Confirm new password</label>
            <PasswordInput id="reset-confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" />
          </div>
          <ErrorNotice message={error} />
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
            {loading ? 'Resetting password…' : 'Reset password'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
