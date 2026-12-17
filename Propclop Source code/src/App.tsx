import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { AppShell } from './components/Layout/AppShell';
import { LandingPage } from './pages/LandingPage';

const RELOAD_FLAG = 'propclop:chunk-reload';

function page<K extends string>(loader: () => Promise<Record<K, React.ComponentType<any>>>, name: K) {
  return lazy(() =>
    loader()
      .then((m) => {
        try { sessionStorage.removeItem(RELOAD_FLAG); } catch { /* storage unavailable */ }
        return { default: m[name] };
      })
      .catch((err) => {
        let alreadyRetried = true;
        try {
          alreadyRetried = sessionStorage.getItem(RELOAD_FLAG) === '1';
          if (!alreadyRetried) sessionStorage.setItem(RELOAD_FLAG, '1');
        } catch { /* storage unavailable: don't risk a reload loop */ }
        if (!alreadyRetried) {
          window.location.reload();
          return new Promise<never>(() => {}); // keep showing the loader until the reload happens
        }
        throw err;
      })
  );
}

const NotFoundPage = page(() => import('./pages/NotFoundPage'), 'NotFoundPage');
const PrivacyPage = page(() => import('./pages/LegalPages'), 'PrivacyPage');
const TermsPage = page(() => import('./pages/LegalPages'), 'TermsPage');

const PricingPage = page(() => import('./pages/PricingPage'), 'PricingPage');
const LoginPage = page(() => import('./pages/LoginPage'), 'LoginPage');
const SignupPage = page(() => import('./pages/SignupPage'), 'SignupPage');
const SearchPage = page(() => import('./pages/SearchPage'), 'SearchPage');
const PropertyDetailPage = page(() => import('./pages/PropertyDetailPage'), 'PropertyDetailPage');
const AgentProfilePage = page(() => import('./pages/AgentProfilePage'), 'AgentProfilePage');
const OwnerDashboardPage = page(() => import('./pages/OwnerDashboardPage'), 'OwnerDashboardPage');
const BuyerSavedPage = page(() => import('./pages/BuyerSavedPage'), 'BuyerSavedPage');
const DashboardPage = page(() => import('./pages/DashboardPage'), 'DashboardPage');
const ContactsPage = page(() => import('./pages/ContactsPage'), 'ContactsPage');
const DealsPage = page(() => import('./pages/DealsPage'), 'DealsPage');
const FinancePage = page(() => import('./pages/FinancePage'), 'FinancePage');
const PropertiesPage = page(() => import('./pages/PropertiesPage'), 'PropertiesPage');
const TeamPage = page(() => import('./pages/TeamPage'), 'TeamPage');
const MarketPage = page(() => import('./pages/MarketPage'), 'MarketPage');
const FinancingPage = page(() => import('./pages/FinancingPage'), 'FinancingPage');
const ReportsPage = page(() => import('./pages/ReportsPage'), 'ReportsPage');
const AdminDashboardPage = page(() => import('./pages/admin/AdminDashboardPage'), 'AdminDashboardPage');
const AdminListingsQueuePage = page(() => import('./pages/admin/AdminListingsQueuePage'), 'AdminListingsQueuePage');
const AdminLeadsInboxPage = page(() => import('./pages/admin/AdminLeadsInboxPage'), 'AdminLeadsInboxPage');
const AdminUsersPage = page(() => import('./pages/admin/AdminUsersPage'), 'AdminUsersPage');

function Loading() {
  return <div className="min-h-screen flex items-center justify-center text-gray-400">Loading...</div>;
}

// Broker-only CRM routes: wrong role bounces to their own home instead of the broker shell.
function BrokerRoute({ children }: { children: React.ReactNode }) {
  const { session, profile, loading } = useAuth();
  if (loading) return <Loading />;
  if (!session) return <Navigate to="/login" replace />;
  if (profile && profile.role !== 'broker') return <Navigate to="/" replace />;
  return <AppShell>{children}</AppShell>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { session, profile, loading } = useAuth();
  if (loading) return <Loading />;
  if (!session) return <Navigate to="/login" replace />;
  if (profile && profile.role !== 'admin') return <Navigate to="/" replace />;
  return <>{children}</>;
}

function DashboardRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/${search}`} replace />;
}

function HomeRoute() {
  const { session, profile, loading } = useAuth();
  if (loading) return <Loading />;
  if (!session) return <LandingPage />;
  if (!profile) return <Loading />;
  if (profile.role === 'admin') return <AdminDashboardPage />;
  if (profile.role === 'owner') return <OwnerDashboardPage />;
  if (profile.role === 'buyer') return <BuyerSavedPage />;
  return <AppShell><DashboardPage /></AppShell>;
}

export default function App() {
  return (
    <>
    {/* First thing a keyboard user tabs to: jump past the header to the page's main content. */}
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:bg-white focus:text-gray-900 focus:px-4 focus:py-2 focus:rounded-md focus:shadow-lg focus:text-sm focus:font-semibold"
    >
      Skip to content
    </a>
    <Suspense fallback={<Loading />}>
    <Routes>
      <Route path="/" element={<HomeRoute />} />
      <Route path="/pricing" element={<PricingPage />} />
      {/* Old payment links pointed at /dashboard; keep them working. */}
      <Route path="/dashboard" element={<DashboardRedirect />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/search" element={<SearchPage />} />
      <Route path="/listing/:id" element={<PropertyDetailPage />} />
      <Route path="/agent/:id" element={<AgentProfilePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/contacts" element={<BrokerRoute><ContactsPage /></BrokerRoute>} />
      <Route path="/deals" element={<BrokerRoute><DealsPage /></BrokerRoute>} />
      <Route path="/finance" element={<BrokerRoute><FinancePage /></BrokerRoute>} />
      <Route path="/properties" element={<BrokerRoute><PropertiesPage /></BrokerRoute>} />
      <Route path="/team" element={<BrokerRoute><TeamPage /></BrokerRoute>} />
      <Route path="/market" element={<BrokerRoute><MarketPage /></BrokerRoute>} />
      <Route path="/financing" element={<BrokerRoute><FinancingPage /></BrokerRoute>} />
      <Route path="/reports" element={<BrokerRoute><ReportsPage /></BrokerRoute>} />
      <Route path="/admin/listings" element={<AdminRoute><AdminListingsQueuePage /></AdminRoute>} />
      <Route path="/admin/leads" element={<AdminRoute><AdminLeadsInboxPage /></AdminRoute>} />
      <Route path="/admin/users" element={<AdminRoute><AdminUsersPage /></AdminRoute>} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </Suspense>
    </>
  );
}
