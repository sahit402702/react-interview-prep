import { useState, useEffect, useCallback } from 'react';

/**
 * useFetch Hook
 * 
 * A comprehensive data fetching hook with loading, error, and data states.
 * Handles the complete lifecycle of an API request.
 * 
 * @param url - The URL to fetch from
 * @param options - Optional fetch options (method, headers, body, etc.)
 * @returns Object containing data, loading, error states and refetch function
 * 
 * @example
 * ```tsx
 * const { data, loading, error, refetch } = useFetch<User[]>('/api/users');
 * 
 * if (loading) return <Spinner />;
 * if (error) return <Error message={error.message} />;
 * return (
 *   <div>
 *     <UserList users={data} />
 *     <button onClick={refetch}>Refresh</button>
 *   </div>
 * );
 * ```
 * 
 * Features:
 * - Generic type support for type-safe data
 * - Automatic loading state management
 * - Error handling
 * - Request cancellation on unmount
 * - Manual refetch capability
 * - TypeScript-first design
 * 
 * Advanced usage:
 * ```tsx
 * const { data, loading, error } = useFetch<User>('/api/user/1', {
 *   method: 'POST',
 *   headers: { 'Content-Type': 'application/json' },
 *   body: JSON.stringify({ name: 'John' })
 * });
 * ```
 */
interface UseFetchReturn<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
  refetch: () => void;
}

function useFetch<T = any>(
  url: string,
  options?: RequestInit
): UseFetchReturn<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const [refetchIndex, setRefetchIndex] = useState<number>(0);

  /**
   * Memoized refetch function
   * Increments refetchIndex to trigger useEffect
   */
  const refetch = useCallback(() => {
    setRefetchIndex((prev) => prev + 1);
  }, []);

  useEffect(() => {
    // Create AbortController for request cancellation
    const abortController = new AbortController();
    
    // Reset states when starting a new fetch
    setLoading(true);
    setError(null);

    /**
     * Async function to fetch data
     * Separated to allow proper cleanup in useEffect
     */
    const fetchData = async () => {
      try {
        const response = await fetch(url, {
          ...options,
          signal: abortController.signal, // Add abort signal
        });

        // Check if response is ok (status 200-299)
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        // Parse JSON response
        const json = await response.json();
        
        // Only update state if not aborted
        if (!abortController.signal.aborted) {
          setData(json);
          setLoading(false);
        }
      } catch (err) {
        // Don't set error if request was aborted (component unmounted)
        if (!abortController.signal.aborted) {
          setError(err instanceof Error ? err : new Error('An error occurred'));
          setLoading(false);
        }
      }
    };

    fetchData();

    // Cleanup function: abort the fetch if component unmounts
    // This prevents "Can't perform a React state update on an unmounted component" warning
    return () => {
      abortController.abort();
    };
  }, [url, refetchIndex]); // Note: options not in deps (would need deep comparison)

  return { data, loading, error, refetch };
}

export default useFetch;
