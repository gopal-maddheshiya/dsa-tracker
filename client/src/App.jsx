import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { SmoothScrollProvider } from './components/common/SmoothScrollProvider';
import AppRoutes from './routes/AppRoutes';
import ErrorBoundary from './components/common/ErrorBoundary';
import SeoManager from './components/common/SeoManager';

/**
 * Root App Component
 * Wraps error boundary, theme provider, browser router, smooth scroll provider,
 * authentication provider, intelligent notifications provider, and dynamic route SEO manager.
 */
export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <SmoothScrollProvider>
            <AuthProvider>
              <SeoManager />
              <NotificationProvider>
                <AppRoutes />
              </NotificationProvider>
            </AuthProvider>
          </SmoothScrollProvider>
        </BrowserRouter>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
