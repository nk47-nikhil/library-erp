import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ShieldAlert } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppLayout from './components/AppLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CatalogPage from './pages/CatalogPage';
import LibrariesPage from './pages/LibrariesPage';
import MembersPage from './pages/MembersPage';
import CirculationPage from './pages/CirculationPage';
import ResourcesPage from './pages/ResourcesPage';
import ReportsPage from './pages/ReportsPage';
import LandingPage from './pages/LandingPage';
import AcquisitionsPage from './pages/AcquisitionsPage';
import SignupPage from './pages/SignupPage';
import BillingPage from './pages/BillingPage';
import PlansPage from './pages/PlansPage';

const queryClient = new QueryClient();

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-indigo-100 bg-white p-8 text-center shadow-sm shadow-brand-950/5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-slate-900">403 — Access Denied</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          You don&apos;t have permission to view this page.
        </p>
        <Link
          to="/dashboard"
          className="mt-5 inline-flex items-center justify-center rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }
  return children;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route
                path="/libraries"
                element={
                  <ProtectedRoute roles={['super_admin']}>
                    <LibrariesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/plans"
                element={
                  <ProtectedRoute roles={['super_admin']}>
                    <PlansPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/catalog"
                element={
                  <ProtectedRoute roles={['admin', 'librarian', 'faculty', 'student']}>
                    <CatalogPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/circulation"
                element={
                  <ProtectedRoute roles={['admin', 'librarian']}>
                    <CirculationPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/members"
                element={
                  <ProtectedRoute roles={['admin', 'librarian']}>
                    <MembersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/resources"
                element={
                  <ProtectedRoute roles={['admin', 'librarian', 'faculty', 'student']}>
                    <ResourcesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/acquisitions"
                element={
                  <ProtectedRoute roles={['admin', 'librarian']}>
                    <AcquisitionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute roles={['admin', 'librarian']}>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/billing"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <BillingPage />
                  </ProtectedRoute>
                }
              />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
