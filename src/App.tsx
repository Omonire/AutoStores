import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from './context';
import Header from './components/Header';
import Footer from './components/Footer';
import Onboarding from './components/Onboarding';
import Home from './pages/Home';
import Explore, { CategoryRedirect } from './pages/Explore';
import Categories from './pages/Categories';
import ProductDetail from './pages/ProductDetail';
import { StoreDetail, Stores } from './pages/Stores';
import { ForgotPassword, Login, Register, ResetPassword } from './pages/Auth';
import Account from './pages/Account';
import { About, Contact, Help, Privacy, Terms } from './pages/Static';
import SellerLayout from './pages/seller/SellerLayout';
import SellerOverview from './pages/seller/Overview';
import SellerProducts from './pages/seller/Products';
import ProductEditor from './pages/seller/ProductEditor';
import SellerEnquiries from './pages/seller/Enquiries';
import StoreManagement from './pages/seller/StoreManagement';
import SellerPromotions from './pages/seller/Promotions';
import SellerFinance from './pages/seller/Finance';
import SellerInsights from './pages/seller/Insights';
import AdminLayout from './pages/admin/AdminLayout';
import { AdminCategories, AdminOverview, AdminProducts, AdminUsers } from './pages/admin/AdminCore';
import { AdminAds, AdminPromotions, AdminReports, AdminSubscriptions } from './pages/admin/AdminCommerce';
import { AdminAudit, AdminMessages, AdminSettings } from './pages/admin/AdminSystem';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function Toasts() {
  const { toasts, dismissToast } = useApp();
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : toast.type === 'error' ? <AlertCircle size={18} /> : <Info size={18} />}
          <span>{toast.message}</span>
          <button type="button" onClick={() => dismissToast(toast.id)} aria-label="Dismiss notification"><X size={15} /></button>
        </div>
      ))}
    </div>
  );
}

function NotFound() {
  return (
    <div className="container page-pad">
      <div className="access-card card">
        <span className="eyebrow">404</span>
        <h1>We could not find that page</h1>
        <p>The link may be broken, or the listing may have been removed.</p>
        <div className="inline-actions">
          <Link to="/" className="btn btn-primary"><ArrowLeft size={16} /> Back to home</Link>
          <Link to="/explore" className="btn btn-secondary">Explore products</Link>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="app">
      <ScrollToTop />
      <Header />
      <main className="site-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/category/:slug" element={<CategoryRedirect />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/stores" element={<Stores />} />
          <Route path="/store/:key" element={<StoreDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/account" element={<Account />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/help" element={<Help />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />

          <Route path="/seller" element={<SellerLayout />}>
            <Route index element={<SellerOverview />} />
            <Route path="products" element={<SellerProducts />} />
            <Route path="products/new" element={<ProductEditor />} />
            <Route path="products/:id/edit" element={<ProductEditor />} />
            <Route path="enquiries" element={<SellerEnquiries />} />
            <Route path="store" element={<StoreManagement />} />
            <Route path="promotions" element={<SellerPromotions />} />
            <Route path="finance" element={<SellerFinance />} />
            <Route path="insights" element={<SellerInsights />} />
          </Route>

          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="ads" element={<AdminAds />} />
            <Route path="promotions" element={<AdminPromotions />} />
            <Route path="subscriptions" element={<AdminSubscriptions />} />
            <Route path="messages" element={<AdminMessages />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="audit" element={<AdminAudit />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <Onboarding />
      <Toasts />
    </div>
  );
}
