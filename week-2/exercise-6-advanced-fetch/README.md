# Exercise 6: Advanced useFetch Hook

## Problem Statement

Extend the basic `useFetch` hook with **production-grade features**: request cancellation, retry logic, response caching, and request deduplication.

This tests:
- Advanced React hook patterns
- Error recovery strategies
- Caching mechanisms
- TypeScript generics and utility types
- Production-level API design

---

## Requirements

### Must Have (MVP)
1. Generic type parameter for response data
2. Loading, error, and data states
3. Request cancellation (AbortController)
4. Manual refetch capability
5. Automatic fetch on URL change

### Should Have
6. Retry logic with exponential backoff
7. Response caching (stale-while-revalidate)
8. Request deduplication (prevent duplicate requests)
9. Configurable options (timeout, retries)

### Nice to Have
10. Cache invalidation
11. Optimistic updates
12. Request interceptors
13. Polling support

---

## Time Limit

**Interview Setting:** 30-40 minutes
**Practice:** 1-2 hours

---

## Interface Design

```typescript
interface UseFetchOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers?: Record<string, string>;
  body?: unknown;
  retries?: number;
  retryDelay?: number;
  timeout?: number;
  cache?: boolean;
  cacheTTL?: number;
  enabled?: boolean;
}

interface UseFetchReturn<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  mutate: (data: T) => void;
}
```

---

## Example Usage

```typescript
// Basic usage
const { data, loading, error } = useFetch<User[]>('/api/users');

// With options
const { data, refetch } = useFetch<User>('/api/user/1', {
  retries: 3,
  retryDelay: 1000,
  cache: true,
  cacheTTL: 60000, // 1 minute
  timeout: 5000,
});

// Conditional fetching
const { data } = useFetch<User>(userId ? `/api/user/${userId}` : null, {
  enabled: !!userId,
});
```

---

## Solution

See the `solution/` folder for:
- `useAdvancedFetch.ts` — Complete hook with all features
- `cacheManager.ts` — Cache management utility
- `App.tsx` — Example usage demonstrating all features
