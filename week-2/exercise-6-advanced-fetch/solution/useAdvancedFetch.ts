import { useState, useEffect, useCallback, useRef } from 'react';
import { cacheManager } from './cacheManager';

// ============================================================================
// TYPES
// ============================================================================

interface UseFetchOptions {
  /** HTTP method (default: GET) */
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  /** Request headers */
  headers?: Record<string, string>;
  /** Request body (will be JSON.stringify'd) */
  body?: unknown;
  /** Number of retry attempts on failure (default: 0) */
  retries?: number;
  /** Initial delay between retries in ms (default: 1000). Uses exponential backoff. */
  retryDelay?: number;
  /** Request timeout in ms (default: 10000) */
  timeout?: number;
  /** Whether to cache responses (default: false) */
  cache?: boolean;
  /** Cache time-to-live in ms (default: 60000 = 1 minute) */
  cacheTTL?: number;
  /** Whether the fetch should execute (default: true). Set false for conditional fetching. */
  enabled?: boolean;
}

interface UseFetchReturn<T> {
  /** The fetched data, or null if not yet loaded */
  data: T | null;
  /** Whether a fetch is currently in progress */
  loading: boolean;
  /** Error from the last failed fetch */
  error: Error | null;
  /** Manually trigger a refetch */
  refetch: () => Promise<void>;
  /** Manually update the data (optimistic update) */
  mutate: (data: T | null) => void;
}

// ============================================================================
// IN-FLIGHT REQUEST DEDUPLICATION
// ============================================================================

const inFlightRequests = new Map<string, Promise<unknown>>();

// ============================================================================
// HELPER: Fetch with timeout
// ============================================================================

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = options.signal
    ? undefined
    : new AbortController();

  const timeoutId = setTimeout(() => {
    controller?.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: options.signal || controller?.signal,
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

// ============================================================================
// HELPER: Retry with exponential backoff
// ============================================================================

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  retries: number,
  retryDelay: number,
  timeoutMs: number
): Promise<Response> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetchWithTimeout(url, options, timeoutMs);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return response;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));

      // Don't retry on abort
      if (lastError.name === 'AbortError') throw lastError;

      // Don't retry on 4xx client errors (except 429 Too Many Requests)
      if (lastError.message.startsWith('HTTP 4') && !lastError.message.startsWith('HTTP 429')) {
        throw lastError;
      }

      // Wait before retrying (exponential backoff)
      if (attempt < retries) {
        const delay = retryDelay * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError || new Error('Fetch failed after retries');
}

// ============================================================================
// MAIN HOOK
// ============================================================================

/**
 * useAdvancedFetch — Production-grade data fetching hook
 *
 * Features:
 * - TypeScript generics for type-safe responses
 * - Request cancellation via AbortController
 * - Retry with exponential backoff
 * - Response caching with TTL
 * - Request deduplication
 * - Timeout support
 * - Conditional fetching (enabled flag)
 * - Optimistic updates (mutate)
 * - Manual refetch
 *
 * Usage:
 *   const { data, loading, error, refetch } = useAdvancedFetch<User[]>('/api/users', {
 *     retries: 3,
 *     cache: true,
 *     cacheTTL: 60000,
 *     timeout: 5000,
 *   });
 */
function useAdvancedFetch<T = unknown>(
  url: string | null,
  options: UseFetchOptions = {}
): UseFetchReturn<T> {
  const {
    method = 'GET',
    headers,
    body,
    retries = 0,
    retryDelay = 1000,
    timeout = 10000,
    cache = false,
    cacheTTL = 60000,
    enabled = true,
  } = options;

  // ==========================================================================
  // STATE
  // ==========================================================================

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  // ==========================================================================
  // CACHE KEY
  // ==========================================================================

  const cacheKey = url ? `${method}:${url}:${JSON.stringify(body)}` : '';

  // ==========================================================================
  // CORE FETCH FUNCTION
  // ==========================================================================

  const executeFetch = useCallback(async () => {
    if (!url || !enabled) return;

    // 1. Check cache first
    if (cache && method === 'GET') {
      const cached = cacheManager.get<T>(cacheKey);
      if (cached !== null) {
        setData(cached);
        // Still fetch in background (stale-while-revalidate)
      }
    }

    // 2. Check for in-flight duplicate request
    if (inFlightRequests.has(cacheKey)) {
      try {
        const result = await inFlightRequests.get(cacheKey);
        setData(result as T);
        setLoading(false);
        return;
      } catch {
        // If duplicate fails, fall through to make our own request
      }
    }

    // 3. Cancel previous request
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setError(null);

    // 4. Build request options
    const requestOptions: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      signal: controller.signal,
    };

    if (body && method !== 'GET') {
      requestOptions.body = JSON.stringify(body);
    }

    // 5. Execute fetch with retry
    const fetchPromise = (async () => {
      const response = await fetchWithRetry(
        url,
        requestOptions,
        retries,
        retryDelay,
        timeout
      );
      return response.json();
    })();

    // Register in-flight request for deduplication
    inFlightRequests.set(cacheKey, fetchPromise);

    try {
      const json = await fetchPromise;

      if (!controller.signal.aborted) {
        setData(json as T);
        setError(null);
        setLoading(false);

        // Store in cache
        if (cache && method === 'GET') {
          cacheManager.set(cacheKey, json, cacheTTL);
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setError(err);
        setLoading(false);
      }
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  }, [url, enabled, method, headers, body, retries, retryDelay, timeout, cache, cacheTTL, cacheKey]);

  // ==========================================================================
  // AUTO-FETCH ON URL CHANGE
  // ==========================================================================

  useEffect(() => {
    executeFetch();

    return () => {
      abortControllerRef.current?.abort();
    };
  }, [executeFetch]);

  // ==========================================================================
  // PUBLIC API
  // ==========================================================================

  const refetch = useCallback(async () => {
    // Invalidate cache before refetching
    if (cache) {
      cacheManager.invalidate(cacheKey);
    }
    await executeFetch();
  }, [cache, cacheKey, executeFetch]);

  const mutate = useCallback((newData: T | null) => {
    setData(newData);
    // Optionally update cache
    if (cache && newData !== null) {
      cacheManager.set(cacheKey, newData, cacheTTL);
    }
  }, [cache, cacheKey, cacheTTL]);

  return { data, loading, error, refetch, mutate };
}

export default useAdvancedFetch;
