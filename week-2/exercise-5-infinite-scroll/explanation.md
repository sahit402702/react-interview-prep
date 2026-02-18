# Infinite Scroll - Detailed Explanation

## Why IntersectionObserver Over Scroll Events?

| Aspect | Scroll Events | IntersectionObserver |
|--------|---------------|----------------------|
| **Frequency** | Fires ~60 times/sec | Fires only on intersection changes |
| **Performance** | Requires manual throttling | Browser-optimized, off main thread |
| **Accuracy** | Must calculate positions manually | Handles nested scroll, transforms |
| **Battery** | High CPU usage on mobile | Minimal battery impact |
| **Complexity** | Need getBoundingClientRect() | Simple threshold-based API |

### How IntersectionObserver Works

```typescript
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        // Element is visible in viewport → load more data
        loadMore();
      }
    });
  },
  {
    root: null,        // Observe relative to viewport (null = viewport)
    rootMargin: '0px', // Margin around root (can trigger before reaching edge)
    threshold: 0.1,    // Trigger when 10% of element is visible
  }
);

observer.observe(sentinelElement); // Start watching

observer.disconnect(); // Stop watching (cleanup)
```

---

## The Sentinel Pattern

Instead of watching every list item, we place a single invisible "sentinel" element at the bottom:

```
┌─────────────────────────┐
│ Item 1                  │
│ Item 2                  │  ← Visible area (viewport)
│ Item 3                  │
│ Item 4                  │
├─────────────────────────┤
│ Item 5                  │  ← Below the fold
│ Item 6                  │
│ ┌─────────────────────┐ │
│ │ SENTINEL (div h:1px)│ │  ← IntersectionObserver watches this
│ └─────────────────────┘ │
└─────────────────────────┘

When user scrolls down and sentinel becomes visible → fetch next page
```

---

## Ref Callback Pattern vs useRef + useEffect

### Why `sentinelRef` is a Callback Ref

```typescript
// ✅ Callback ref — Works correctly with conditional rendering
const sentinelRef = useCallback((node: HTMLDivElement | null) => {
  if (observerRef.current) observerRef.current.disconnect();
  if (!node || !hasMore || loading) return;

  observerRef.current = new IntersectionObserver(callback, { threshold });
  observerRef.current.observe(node);
}, [hasMore, loading, threshold]);

// ❌ useRef — Breaks when sentinel element is conditionally rendered
const sentinelRef = useRef<HTMLDivElement>(null);
useEffect(() => {
  // sentinelRef.current might be null if loading state changed
  if (sentinelRef.current) {
    observer.observe(sentinelRef.current);
  }
}, [/* when does this re-run? */]);
```

**Why callback ref is better:**
- Fires immediately when the DOM node is attached/detached
- Works with conditional rendering (loading states hide/show the sentinel)
- No need to manage observer lifecycle in a separate useEffect

---

## State Accumulation Pattern

```typescript
// Page 1: [Item 1, Item 2, Item 3]
// Page 2: [Item 4, Item 5, Item 6]
// Page 3: [Item 7, Item 8, Item 9]

// State after page 3:
// items = [Item 1, Item 2, ..., Item 9]

setItems(prev => [...prev, ...newData]); // Append, don't replace!
```

**Important:** Use functional update `prev => [...]` to avoid stale closures. If you used `[...items, ...newData]`, the `items` variable might be stale in an async callback.

---

## Request Cancellation

```typescript
const abortControllerRef = useRef<AbortController | null>(null);

const loadPage = async (page: number) => {
  // Cancel any previous in-flight request
  abortControllerRef.current?.abort();

  const controller = new AbortController();
  abortControllerRef.current = controller;

  try {
    const data = await fetchData(page, controller.signal);
    if (!controller.signal.aborted) {
      setItems(prev => [...prev, ...data]);
    }
  } catch (err) {
    if (err instanceof Error && err.name !== 'AbortError') {
      setError(err);
    }
  }
};
```

---

## Common Interview Questions

### Q: What happens if the user scrolls very fast?
**A:** The `loading` guard prevents duplicate requests. While a fetch is in progress, the IntersectionObserver callback checks `!loading` before triggering another fetch. Once loading completes, the sentinel is re-observed.

### Q: How would you implement "scroll to refresh" (pull-to-refresh)?
**A:** Add a second IntersectionObserver on a sentinel at the TOP of the list. When it becomes visible (user scrolled to top), call `reset()` to refetch from page 1.

### Q: How would you handle duplicate items across pages?
**A:** Deduplicate using a Set of IDs:
```typescript
setItems(prev => {
  const existingIds = new Set(prev.map(item => item.id));
  const newItems = data.filter(item => !existingIds.has(item.id));
  return [...prev, ...newItems];
});
```

### Q: How would you virtualize this for very large lists?
**A:** Combine with `react-window` or `@tanstack/virtual`. Only render the items visible in the viewport (~20-30 DOM nodes), regardless of how many items are loaded. The infinite scroll still loads data; virtualization handles rendering.

---

## Performance Characteristics

| Operation | Complexity |
|-----------|-----------|
| Observe sentinel | O(1) — Browser handles efficiently |
| Append new page | O(n) where n = page size |
| Memory (items) | O(total loaded) — grows over time |
| DOM nodes | O(total loaded) — consider virtualization for 1000+ items |

---

## Summary

This exercise tests:
1. **IntersectionObserver** — Modern browser API for scroll detection
2. **Pagination** — Page tracking and data accumulation
3. **Async patterns** — AbortController, error handling, loading states
4. **Ref callbacks** — Advanced React pattern for dynamic DOM observation
5. **State management** — Accumulating data across multiple fetches
