import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, ChevronDown, Mail, MessageCircle, ShieldCheck, Sparkles, Store, Users } from 'lucide-react';
import { useApp } from '../context';
import { api } from '../lib/api';
import { ErrorNotice, InfoNotice } from '../components/UI';

function StaticHero({
  eyebrow,
  title,
  intro,
  icon,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  icon?: ReactNode;
}) {
  return (
    <section className="static-hero">
      <div className="container static-hero-inner">
        {icon ? <span className="static-hero-icon">{icon}</span> : null}
        <span className="eyebrow eyebrow-gold">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{intro}</p>
      </div>
    </section>
  );
}

export function About() {
  return (
    <div className="static-page">
      <StaticHero
        eyebrow="About AutoStore"
        title="A simpler way to sell what you have and find what you need."
        intro="AutoStore is a modern multi-vendor marketplace that connects buyers with individual sellers, students, small businesses and established stores."
        icon={<Sparkles size={26} />}
      />
      <div className="container static-content">
        <div className="value-grid">
          <article className="value-card">
            <span className="value-icon"><Users size={22} /></span>
            <h2>Our vision</h2>
            <p>Build an accessible, reliable and modern marketplace that makes buying and selling easier for individuals and businesses.</p>
          </article>
          <article className="value-card">
            <span className="value-icon"><Store size={22} /></span>
            <h2>Our mission</h2>
            <p>Give sellers useful tools to showcase products and reach customers, while helping buyers discover what they need and connect with sellers.</p>
          </article>
          <article className="value-card">
            <span className="value-icon"><ShieldCheck size={22} /></span>
            <h2>Our promise</h2>
            <p>Keep basic access free and useful, label paid placements clearly and protect private seller and buyer information.</p>
          </article>
        </div>

        <section className="prose-section">
          <h2>Who AutoStore is for</h2>
          <div className="audience-grid">
            <div><h3>Buyers</h3><p>People who want to discover, compare and buy products from sellers they can contact directly.</p></div>
            <div><h3>Individual sellers</h3><p>Students, independent vendors and individuals who want a simple storefront and useful listing tools.</p></div>
            <div><h3>Businesses</h3><p>Small businesses, retailers and established stores that want more visibility and straightforward promotion options.</p></div>
            <div><h3>Administrators</h3><p>Authorised team members who keep the marketplace safe, useful and fair for everyone.</p></div>
          </div>
        </section>

        <section className="prose-section two-col-prose">
          <div>
            <h2>How the marketplace works</h2>
            <p>
              AutoStore focuses on product discovery and seller connection. A seller creates a listing with clear product
              information. A buyer searches, compares options and opens the product page. The buyer contacts the seller
              directly, and both parties arrange payment and delivery or collection together.
            </p>
            <p>
              Because payment happens outside AutoStore, the platform cannot automatically verify every completed sale.
              We make that clear and give sellers simple tools to record completed sales for their own reporting.
            </p>
          </div>
          <div>
            <h2>How AutoStore is funded</h2>
            <p>
              Basic marketplace access stays free for buyers and sellers. Proposed revenue comes from clearly labelled
              advertising, optional promoted listings and Premium seller tools such as AI Insights. Paid promotion never
              bypasses moderation.
            </p>
            <p>
              Exact subscription prices and advertising packages are still being tested. Preview upgrades in this build
              do not charge money.
            </p>
          </div>
        </section>

        <section className="prose-section">
          <h2>Building in phases</h2>
          <div className="roadmap-grid">
            {[
              ['Foundation', 'Brand system, accounts, roles and security.'],
              ['Marketplace', 'Home, categories, product pages, search and seller stores.'],
              ['Seller tools', 'Dashboard, product uploads, editing and basic statistics.'],
              ['Administration', 'Users, listings, categories, reports and moderation.'],
              ['Monetization', 'Ads, promoted listings and subscription management.'],
              ['AI Insights', 'Financial records, performance analysis and recommendations.'],
            ].map(([title, copy], index) => (
              <div key={title} className="roadmap-card">
                <span className="roadmap-num">Phase {index + 1}</span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="cta-panel">
          <div>
            <h2>Ready to explore?</h2>
            <p>Browse the marketplace or open a free storefront today.</p>
          </div>
          <div className="inline-actions">
            <Link to="/explore" className="btn btn-primary">Explore products</Link>
            <Link to="/register?role=seller" className="btn btn-secondary">Start selling</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Contact() {
  const { user, settings, toast } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await api<{ message: string }>('/api/contact', {
        method: 'POST',
        json: { name, email, subject, message },
      });
      setSent(result.message);
      setSubject('');
      setMessage('');
      toast('success', result.message);
    } catch (err: any) {
      setError(err.message || 'Could not send your message.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="static-page">
      <StaticHero
        eyebrow="Contact"
        title="Talk to the AutoStore team"
        intro="Questions about buying, selling, safety or a listing? Send a message and we will point you in the right direction."
        icon={<MessageCircle size={26} />}
      />
      <div className="container static-content contact-layout">
        <section className="card panel contact-form-card">
          <h2>Send a message</h2>
          {sent ? <InfoNotice>{sent}</InfoNotice> : null}
          <form className="stack-form" onSubmit={submit}>
            <div className="form-grid two">
              <div className="field">
                <label htmlFor="contact-name">Your name</label>
                <input id="contact-name" className="input" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={80} />
              </div>
              <div className="field">
                <label htmlFor="contact-email">Email address</label>
                <input id="contact-email" className="input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
              </div>
            </div>
            <div className="field">
              <label htmlFor="contact-subject">Subject</label>
              <input id="contact-subject" className="input" value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="How can we help?" required minLength={3} maxLength={120} />
            </div>
            <div className="field">
              <label htmlFor="contact-message">Message</label>
              <textarea id="contact-message" className="textarea" rows={6} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Share as much detail as you can." required minLength={10} maxLength={3000} />
            </div>
            <ErrorNotice message={error} />
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading ? 'Sending…' : 'Send message'} {loading ? null : <ArrowRight size={17} />}
            </button>
          </form>
        </section>
        <aside className="contact-aside">
          <div className="card contact-info-card">
            <span className="value-icon"><Mail size={21} /></span>
            <h3>Email support</h3>
            <p>Prefer email? Reach us at <a href={`mailto:${settings.support_email}`}>{settings.support_email}</a>.</p>
          </div>
          <div className="card contact-info-card">
            <span className="value-icon"><ShieldCheck size={21} /></span>
            <h3>Report a listing</h3>
            <p>Open any product page and choose <strong>Report this listing</strong>. Reports go straight to the moderation queue.</p>
          </div>
          <div className="card contact-info-card">
            <span className="value-icon"><BookOpen size={21} /></span>
            <h3>Find a quick answer</h3>
            <p>Browse the <Link to="/help">Help Centre</Link> for buying, selling and Premium questions.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

const FAQS = [
  {
    section: 'buyers',
    q: 'How do I buy a product on AutoStore?',
    a: 'Find a product in Explore, open the listing and choose Contact seller. Send an enquiry to the seller, then agree directly on price, payment and delivery or collection. AutoStore does not process payments.',
  },
  {
    section: 'buyers',
    q: 'Is it safe to pay outside AutoStore?',
    a: 'Meet in a safe public place where possible, inspect the item before paying and avoid sending money upfront to someone you do not know. Treat unusually low prices and urgent payment requests as warning signs.',
  },
  {
    section: 'buyers',
    q: 'How do I report a product or account?',
    a: 'Sign in, open the product page and choose Report this listing. Give a reason and any helpful details. The moderation team reviews reports and can remove listings or suspend accounts.',
  },
  {
    section: 'sellers',
    q: 'Does it cost anything to sell?',
    a: 'No. The Free seller plan includes a storefront, product uploads and management, buyer enquiries and basic listing statistics. Optional promotions and Premium tools are preview upgrades in this build and do not charge money.',
  },
  {
    section: 'sellers',
    q: 'How do I add a product?',
    a: 'Open Seller hub, go to My Products and choose Add product. Add a clear name, description, price, category, condition, location, availability and up to six images.',
  },
  {
    section: 'sellers',
    q: 'What happens when a listing is marked as sold?',
    a: 'A sold listing stays in your dashboard but is hidden from public discovery. You can mark it active again later, or remove it permanently.',
  },
  {
    section: 'premium',
    q: 'What is included in Premium AI Insights?',
    a: 'Premium gives you sales and financial analysis, period comparisons, product performance highlights, category trends and plain-language recommendations. You record completed sales and expenses yourself, and AutoStore calculates Estimated Profit = Recorded Revenue − Product Costs − Other Expenses.',
  },
  {
    section: 'premium',
    q: 'Are views and enquiries counted as sales?',
    a: 'No. Views and enquiries are interest signals only. Only seller-entered completed sales count toward recorded revenue and profit estimates.',
  },
  {
    section: 'premium',
    q: 'Who can see my financial records?',
    a: 'Only you can see your own sales and expense records in the seller dashboard. Administrators can see subscription and promotion records, but seller financial entries are private to the seller.',
  },
];

export function Help() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="static-page">
      <StaticHero
        eyebrow="Help Centre"
        title="Answers for buying, selling and growing"
        intro="Find quick guidance about enquiries, storefronts, safety, promotions and Premium AI Insights."
        icon={<BookOpen size={26} />}
      />
      <div className="container static-content">
        <div className="help-anchor-row">
          <a href="#buyers" className="chip">For buyers</a>
          <a href="#sellers" className="chip">For sellers</a>
          <a href="#premium" className="chip">Premium & AI Insights</a>
          <a href="#safety" className="chip">Safety</a>
        </div>

        <div className="help-layout">
          <main className="faq-list">
            <h2 id="buyers">Buying on AutoStore</h2>
            {FAQS.filter((faq) => faq.section === 'buyers').map((faq, index) => {
              const key = index;
              return (
                <div key={faq.q} className={`faq-item${open === key ? ' open' : ''}`}>
                  <button type="button" className="faq-question" onClick={() => setOpen(open === key ? null : key)} aria-expanded={open === key}>
                    <span>{faq.q}</span>
                    <ChevronDown size={18} />
                  </button>
                  {open === key ? <div className="faq-answer"><p>{faq.a}</p></div> : null}
                </div>
              );
            })}

            <h2 id="sellers">Selling on AutoStore</h2>
            {FAQS.filter((faq) => faq.section === 'sellers').map((faq, index) => {
              const key = index + 10;
              return (
                <div key={faq.q} className={`faq-item${open === key ? ' open' : ''}`}>
                  <button type="button" className="faq-question" onClick={() => setOpen(open === key ? null : key)} aria-expanded={open === key}>
                    <span>{faq.q}</span>
                    <ChevronDown size={18} />
                  </button>
                  {open === key ? <div className="faq-answer"><p>{faq.a}</p></div> : null}
                </div>
              );
            })}

            <h2 id="premium">Premium & AI Insights</h2>
            {FAQS.filter((faq) => faq.section === 'premium').map((faq, index) => {
              const key = index + 20;
              return (
                <div key={faq.q} className={`faq-item${open === key ? ' open' : ''}`}>
                  <button type="button" className="faq-question" onClick={() => setOpen(open === key ? null : key)} aria-expanded={open === key}>
                    <span>{faq.q}</span>
                    <ChevronDown size={18} />
                  </button>
                  {open === key ? <div className="faq-answer"><p>{faq.a}</p></div> : null}
                </div>
              );
            })}
          </main>

          <aside className="help-aside">
            <div className="card help-safety" id="safety">
              <span className="value-icon"><ShieldCheck size={22} /></span>
              <h3>Safety guidance</h3>
              <ul>
                <li>Meet in a public place when you can.</li>
                <li>Inspect the item before paying.</li>
                <li>Never share passwords or bank codes.</li>
                <li>Be cautious of urgent payment requests.</li>
                <li>Report suspicious listings to moderation.</li>
              </ul>
            </div>
            <div className="card help-contact">
              <h3>Still need help?</h3>
              <p>Send a message to the AutoStore team and we will get back to you.</p>
              <Link to="/contact" className="btn btn-primary btn-sm">Contact support <ArrowRight size={15} /></Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function LegalLayout({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro: string; children: ReactNode }) {
  return (
    <div className="static-page">
      <StaticHero eyebrow={eyebrow} title={title} intro={intro} icon={<ShieldCheck size={26} />} />
      <div className="container static-content legal-layout">
        <article className="prose">{children}</article>
        <aside className="legal-aside card">
          <h3>Questions about this policy?</h3>
          <p>Contact the AutoStore team for clarification.</p>
          <Link to="/contact" className="btn btn-secondary btn-sm">Contact us</Link>
        </aside>
      </div>
    </div>
  );
}

export function Terms() {
  return (
    <LegalLayout
      eyebrow="Legal"
      title="Terms of use"
      intro="These preliminary terms explain how AutoStore works as a product-discovery and seller-connection marketplace."
    >
      <p className="legal-updated">Preview document · Last updated December 2026</p>
      <h2>1. What AutoStore does</h2>
      <p>
        AutoStore lets sellers create storefronts and publish product listings, and lets buyers search, compare and
        contact sellers. AutoStore does not take part in the transaction between a buyer and a seller. Payment, delivery
        and collection are arranged directly between those parties.
      </p>
      <h2>2. Accounts</h2>
      <p>
        You must give accurate registration details and keep your password private. You are responsible for activity under
        your account. Seller accounts must provide truthful product descriptions, clear pricing and accurate availability.
      </p>
      <h2>3. Listings and content</h2>
      <p>
        Listings must not be misleading, illegal, unsafe or offensive. AutoStore may review, pause or remove any listing,
        including paid or promoted listings, when it breaks these terms or our moderation standards. Paid promotion never
        exempts a listing from moderation.
      </p>
      <h2>4. No platform checkout</h2>
      <p>
        The initial release does not process buyer payments, hold funds, provide escrow or track deliveries. AutoStore
        cannot automatically verify that a sale took place. Sellers may record completed sales manually, and any profit
        figures are estimates based on seller-entered records.
      </p>
      <h2>5. Advertising and promotions</h2>
      <p>
        Sponsored listings and advertisements are labelled. Advertisers receive campaign performance statistics such as
        impressions and clicks, not private buyer information. AutoStore does not sell private user data to advertisers.
      </p>
      <h2>6. Safety and disputes</h2>
      <p>
        Buyers should inspect products and meet sellers in safe public places where possible. Disputes about payment,
        product quality, delivery or returns are between the buyer and seller. Report suspicious listings or accounts
        through the report option so the moderation team can review them.
      </p>
      <h2>7. Changes</h2>
      <p>
        This is a preliminary builder preview. Features, pricing, packages and these terms may change as the platform is
        tested and refined.
      </p>
    </LegalLayout>
  );
}

export function Privacy() {
  return (
    <LegalLayout
      eyebrow="Legal"
      title="Privacy policy"
      intro="How AutoStore approaches personal information, private seller records and advertising data."
    >
      <p className="legal-updated">Preview document · Last updated December 2026</p>
      <h2>1. Information we collect</h2>
      <p>
        Account details include your name, email address, account role and plan. Sellers provide store information and
        listing content. Buyers and visitors may send enquiries, reports and support messages. Images you upload are stored
        as product or store media.
      </p>
      <h2>2. How information is used</h2>
      <p>
        Information is used to run accounts and storefronts, show listings, deliver buyer enquiries to sellers, respond to
        support requests, moderate reports, measure ad performance and protect the marketplace from abuse.
      </p>
      <h2>3. Seller financial records</h2>
      <p>
        Sales records, product costs and expenses entered by a seller are private to that seller. They are used to
        calculate estimates and AI Insights for that seller only. They are not shown to buyers or advertisers.
      </p>
      <h2>4. Advertising and analytics</h2>
      <p>
        Advertisers receive aggregated campaign statistics such as impressions and clicks. They do not receive private
        buyer information. Sponsored content is clearly labelled.
      </p>
      <h2>5. Security</h2>
      <p>
        Passwords are stored as salted hashes. Sessions use secure, HTTP-only cookies. Access to seller and administrator
        features is role-based. Sensitive administrative actions are logged for accountability.
      </p>
      <h2>6. Data choices</h2>
      <p>
        You can update your name, email and password in Account settings. You can pause or remove listings from your seller
        dashboard. For privacy questions or account concerns, contact the AutoStore team.
      </p>
      <h2>7. Preview notice</h2>
      <p>
        AutoStore is a preliminary build. Email delivery for password recovery is not connected in preview mode, so demo
        reset links are shown on screen. Real email, payment and analytics providers are decisions still to be finalised.
      </p>
    </LegalLayout>
  );
}
