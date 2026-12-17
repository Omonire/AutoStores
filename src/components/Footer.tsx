import { Link } from 'react-router-dom';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../context';

export default function Footer() {
  const { settings, startOnboarding } = useApp();
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link to="/" className="brand brand-light">
            <span className="brand-mark">A</span>
            <span className="brand-copy">
              <span className="brand-name">AutoStore</span>
              <span className="brand-tag">Discover. Connect. Trade.</span>
            </span>
          </Link>
          <p>
            A modern multi-vendor marketplace for buyers, students, independent sellers and businesses.
            Find what you need. Sell what you have.
          </p>
          <button type="button" className="footer-tour" onClick={startOnboarding}>
            <Sparkles size={15} /> Take the AutoStore tour
          </button>
        </div>
        <div className="footer-col">
          <h3>Marketplace</h3>
          <Link to="/explore">Explore products</Link>
          <Link to="/categories">Categories</Link>
          <Link to="/stores">Seller stores</Link>
          <Link to="/register?role=seller">Start selling</Link>
        </div>
        <div className="footer-col">
          <h3>Support</h3>
          <Link to="/help">Help Centre</Link>
          <Link to="/contact">Contact us</Link>
          <Link to="/about">About AutoStore</Link>
          <Link to="/help#safety">Buying safely</Link>
        </div>
        <div className="footer-col">
          <h3>Legal</h3>
          <Link to="/terms">Terms of use</Link>
          <Link to="/privacy">Privacy policy</Link>
          <Link to="/help#sellers">Seller guide</Link>
          <span className="footer-support">{settings.support_email}</span>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} AutoStore. All rights reserved.</span>
        <span className="footer-note">
          <ShieldCheck size={15} /> Payments and delivery are arranged directly between buyers and sellers.
        </span>
      </div>
    </footer>
  );
}
