import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { LanguageProvider } from './context/LanguageContext';
import Layout from './components/layout/Layout';
import SiteSeo from './components/SiteSeo';
import KevChat from './components/KevChat';
import FloatingScrollNavigation from './components/layout/FloatingScrollNavigation';

import Dashboard  from './pages/Dashboard';
import Companies  from './pages/Companies';
import Projects   from './pages/Projects';
import Employees  from './pages/Employees';
import WorkEntry  from './pages/WorkEntry';
import Reports    from './pages/Reports';
import Login      from './pages/Login';
import { EMPLOYEE_LOGIN_URL } from './lib/roleSignIn';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Settings   from './pages/Settings';
import Feedback   from './pages/Feedback';
import Home       from './pages/Home';
import PublicSiteLayout from './components/layout/PublicSiteLayout';
import { AboutPage, ContactPage, ProjectsPage, PublicDetailPage, ServicesPage } from './pages/PublicPages';

const EmployeeSetup = lazy(() => import('./pages/EmployeePortal').then(page => ({ default: page.EmployeeSetup })));
const EmployeeDashboard = lazy(() => import('./pages/EmployeePortal').then(page => ({ default: page.EmployeeDashboard })));
const AdminEmployeePortal = lazy(() => import('./pages/EmployeePortal').then(page => ({ default: page.AdminEmployeePortal })));

function PortalPage({ page: Page }) {
  return <Suspense fallback={<p role="status">…</p>}><Page /></Suspense>;
}

// Protected route wrapper
function ProtectedRoute({ children }) {
  const { auth } = useApp();
  const location = useLocation();

  if (auth.loading) return null;
  if (!auth.isAuthenticated || auth.user?.role !== 'admin') {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}

function ProtectedFeedbackRoute() {
  const { auth } = useApp();
  if (!auth.isAuthenticated || auth.user?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }
  return <Feedback />;
}

export default function App() {
  return (
    <LanguageProvider>
      <AppProvider>
        <BrowserRouter>
          <SiteSeo />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route element={<PublicSiteLayout />}>
              <Route path="/about" element={<AboutPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/services/:slug" element={<PublicDetailPage type="service" />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/projects/:slug" element={<PublicDetailPage type="project" />} />
              <Route path="/contact" element={<ContactPage />} />
            </Route>
            <Route path="/login" element={<Login />} />
            <Route path="/employee" element={<Navigate to="/employee/dashboard" replace />} />
            <Route path="/employee/login" element={<Navigate to={EMPLOYEE_LOGIN_URL} replace />} />
            <Route path="/employee/setup" element={<PortalPage page={EmployeeSetup} />} />
            <Route path="/employee/:section" element={<PortalPage page={EmployeeDashboard} />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/*" element={
              <ProtectedRoute>
                <Layout>
                  <Routes>
                    <Route path="/dashboard"  element={<Dashboard />} />
                    <Route path="/companies"  element={<Companies />} />
                    <Route path="/admin/projects" element={<Projects />} />
                    <Route path="/employees"  element={<Employees />} />
                    <Route path="/admin/employee-portal" element={<PortalPage page={AdminEmployeePortal} />} />
                    <Route path="/work-entry" element={<WorkEntry />} />
                    <Route path="/reports"    element={<Reports />} />
                    <Route path="/expenditure" element={<Navigate to="/work-entry" replace />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/feedback" element={<ProtectedFeedbackRoute />} />
                    <Route path="*"           element={<Navigate to="/dashboard" replace />} />
                  </Routes>
                </Layout>
              </ProtectedRoute>
            } />
          </Routes>
          <FloatingScrollNavigation />
          <KevChat />
        </BrowserRouter>
      </AppProvider>
    </LanguageProvider>
  );
}
