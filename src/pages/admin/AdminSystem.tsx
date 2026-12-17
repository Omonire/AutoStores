import { useEffect, useState, type FormEvent } from 'react';
import { Archive, Check, FileClock, Mail, Save, Search } from 'lucide-react';
import { useApp } from '../../context';
import { api, formatDateTime, formatMoney } from '../../lib/api';
import { EmptyState, ErrorNotice, InfoNotice, PageLoader, StatusPill } from '../../components/UI';

interface Message {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export function AdminMessages() {
  const { toast } = useApp();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const load = () => {
    setLoading(true);
    api<{ messages: Message[] }>('/api/admin/messages')
      .then((result) => setMessages(result.messages))
      .catch((err) => setError(err.message || 'Could not load messages.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const setStatus = async (message: Message, status: string) => {
    try {
      await api(`/api/admin/messages/${message.id}`, { method: 'PATCH', json: { status } });
      setMessages((list) => list.map((item) => (item.id === message.id ? { ...item, status } : item)));
      toast('success', `Message marked ${status}.`);
    } catch (err: any) {
      toast('error', err.message || 'Could not update the message.');
    }
  };

  const filtered = messages.filter((message) => filter === 'all' || message.status === filter);

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">Contact messages</span>
          <h1>Support inbox</h1>
          <p>Messages sent through the public Contact page.</p>
        </div>
      </div>

      <div className="segmented">
        {['all', 'new', 'read', 'archived'].map((value) => (
          <button key={value} type="button" className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>
            {value === 'all' ? 'All' : value[0].toUpperCase() + value.slice(1)}
            <span>{value === 'all' ? messages.length : messages.filter((message) => message.status === value).length}</span>
          </button>
        ))}
      </div>

      <ErrorNotice message={error} />
      {loading && !messages.length ? (
        <PageLoader label="Loading messages…" />
      ) : filtered.length ? (
        <div className="message-list">
          {filtered.map((message) => (
            <article key={message.id} className={`card message-card${message.status === 'new' ? ' unread' : ''}`}>
              <div className="message-head">
                <div>
                  <h2>{message.subject}</h2>
                  <span>From <strong>{message.name}</strong> · <a href={`mailto:${message.email}`}>{message.email}</a> · {formatDateTime(message.createdAt)}</span>
                </div>
                <StatusPill status={message.status} />
              </div>
              <p>{message.message}</p>
              <div className="message-actions">
                <a href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`} className="btn btn-primary btn-sm"><Mail size={15} /> Reply by email</a>
                {message.status === 'new' ? <button type="button" className="btn btn-secondary btn-sm" onClick={() => void setStatus(message, 'read')}><Check size={15} /> Mark read</button> : null}
                {message.status !== 'archived' ? <button type="button" className="btn btn-secondary btn-sm" onClick={() => void setStatus(message, 'archived')}><Archive size={15} /> Archive</button> : null}
                {message.status === 'archived' ? <button type="button" className="btn btn-ghost btn-sm" onClick={() => void setStatus(message, 'read')}>Move to read</button> : null}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState icon={<Mail size={26} />} title="No messages in this view">
          Messages from the Contact page will appear here.
        </EmptyState>
      )}
    </div>
  );
}

interface SettingsForm {
  site_name: string;
  tagline: string;
  support_email: string;
  announcement: string;
  currency: string;
  allow_ads: boolean;
  allow_premium: boolean;
  demo_mode: boolean;
}

export function AdminSettings() {
  const { refreshSettings, toast } = useApp();
  const [form, setForm] = useState<SettingsForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ settings: Record<string, string> }>('/api/admin/settings')
      .then((result) => {
        const s = result.settings;
        setForm({
          site_name: s.site_name || 'AutoStore',
          tagline: s.tagline || '',
          support_email: s.support_email || '',
          announcement: s.announcement || '',
          currency: s.currency || 'USD',
          allow_ads: s.allow_ads !== '0',
          allow_premium: s.allow_premium !== '0',
          demo_mode: s.demo_mode !== '0',
        });
      })
      .catch((err) => setError(err.message || 'Could not load settings.'))
      .finally(() => setLoading(false));
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form) return;
    setError('');
    setSaving(true);
    try {
      const result = await api<{ settings: Record<string, string>; message: string }>('/api/admin/settings', {
        method: 'PUT',
        json: {
          site_name: form.site_name,
          tagline: form.tagline,
          support_email: form.support_email,
          announcement: form.announcement,
          currency: form.currency,
          allow_ads: form.allow_ads ? '1' : '0',
          allow_premium: form.allow_premium ? '1' : '0',
          demo_mode: form.demo_mode ? '1' : '0',
        },
      });
      await refreshSettings();
      toast('success', result.message || 'Platform settings saved.');
    } catch (err: any) {
      setError(err.message || 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) {
    return loading ? <PageLoader label="Loading platform settings…" /> : <ErrorNotice message={error || 'Settings unavailable.'} />;
  }

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">Platform settings</span>
          <h1>AutoStore configuration</h1>
          <p>Control public text, support contact, currency and preview features.</p>
        </div>
      </div>

      <form className="card panel stack-form settings-form" onSubmit={submit}>
        <div className="panel-head">
          <div>
            <h2>Public marketplace details</h2>
            <p>These values appear across the public site.</p>
          </div>
        </div>
        <div className="form-grid two">
          <div className="field">
            <label htmlFor="set-site">Site name</label>
            <input id="set-site" className="input" value={form.site_name} onChange={(event) => setForm({ ...form, site_name: event.target.value })} required minLength={2} maxLength={80} />
          </div>
          <div className="field">
            <label htmlFor="set-currency">Display currency</label>
            <input id="set-currency" className="input" value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value.toUpperCase() })} required pattern="[A-Za-z]{3}" maxLength={3} />
            <span className="field-hint">Three-letter code, for example USD or NGN. Existing prices are not converted.</span>
          </div>
        </div>
        <div className="field">
          <label htmlFor="set-tagline">Tagline</label>
          <input id="set-tagline" className="input" value={form.tagline} onChange={(event) => setForm({ ...form, tagline: event.target.value })} maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="set-email">Support email</label>
          <input id="set-email" className="input" type="email" value={form.support_email} onChange={(event) => setForm({ ...form, support_email: event.target.value })} required />
        </div>
        <div className="field">
          <label htmlFor="set-announcement">Announcement bar</label>
          <textarea id="set-announcement" className="textarea" rows={2} value={form.announcement} onChange={(event) => setForm({ ...form, announcement: event.target.value })} placeholder="Leave blank to hide the top announcement bar." maxLength={300} />
        </div>

        <div className="divider" />
        <div className="panel-subhead">
          <h2>Feature controls</h2>
          <p>Turn monetization and preview behaviours on or off.</p>
        </div>
        <label className="toggle-row">
          <div><strong>Allow advertisements</strong><span>Show approved, active ads in public placements.</span></div>
          <input type="checkbox" checked={form.allow_ads} onChange={(event) => setForm({ ...form, allow_ads: event.target.checked })} />
        </label>
        <label className="toggle-row">
          <div><strong>Allow Premium subscriptions</strong><span>Let sellers activate the Premium preview plan.</span></div>
          <input type="checkbox" checked={form.allow_premium} onChange={(event) => setForm({ ...form, allow_premium: event.target.checked })} />
        </label>
        <label className="toggle-row">
          <div><strong>Preview mode</strong><span>Show demo accounts and on-screen password reset links. Turn off before a real launch.</span></div>
          <input type="checkbox" checked={form.demo_mode} onChange={(event) => setForm({ ...form, demo_mode: event.target.checked })} />
        </label>

        <InfoNotice>Settings changes take effect immediately on the public site. Existing listing prices are not converted when you change the display currency.</InfoNotice>
        <ErrorNotice message={error} />
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}><Save size={16} /> {saving ? 'Saving…' : 'Save platform settings'}</button>
        </div>
      </form>
    </div>
  );
}

interface AuditLog {
  id: string;
  adminName: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export function AdminAudit() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => {
    api<{ logs: AuditLog[] }>('/api/admin/audit-logs?limit=200')
      .then((result) => setLogs(result.logs))
      .catch((err) => setError(err.message || 'Could not load audit logs.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = logs.filter((log) => {
    const haystack = `${log.adminName} ${log.action} ${log.targetType} ${log.targetId} ${log.details}`.toLowerCase();
    return haystack.includes(q.trim().toLowerCase());
  });

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">Audit log</span>
          <h1>Administrative activity</h1>
          <p>A record of sensitive admin actions for accountability.</p>
        </div>
      </div>
      <div className="list-toolbar">
        <div className="search-input">
          <Search size={17} />
          <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Filter by admin, action, target or details" aria-label="Filter audit log" />
        </div>
      </div>
      <ErrorNotice message={error} />
      {loading ? (
        <PageLoader label="Loading audit log…" />
      ) : filtered.length ? (
        <div className="table-wrap card">
          <table className="data-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Administrator</th>
                <th>Action</th>
                <th>Target</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((log) => (
                <tr key={log.id}>
                  <td className="nowrap">{formatDateTime(log.createdAt)}</td>
                  <td>{log.adminName}</td>
                  <td><code className="code-pill">{log.action}</code></td>
                  <td>{log.targetType}{log.targetId ? ` · ${log.targetId.slice(0, 12)}` : ''}</td>
                  <td>{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={<FileClock size={26} />} title="No audit entries found">
          Sensitive administrator actions such as role changes, moderation decisions and settings updates will be logged here.
        </EmptyState>
      )}
    </div>
  );
}
