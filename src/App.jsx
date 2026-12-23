import React, { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Outlet, useLocation, useParams } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import WhatsAppButton from './components/WhatsAppButton'
import ScrollToTop from './components/ScrollToTop'
import AnalyticsManager from './components/AnalyticsManager'
import CookieBanner from './components/CookieBanner'
import HomePage from './pages/HomePage'
import ShopCategoryPage from './pages/ShopCategoryPage'
import ProductDetailPage from './pages/ProductDetailPage'
import { isCountryOrLocaleRoute } from './config/locales'
import { CartProvider } from './context/CartContext'
import { LocationProvider } from './context/LocationContext'
import { pingSupabaseKeepAlive } from './utils/supabase'

// Lazy-loaded routes so initial storefront payload stays fast
const AboutPage = lazy(() => import('./pages/AboutPage'))
const ShopPage = lazy(() => import('./pages/ShopPage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))
const CartPage = lazy(() => import('./pages/CartPage'))
const ShippingPage = lazy(() => import('./pages/ShippingPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const InvoicePage = lazy(() => import('./pages/InvoicePage'))
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'))
const TermsPage = lazy(() => import('./pages/TermsPage'))
const ThankYouPage = lazy(() => import('./pages/ThankYouPage'))
import { AdminDataProvider } from './admin/AdminDataContext'
import { AdminAuthProvider, AdminAuthGuard } from './admin/AdminAuthGuard'
const AdminLayout = lazy(() => import('./admin/AdminLayout'))
const LoginPage = lazy(() => import('./admin/pages/LoginPage'))
const DashboardPage = lazy(() => import('./admin/pages/DashboardPage'))
const ProductsPage = lazy(() => import('./admin/pages/ProductsPage'))
const CategoriesPage = lazy(() => import('./admin/pages/CategoriesPage'))
const OrdersPage = lazy(() => import('./admin/pages/OrdersPage'))
const ReviewsPage = lazy(() => import('./admin/pages/ReviewsPage'))
const DealsPage = lazy(() => import('./admin/pages/DealsPage'))
const MarqueePage = lazy(() => import('./admin/pages/MarqueePage'))
const PaymentsPage = lazy(() => import('./admin/pages/PaymentsPage'))
const MediaPage = lazy(() => import('./admin/pages/MediaPage'))
const SettingsPage = lazy(() => import('./admin/pages/SettingsPage'))
const SeoAnalyticsPage = lazy(() => import('./admin/pages/SeoAnalyticsPage'))

class GlobalErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error('[Global Storefront Error Caught]:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#FFF9F5',
          padding: '24px',
          fontFamily: 'serif',
          textAlign: 'center'
        }}>
          <div style={{
            maxWidth: '500px',
            width: '100%',
            background: '#FFFFFF',
            border: '1px solid #EADBDD',
            borderRadius: '20px',
            padding: '40px 28px',
            boxShadow: '0 10px 40px rgba(166, 35, 65, 0.08)'
          }}>
            <img
              src="/logo.png"
              alt="The Paper Story"
              style={{ width: '64px', height: '64px', margin: '0 auto 16px', display: 'block', borderRadius: '50%' }}
            />
            <h1 style={{ fontSize: '24px', color: '#2B1B1F', margin: '0 0 10px', fontWeight: '700' }}>
              The Paper Story
            </h1>
            <p style={{ fontSize: '14px', color: '#7A6A6E', margin: '0 0 24px', lineHeight: '1.6', fontFamily: 'sans-serif' }}>
              We are updating our luxury stationery collection. Please tap below to refresh the page.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              style={{
                backgroundColor: '#A62341',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '9999px',
                padding: '12px 28px',
                fontWeight: '600',
                fontSize: '14px',
                cursor: 'pointer',
                fontFamily: 'sans-serif'
              }}
            >
              ↻ Refresh Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

class AdminRootErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error('[Admin Root Crash Caught]:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#FFF9F5',
          padding: '24px',
          fontFamily: 'system-ui, -apple-system, sans-serif'
        }}>
          <div style={{
            maxWidth: '460px',
            width: '100%',
            background: '#FFFFFF',
            border: '1px solid #EADBDD',
            borderRadius: '16px',
            padding: '36px 28px',
            textAlign: 'center',
            boxShadow: '0 8px 30px rgba(166, 35, 65, 0.08)'
          }}>
            <div style={{ fontSize: '42px', marginBottom: '14px' }}>⚠️</div>
            <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#2B1B1F', margin: '0 0 8px' }}>
              Admin Panel Render Error
            </h2>
            <p style={{ fontSize: '13px', color: '#7A6A6E', margin: '0 0 24px', lineHeight: '1.5' }}>
              {this.state.error?.message || 'An unexpected rendering error occurred in the management portal.'}
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  window.location.reload();
                }}
                style={{
                  backgroundColor: '#A62341',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '10px 18px',
                  fontWeight: '600',
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                ↻ Reload Admin
              </button>
              <a
                href="/"
                style={{
                  display: 'inline-block',
                  backgroundColor: '#F7EFF1',
                  color: '#4B3B3F',
                  borderRadius: '8px',
                  padding: '10px 18px',
                  fontWeight: '600',
                  fontSize: '13px',
                  textDecoration: 'none'
                }}
              >
                Storefront
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function LocaleRouteGuard() {
  const { country } = useParams()
  if (!isCountryOrLocaleRoute(country)) {
    return <NotFoundPage />
  }
  return <Outlet />
}

function AppContent() {
  const location = useLocation()
  const isAdminRoute = location.pathname.startsWith('/admin')

  // Automatic Supabase keepalive ping deferred so initial paint never waits
  useEffect(() => {
    const timer = setTimeout(() => {
      pingSupabaseKeepAlive()
    }, 1500)
    return () => clearTimeout(timer)
  }, [])

  if (isAdminRoute) {
    return (
      <AdminRootErrorBoundary>
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-paperstory-cream text-paperstory-maroon font-serif">Loading Admin Portal...</div>}>
          <Routes>
            <Route path="/admin/login" element={<LoginPage />} />
            <Route
              path="/admin"
              element={
                <AdminAuthGuard>
                  <AdminLayout />
                </AdminAuthGuard>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="seo" element={<SeoAnalyticsPage />} />
              <Route path="products" element={<ProductsPage />} />
              <Route path="categories" element={<CategoriesPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="reviews" element={<ReviewsPage />} />
              <Route path="deals" element={<DealsPage />} />
              <Route path="marquee" element={<MarqueePage />} />
              <Route path="payments" element={<PaymentsPage />} />
              <Route path="media" element={<MediaPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Routes>
        </Suspense>
      </AdminRootErrorBoundary>
    )
  }

  return (
    <>
      <AnalyticsManager />
      <Navbar />
      <main>
        <Suspense fallback={<div className="min-h-[60vh] bg-paperstory-cream flex items-center justify-center"><div className="w-8 h-8 rounded-full border-2 border-paperstory-maroon/20 border-t-paperstory-maroon animate-spin" /></div>}>
          <Routes>
          {/* Base routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/shop/:category/:subcategory/:type" element={<ShopCategoryPage />} />
          <Route path="/shop/:category/:subcategory" element={<ShopCategoryPage />} />
          <Route path="/shop/:category" element={<ShopCategoryPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/shipping" element={<ShippingPage />} />
          <Route path="/invoice" element={<InvoicePage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/thank-you" element={<ThankYouPage />} />
          <Route path="/product/:code" element={<ProductDetailPage />} />
          <Route path="/p/:code" element={<ProductDetailPage />} />
          <Route path="/design/:code" element={<ProductDetailPage />} />

          {/* Regional / Country SEO routes guarded so unknown URLs render custom 404 */}
          <Route path="/:country" element={<LocaleRouteGuard />}>
            <Route index element={<HomePage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="shop" element={<ShopPage />} />
            <Route path="shop/:category/:subcategory/:type" element={<ShopCategoryPage />} />
            <Route path="shop/:category/:subcategory" element={<ShopCategoryPage />} />
            <Route path="shop/:category" element={<ShopCategoryPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="shipping" element={<ShippingPage />} />
            <Route path="invoice" element={<InvoicePage />} />
            <Route path="privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="terms" element={<TermsPage />} />
            <Route path="thank-you" element={<ThankYouPage />} />
            <Route path="product/:code" element={<ProductDetailPage />} />
            <Route path="p/:code" element={<ProductDetailPage />} />
            <Route path="design/:code" element={<ProductDetailPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Custom 404 page (noindex) for any unrecognized route */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </Suspense>
      </main>
      <Footer />
      <CookieBanner />
      <WhatsAppButton />
    </>
  )
}

export default function App() {
  return (
    <GlobalErrorBoundary>
      <BrowserRouter>
        <AdminAuthProvider>
          <AdminDataProvider>
            <LocationProvider>
              <CartProvider>
                <ScrollToTop />
                <AppContent />
              </CartProvider>
            </LocationProvider>
          </AdminDataProvider>
        </AdminAuthProvider>
      </BrowserRouter>
    </GlobalErrorBoundary>
  )
}
