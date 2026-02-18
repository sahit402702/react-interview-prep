import React, { Suspense, lazy, useState } from 'react';

// ------------------------------------------------------------------
// Code Splitting with React.lazy and Suspense
//
// This example demonstrates how to split a large dashboard into
// chunks that load on demand, reducing initial bundle size.
// ------------------------------------------------------------------

// ------------------------------------------------------------------
// Lazy-loaded route components
// Each of these becomes a separate JavaScript chunk
// ------------------------------------------------------------------

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Settings = lazy(() => import('./pages/Settings'));
const Reports = lazy(() => import('./pages/Reports'));

// ------------------------------------------------------------------
// Named export lazy loading (for non-default exports)
// ------------------------------------------------------------------

const UserProfile = lazy(() =>
  import('./pages/UserModule').then((module) => ({
    default: module.UserProfile,
  }))
);

// ------------------------------------------------------------------
// Loading Fallback Component
// ------------------------------------------------------------------

function PageSkeleton() {
  return (
    <div
      style={{
        padding: 24,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      <div
        style={{
          height: 32,
          width: '40%',
          backgroundColor: '#e5e7eb',
          borderRadius: 6,
          animation: 'pulse 1.5s ease-in-out infinite',
        }}
      />
      <div
        style={{
          height: 200,
          backgroundColor: '#e5e7eb',
          borderRadius: 8,
          animation: 'pulse 1.5s ease-in-out infinite',
        }}
      />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            style={{
              height: 120,
              backgroundColor: '#e5e7eb',
              borderRadius: 8,
              animation: 'pulse 1.5s ease-in-out infinite',
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// Error Boundary for Lazy Components
// ------------------------------------------------------------------

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class LazyErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div
            style={{
              padding: 24,
              textAlign: 'center',
              color: '#dc2626',
            }}
          >
            <h2>Failed to load this section</h2>
            <p>{this.state.error?.message}</p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              style={{
                padding: '8px 16px',
                backgroundColor: '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
              }}
            >
              Retry
            </button>
          </div>
        )
      );
    }

    return this.props.children;
  }
}

// ------------------------------------------------------------------
// Route type
// ------------------------------------------------------------------

type Route = 'dashboard' | 'analytics' | 'reports' | 'settings' | 'profile';

// ------------------------------------------------------------------
// Main App with Code-Split Routes
// ------------------------------------------------------------------

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<Route>('dashboard');

  const renderRoute = () => {
    switch (currentRoute) {
      case 'dashboard':
        return <Dashboard />;
      case 'analytics':
        return <Analytics />;
      case 'reports':
        return <Reports />;
      case 'settings':
        return <Settings />;
      case 'profile':
        return <UserProfile />;
      default:
        return <Dashboard />;
    }
  };

  // Prefetch a route on hover for instant transitions
  const handleMouseEnter = (route: Route) => {
    switch (route) {
      case 'analytics':
        import('./pages/Analytics');
        break;
      case 'reports':
        import('./pages/Reports');
        break;
      case 'settings':
        import('./pages/Settings');
        break;
      case 'profile':
        import('./pages/UserModule');
        break;
    }
  };

  const navItems: { route: Route; label: string }[] = [
    { route: 'dashboard', label: 'Dashboard' },
    { route: 'analytics', label: 'Analytics' },
    { route: 'reports', label: 'Reports' },
    { route: 'settings', label: 'Settings' },
    { route: 'profile', label: 'Profile' },
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'system-ui' }}>
      {/* Sidebar Navigation */}
      <nav
        style={{
          width: 240,
          backgroundColor: '#1e293b',
          color: 'white',
          padding: '24px 0',
        }}
      >
        <h1 style={{ fontSize: 18, padding: '0 24px', marginBottom: 24 }}>
          Finance App
        </h1>
        {navItems.map(({ route, label }) => (
          <button
            key={route}
            onClick={() => setCurrentRoute(route)}
            onMouseEnter={() => handleMouseEnter(route)}
            style={{
              display: 'block',
              width: '100%',
              padding: '12px 24px',
              border: 'none',
              backgroundColor:
                currentRoute === route ? '#334155' : 'transparent',
              color: 'white',
              textAlign: 'left',
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* Main Content — Lazy loaded with Suspense */}
      <main style={{ flex: 1, backgroundColor: '#f8fafc' }}>
        <LazyErrorBoundary>
          <Suspense fallback={<PageSkeleton />}>
            {renderRoute()}
          </Suspense>
        </LazyErrorBoundary>
      </main>
    </div>
  );
}

/*
 * CODE SPLITTING CONCEPTS:
 *
 * 1. React.lazy(() => import('./Page'))
 *    - Tells webpack/vite to create a separate chunk for this module
 *    - The chunk is only downloaded when the component is first rendered
 *    - Reduces initial bundle size significantly
 *
 * 2. Suspense fallback={<Loading />}
 *    - Shows a fallback UI while the lazy chunk is loading
 *    - Use a skeleton/shimmer for better UX than a spinner
 *
 * 3. Error Boundary
 *    - Catches chunk load failures (network errors, deploy mismatches)
 *    - Shows a retry button instead of a blank screen
 *
 * 4. Prefetching on hover
 *    - import('./Page') starts downloading the chunk immediately
 *    - By the time the user clicks, the chunk is already loaded
 *    - Result: instant page transitions
 *
 * 5. Named export lazy loading
 *    - React.lazy requires a default export
 *    - For named exports: .then(m => ({ default: m.NamedExport }))
 *
 * BUNDLE SIZE IMPACT (typical):
 *   Before code splitting: 1 chunk, 500KB
 *   After code splitting:
 *     - Main chunk: 150KB (loads immediately)
 *     - Dashboard: 80KB (loads on first visit)
 *     - Analytics: 120KB (loads on first visit, has chart library)
 *     - Reports: 90KB (loads on first visit)
 *     - Settings: 60KB (loads on first visit)
 */
