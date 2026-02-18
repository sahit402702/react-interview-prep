# Exercise 5: Infinite Scroll Implementation

## Problem Statement

Build an **infinite scroll component** that loads more data as the user scrolls to the bottom of the list. Use the `IntersectionObserver` API for efficient scroll detection.

This tests:
- IntersectionObserver API
- Async data fetching with pagination
- Loading and error states
- Performance optimization
- Memory management

---

## Requirements

### Must Have (MVP)
1. Display a list of items
2. Automatically load more when scrolling near the bottom
3. Use IntersectionObserver (not scroll events)
4. Show loading indicator while fetching
5. Handle "end of list" state
6. Error handling with retry

### Should Have
7. Configurable threshold (load before reaching bottom)
8. TypeScript generics for any data type
9. Custom item renderer
10. Smooth loading transitions

### Nice to Have
11. "Scroll to top" button
12. Item count display
13. Skeleton loading placeholders

---

## Time Limit

**Interview Setting:** 30-45 minutes
**Practice:** 2 hours for complete implementation

---

## Interface Design

```typescript
interface UseInfiniteScrollOptions<T> {
  fetchData: (page: number) => Promise<{ data: T[]; hasMore: boolean }>;
  initialPage?: number;
  threshold?: number;
}

interface UseInfiniteScrollReturn<T> {
  items: T[];
  loading: boolean;
  error: Error | null;
  hasMore: boolean;
  sentinelRef: React.RefObject<HTMLDivElement>;
  retry: () => void;
  reset: () => void;
}
```

---

## Example Usage

```tsx
interface Post {
  id: number;
  title: string;
  body: string;
}

function PostList() {
  const { items, loading, hasMore, sentinelRef, error, retry } =
    useInfiniteScroll<Post>({
      fetchData: async (page) => {
        const res = await fetch(`/api/posts?page=${page}&limit=20`);
        const data = await res.json();
        return { data: data.posts, hasMore: data.hasMore };
      },
    });

  return (
    <div>
      {items.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}

      {loading && <Spinner />}
      {error && <button onClick={retry}>Retry</button>}
      {!hasMore && <p>You've reached the end!</p>}

      {/* Sentinel element — triggers loading when visible */}
      <div ref={sentinelRef} />
    </div>
  );
}
```

---

## What Interviewers Look For

### 1. IntersectionObserver (CRITICAL)
- Why not scroll events? (Performance!)
- How to set up and tear down observer
- Threshold configuration

### 2. Pagination State
- Page tracking
- Accumulating items across pages
- hasMore flag to stop loading

### 3. Edge Cases
- Empty first page
- API errors mid-scroll
- Rapid scrolling
- Component unmount during fetch
- Duplicate prevention

---

## Solution

See the `solution/` folder for:
- `useInfiniteScroll.ts` — Custom hook with IntersectionObserver
- `InfiniteList.tsx` — Generic list component
- `App.tsx` — Example usage with mock API
