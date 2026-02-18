import { useState, useEffect, useRef, useCallback } from 'react';

// ============================================================================
// TYPES
// ============================================================================

interface UseInfiniteScrollOptions<T> {
  /** Function to fetch a page of data. Returns items and whether more pages exist. */
  fetchData: (page: number, signal: AbortSignal) => Promise<{ data: T[]; hasMore: boolean }>;
  /** Starting page number (default: 1) */
  initialPage?: number;
  /** IntersectionObserver threshold (0-1). 1.0 = fully visible (default: 0.1) */
  threshold?: number;
}

interface UseInfiniteScrollReturn<T> {
  /** All accumulated items */
  items: T[];
  /** Whether a fetch is in progress */
  loading: boolean;
  /** Error from the last fetch, if any */
  error: Error | null;
  /** Whether more pages are available */
  hasMore: boolean;
  /** Ref to attach to the sentinel element at the bottom of the list */
  sentinelRef: React.RefCallback<HTMLDivElement>;
  /** Retry the last failed fetch */
  retry: () => void;
  /** Reset to initial state and refetch page 1 */
  reset: () => void;
}

// ============================================================================
// HOOK IMPLEMENTATION
// ============================================================================

/**
 * useInfiniteScroll Hook
 *
 * Uses IntersectionObserver to detect when the user scrolls near the bottom
 * of a list, then automatically fetches the next page of data.
 *
 * @example
 * const { items, loading, hasMore, sentinelRef } = useInfiniteScroll({
 *   fetchData: async (page, signal) => {
 *     const res = await fetch('/api/items?page=' + page, { signal });
 *     const json = await res.json();
 *     return { data: json.items, hasMore: json.hasMore };
 *   },
 * });
 *
 * // In your JSX, render items and attach sentinelRef to a div at the bottom.
 * // The sentinel element triggers loading when it becomes visible.
 *
 * Key design decisions:
 * 1. Uses IntersectionObserver (not scroll events) for performance
 * 2. AbortController for request cancellation
 * 3. Accumulates items across pages (doesn't replace)
 * 4. Sentinel element pattern for clean API
 * 5. Automatic cleanup on unmount
 */
function useInfiniteScroll<T>({
  fetchData,
  initialPage = 1,
  threshold = 0.1,
}: UseInfiniteScrollOptions<T>): UseInfiniteScrollReturn<T> {
  // ==========================================================================
  // STATE
  // ==========================================================================

  const [items, setItems] = useState<T[]>([]);
  const [page, setPage] = useState(initialPage);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);

  // ==========================================================================
  // REFS
  // ==========================================================================

  const observerRef = useRef<IntersectionObserver | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // ==========================================================================
  // FETCH LOGIC
  // ==========================================================================

  const loadPage = useCallback(
    async (pageToLoad: number, isReset: boolean = false) => {
      // Don't fetch if already loading or no more data
      if (loading) return;

      // Cancel any in-flight request
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setLoading(true);
      setError(null);

      try {
        const { data, hasMore: more } = await fetchData(
          pageToLoad,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setItems((prev) => (isReset ? data : [...prev, ...data]));
          setHasMore(more);
          setLoading(false);
        }
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          setError(err);
          setLoading(false);
        }
      }
    },
    [fetchData, loading]
  );

  // ==========================================================================
  // INITIAL FETCH
  // ==========================================================================

  useEffect(() => {
    loadPage(initialPage, true);

    return () => {
      abortControllerRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ==========================================================================
  // INTERSECTION OBSERVER — SENTINEL REF CALLBACK
  // ==========================================================================

  /**
   * Uses a ref callback pattern instead of useRef + useEffect.
   * This ensures the observer is set up whenever the sentinel element
   * is mounted/unmounted (e.g., when loading state changes).
   */
  const sentinelRef = useCallback(
    (node: HTMLDivElement | null) => {
      // Disconnect previous observer
      if (observerRef.current) {
        observerRef.current.disconnect();
      }

      if (!node || !hasMore || loading) return;

      observerRef.current = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting && hasMore && !loading) {
            setPage((prev) => {
              const nextPage = prev + 1;
              loadPage(nextPage);
              return nextPage;
            });
          }
        },
        { threshold }
      );

      observerRef.current.observe(node);
    },
    [hasMore, loading, threshold, loadPage]
  );

  // ==========================================================================
  // CLEANUP ON UNMOUNT
  // ==========================================================================

  useEffect(() => {
    return () => {
      observerRef.current?.disconnect();
      abortControllerRef.current?.abort();
    };
  }, []);

  // ==========================================================================
  // RETRY & RESET
  // ==========================================================================

  const retry = useCallback(() => {
    loadPage(page);
  }, [page, loadPage]);

  const reset = useCallback(() => {
    setItems([]);
    setPage(initialPage);
    setHasMore(true);
    setError(null);
    loadPage(initialPage, true);
  }, [initialPage, loadPage]);

  return { items, loading, error, hasMore, sentinelRef, retry, reset };
}

export default useInfiniteScroll;
