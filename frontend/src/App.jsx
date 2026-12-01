import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import FloatingAssistantWidget from './components/FloatingAssistantWidget';

import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import MarketplacePage from './pages/MarketplacePage';
import AddDonationPage from './pages/AddDonationPage';
import DonationDetailPage from './pages/DonationDetailPage';
import RequestsPage from './pages/RequestsPage';
import NgoDirectoryPage from './pages/NgoDirectoryPage';
import NgoProfilePage from './pages/NgoProfilePage';
import NgoDashboardPage from './pages/NgoDashboardPage';
import UserDashboardPage from './pages/UserDashboardPage';
import ProfilePage from './pages/ProfilePage';
import NotificationsPage from './pages/NotificationsPage';
import AssistantPage from './pages/AssistantPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AboutPage from './pages/AboutPage';
import SupportPage from './pages/SupportPage';

function ScrollAndTransitionWrapper({ children }) {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);

  return (
    <div key={pathname} className="animate-fade-in-up">
      {children}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <div className="flex min-h-screen flex-col bg-paper text-ink">
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-forest focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
            >
              Skip to main content
            </a>
            <Navbar />
            <main id="main-content" className="flex-1">
              <ScrollAndTransitionWrapper>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/login" element={<Navigate to="/auth" replace />} />
                  <Route path="/register" element={<Navigate to="/auth?mode=register" replace />} />

                  <Route path="/explore" element={<MarketplacePage mode="all" />} />
                  <Route path="/marketplace/food" element={<MarketplacePage mode="food" />} />
                  <Route path="/marketplace/non-food" element={<MarketplacePage mode="non-food" />} />
                  <Route path="/donations/:id" element={<DonationDetailPage />} />

                  <Route path="/ngos" element={<NgoDirectoryPage />} />
                  <Route path="/ngos/:id" element={<NgoProfilePage />} />

                  <Route path="/assistant" element={<AssistantPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/support" element={<SupportPage />} />

                  <Route
                    path="/donate"
                    element={
                      <ProtectedRoute>
                        <AddDonationPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <UserDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/requests"
                    element={
                      <ProtectedRoute>
                        <RequestsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/requests/:id"
                    element={
                      <ProtectedRoute>
                        <RequestsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/ngo/dashboard"
                    element={
                      <ProtectedRoute roles={['NGO', 'ADMIN']}>
                        <NgoDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/notifications"
                    element={
                      <ProtectedRoute>
                        <NotificationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute roles={['ADMIN']}>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </ScrollAndTransitionWrapper>
            </main>
            <Footer />
            <FloatingAssistantWidget />
          </div>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
