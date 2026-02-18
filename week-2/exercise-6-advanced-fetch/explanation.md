# Advanced useFetch - Detailed Explanation

## Architecture Overview

This hook implements four advanced patterns that separate junior from senior React developers:

1. **Retry with Exponential Backoff** — Resilient to transient failures
2. **Response Caching** — Stale-while-revalidate pattern
3. **Request Deduplication** — Prevents duplicate API calls
4. **Timeout Support** — Handles slow/hanging connections

---

## Pattern 1: Exponential Backoff

### What It Is

When a request fails, retry after increasing delays:

```
Attempt 1: Fails → Wait 1000ms
Attempt 2: Fails → Wait 2000ms (1000 × 2^1)
Attempt 3: Fails → Wait 4000ms (1000 × 2^2)
Attempt 4: Fails → Give up, throw error
```

### Why Exponential?

- **Linear retry** (1s, 1s, 1s): Hammers the server when it's struggling
- **Exponential backoff** (1s, 2s, 4s): Gives the server time to recover
- Used by AWS, Google Cloud, and all major APIs

### Implementation

```typescript
async function fetchWithRetry(url, options, retries, retryDelay, timeout) {
  let lastError = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetchWithTimeout(url, options, timeout);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response;
    } catch (err) {
      lastError = err;

      // Don't retry aborted requests or client errors (4xx)
      if (err.name === 'AbortError') throw err;
      if (err.message.startsWith('HTTP 4')) throw err;

      // Wait with exponential backoff
      if (attempt < retries) {
        const delay = retryDelay * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
}
```

### Key Decision: Don't Retry Client Errors

- **4xx errors** (400, 401, 403, 404): Client's fault — retrying won't help
- **429 Too Many Requests**: Exception — should retry after delay
- **5xx errors** (500, 502, 503): Server's fault — might recover

---

## Pattern 2: Stale-While-Revalidate

### What It Is

1. First, return cached data immediately (stale but fast)
2. Then, fetch fresh data in the background
3. When fresh data arrives, update the UI

```
Request for /api/users:
├─ Cache hit? → Show cached data instantly (0ms latency!)
├─ Fetch fresh data in background
└─ When response arrives → Update UI with fresh data
```

### Why?

- Users see content immediately (perceived performance)
- Fresh data arrives shortly after
- Used by SWR, React Query, and Next.js

### Implementation

```typescript
// 1. Check cache first
if (cache && method === 'GET') {
  const cached = cacheManager.get<T>(cacheKey);
  if (cached !== null) {
    setData(cached); // Show cached data instantly
    // Continue to fetch fresh data below...
  }
}

// 2. Fetch fresh data
const json = await fetch(url).then(r => r.json());
setData(json); // Update with fresh data
cacheManager.set(cacheKey, json, cacheTTL); // Update cache
```

---

## Pattern 3: Request Deduplication

### The Problem

```typescript
// Two components mount simultaneously, both need user data
<UserProfile />  → useFetch('/api/user/1')  → Request A
<UserSettings /> → useFetch('/api/user/1')  → Request B (DUPLICATE!)
```

### The Solution

Track in-flight requests. If the same URL is already being fetched, wait for that request instead of making a new one:

```typescript
const inFlightRequests = new Map<string, Promise<unknown>>();

// Before making a request:
if (inFlightRequests.has(cacheKey)) {
  const result = await inFlightRequests.get(cacheKey); // Wait for existing request
  setData(result);
  return;
}

// Register our request
inFlightRequests.set(cacheKey, fetchPromise);

try {
  const result = await fetchPromise;
  setData(result);
} finally {
  inFlightRequests.delete(cacheKey); // Clean up
}
```

---

## Pattern 4: Timeout

### Implementation

```typescript
async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();

  const timeoutId = setTimeout(() => {
    controller.abort(); // Abort the request after timeout
  }, timeoutMs);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId); // Clean up timer
  }
}
```

### Why Not Just Use `AbortSignal.timeout()`?

`AbortSignal.timeout()` exists in modern browsers, but:
- Not available in all environments (older Node.js)
- Doesn't let you cancel for other reasons (component unmount)
- Custom implementation gives more control

---

## Cache Key Design

```typescript
const cacheKey = `${method}:${url}:${JSON.stringify(body)}`;

// Examples:
// "GET:/api/users:undefined"
// "POST:/api/search:{\"query\":\"react\"}"
```

**Why include method and body?**
- Same URL with different methods = different responses
- Same URL with different body = different responses
- JSON.stringify ensures consistent key for same body

---

## Common Interview Questions

### Q: How is this different from React Query / SWR?
**A:** This is a simplified version demonstrating the core patterns. Libraries like React Query add:
- Global cache with DevTools
- Automatic garbage collection
- Window focus refetching
- Pagination/infinite query helpers
- Mutation with cache invalidation
- Suspense integration

### Q: How would you add polling?
**A:**
```typescript
useEffect(() => {
  if (!pollInterval) return;
  const interval = setInterval(executeFetch, pollInterval);
  return () => clearInterval(interval);
}, [pollInterval, executeFetch]);
```

### Q: How would you handle optimistic updates?
**A:** The `mutate` function enables this:
```typescript
const { data, mutate, refetch } = useFetch('/api/user/1');

const updateUser = async (newName: string) => {
  // 1. Optimistically update UI
  mutate({ ...data, name: newName });

  try {
    // 2. Send actual request
    await fetch('/api/user/1', {
      method: 'PATCH',
      body: JSON.stringify({ name: newName })
    });
  } catch {
    // 3. Revert on failure
    refetch();
  }
};
```

---

## Summary

| Feature | Why It Matters |
|---------|---------------|
| Retry + Backoff | Resilience against transient failures |
| Caching | Instant UI, reduced API calls |
| Deduplication | Prevents redundant network requests |
| Timeout | Handles slow/hanging connections |
| AbortController | Prevents race conditions and memory leaks |
| Optimistic Updates | Instant perceived responsiveness |
