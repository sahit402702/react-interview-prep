import React, { Component, ErrorInfo, ReactNode } from 'react';

// ============================================================================
// ERROR BOUNDARY COMPONENT
// ============================================================================

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Custom fallback UI. Can be a component or a render function. */
  fallback?: ReactNode | ((error: Error, reset: () => void) => ReactNode);
  /** Called when an error is caught. Use for logging. */
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  /** Error boundary name for logging/debugging */
  name?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * ErrorBoundary — Catches rendering errors in child components.
 *
 * Key facts for interviews:
 * - Must be a class component (no hook equivalent)
 * - Only catches errors during rendering, lifecycle, and constructors
 * - Does NOT catch: event handlers, async code, server-side rendering
 * - Use try/catch in event handlers separately
 *
 * Usage:
 *   <ErrorBoundary fallback={(error, reset) => (
 *     <div>
 *       <p>Something went wrong: {error.message}</p>
 *       <button onClick={reset}>Try Again</button>
 *     </div>
 *   )}>
 *     <Dashboard />
 *   </ErrorBoundary>
 */
class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error to monitoring service
    console.error(
      `[ErrorBoundary${this.props.name ? `: ${this.props.name}` : ''}]`,
      error,
      errorInfo.componentStack
    );

    // Notify parent
    this.props.onError?.(error, errorInfo);

    // In production, send to error tracking (e.g., Sentry)
    // errorTrackingService.captureException(error, { extra: errorInfo });
  }

  resetError = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      // Render custom fallback
      if (typeof this.props.fallback === 'function') {
        return this.props.fallback(this.state.error, this.resetError);
      }
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default fallback UI
      return (
        <div style={{
          padding: '2rem', textAlign: 'center', backgroundColor: '#fef2f2',
          border: '1px solid #fecaca', borderRadius: '8px', margin: '1rem',
        }}>
          <h2 style={{ color: '#991b1b', marginBottom: '0.5rem' }}>Something went wrong</h2>
          <p style={{ color: '#7f1d1d', marginBottom: '1rem' }}>{this.state.error.message}</p>
          <button
            onClick={this.resetError}
            style={{
              padding: '0.5rem 1.5rem', backgroundColor: '#dc2626', color: 'white',
              border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 500,
            }}
          >
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

// ============================================================================
// ASYNC ERROR HANDLER HOOK
// ============================================================================

/**
 * useAsyncErrorHandler — Catches errors in event handlers and async code.
 *
 * Error Boundaries DON'T catch:
 * - Event handlers (onClick, onSubmit, etc.)
 * - Async code (setTimeout, fetch, etc.)
 * - Server-side rendering
 *
 * This hook fills that gap.
 *
 * Usage:
 *   const handleError = useAsyncErrorHandler();
 *
 *   const handleClick = async () => {
 *     try {
 *       await riskyOperation();
 *     } catch (error) {
 *       handleError(error); // Will trigger nearest error boundary
 *     }
 *   };
 */
function useAsyncErrorHandler() {
  const [, setError] = React.useState();

  return React.useCallback((error: unknown) => {
    setError(() => {
      throw error instanceof Error ? error : new Error(String(error));
    });
  }, []);
}

export { useAsyncErrorHandler };
export default ErrorBoundary;
