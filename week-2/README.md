# Week 2 — Async + API + Real UI Patterns

## Goal
Master asynchronous patterns, API integration, and complex UI components that handle real-world data fetching scenarios.

---

## Overview

This week focuses on:
1. **Async State Management** - Loading, error, success states
2. **Debouncing in Practice** - Search, autocomplete
3. **Infinite Scroll** - Pagination alternative
4. **API Integration Patterns** - Clean, maintainable fetch logic

These patterns are tested in **80% of senior interviews** at finance companies.

---

## Exercises

### [Exercise 4: Autocomplete Component](./exercise-4-autocomplete/README.md) ⭐⭐⭐
**Difficulty:** Hard  
**Time:** 2-3 hours  
**Importance:** CRITICAL - Asked in 70% of Karat interviews

Build a production-ready autocomplete with:
- Debounced API calls
- Keyboard navigation (arrow keys, enter, escape)
- Loading states
- Empty states
- Result highlighting
- Click outside to close

**Why it's asked:** Tests async handling, UX patterns, keyboard events, and performance.

---

### [Exercise 5: Infinite Scroll](./exercise-5-infinite-scroll/README.md) ⭐⭐
**Difficulty:** Medium-Hard  
**Time:** 2 hours  
**Importance:** HIGH - Asked in 50% of interviews

Implement infinite scroll using:
- IntersectionObserver API
- Async data fetching
- Loading indicators
- Error handling
- End of list detection

**Why it's asked:** Tests knowledge of modern browser APIs and performance.

---

### [Exercise 6: Advanced useFetch Hook](./exercise-6-advanced-fetch/README.md) ⭐⭐
**Difficulty:** Medium  
**Time:** 1-2 hours  
**Importance:** HIGH - Asked in 40% of interviews

Extend basic useFetch with:
- Request cancellation
- Retry logic
- Cache support
- Request deduplication
- TypeScript generics

**Why it's asked:** Tests advanced React patterns and API design.

---

### [Exercise 7b: Multi-Step Form with Validation](./exercise-7b-multi-step-form/README.md) ⭐⭐⭐
**Difficulty:** Hard  
**Time:** 2-3 hours  
**Importance:** CRITICAL - KYC/onboarding forms are ubiquitous in finance

Build a 3-step registration form with:
- `useReducer`-managed state (10+ fields)
- Per-field validation on blur
- Step-level validation before navigation
- UK-specific formats (postcode, phone)
- Full accessibility (labels, ARIA, live errors)
- Review & submit step

**Why it's asked:** Tests state management at scale, form UX patterns, validation architecture, and accessibility — all critical for banking apps.

---

## Learning Path

### Day 1-2: Autocomplete Component
- Study debouncing patterns
- Implement keyboard navigation
- Handle async state properly
- Add accessibility features

### Day 3-4: Infinite Scroll
- Learn IntersectionObserver
- Implement pagination logic
- Handle loading states
- Optimize performance

### Day 5-6: Advanced Fetch Hook
- Add cancellation
- Implement retry logic
- Add caching layer
- Write comprehensive tests

### Day 7: Integration & Review
- Combine all patterns
- Build a search page with both features
- Review common mistakes
- Practice timing

---

## Key Concepts to Master

### 1. Debouncing API Calls

**Problem:** User types "react" - 5 API calls (r, re, rea, reac, react)

**Solution:**
```typescript
const [search, setSearch] = useState('');
const debouncedSearch = useDebounce(search, 300);

useEffect(() => {
  if (debouncedSearch) {
    fetchResults(debouncedSearch);
  }
}, [debouncedSearch]);
```

---

### 2. Request Cancellation

**Problem:** User types "react" then "vue" quickly. React results return after Vue, showing wrong results.

**Solution:**
```typescript
useEffect(() => {
  const controller = new AbortController();
  
  fetch(url, { signal: controller.signal })
    .then(/* ... */);
  
  return () => controller.abort(); // Cancel on cleanup
}, [url]);
```

---

### 3. Keyboard Navigation

**Essential Keys:**
- `ArrowDown` - Next item
- `ArrowUp` - Previous item
- `Enter` - Select item
- `Escape` - Close
- `Tab` - Move to next field

```typescript
const handleKeyDown = (e: KeyboardEvent) => {
  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
      break;
    case 'ArrowUp':
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
      break;
    case 'Enter':
      e.preventDefault();
      if (selectedIndex >= 0) {
        onSelect(results[selectedIndex]);
      }
      break;
    case 'Escape':
      onClose();
      break;
  }
};
```

---

### 4. IntersectionObserver Pattern

```typescript
const observerRef = useRef<IntersectionObserver>();
const sentinelRef = useRef<HTMLDivElement>(null);

useEffect(() => {
  observerRef.current = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting && hasMore && !loading) {
        loadMore();
      }
    },
    { threshold: 1.0 }
  );

  if (sentinelRef.current) {
    observerRef.current.observe(sentinelRef.current);
  }

  return () => observerRef.current?.disconnect();
}, [hasMore, loading]);
```

---

## Common Interview Questions (Week 2)

### Q: How do you prevent race conditions in async requests?

**A:** Use AbortController to cancel previous requests, or use a request ID to ignore stale responses:

```typescript
const requestIdRef = useRef(0);

useEffect(() => {
  const requestId = ++requestIdRef.current;
  
  fetchData().then(data => {
    // Only update if this is still the latest request
    if (requestId === requestIdRef.current) {
      setData(data);
    }
  });
}, [query]);
```

---

### Q: Why use IntersectionObserver instead of scroll events?

**A:** 
- **Performance:** Scroll events fire very frequently (60fps). IntersectionObserver is throttled by the browser.
- **Accuracy:** IntersectionObserver handles edge cases (nested scrolling, transforms) automatically.
- **Battery:** Less CPU usage on mobile devices.

---

### Q: How do you handle autocomplete with slow APIs?

**A:**
- Debounce input (300-500ms)
- Show loading indicator
- Cache results
- Cancel previous requests
- Show "still searching..." after timeout

```typescript
const [search, setSearch] = useState('');
const debouncedSearch = useDebounce(search, 300);

useEffect(() => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => setSlowApi(true), 2000);
  
  fetch(url, { signal: controller.signal })
    .then(/* ... */)
    .finally(() => {
      clearTimeout(timeoutId);
      setSlowApi(false);
    });
  
  return () => {
    controller.abort();
    clearTimeout(timeoutId);
  };
}, [debouncedSearch]);
```

---

## Real Karat Interview Example

**Problem:** Build an autocomplete search component.

**Time:** 45 minutes

**Requirements:**
- Fetch from `/api/search?q=${query}`
- Debounce input
- Show loading spinner
- Handle keyboard navigation
- Click item to select

**Evaluation Criteria:**
- ✅ Working debounce
- ✅ Proper async handling
- ✅ Keyboard navigation
- ✅ Loading states
- ✅ Clean code
- ✅ TypeScript types

**See [Exercise 4](./exercise-4-autocomplete/README.md) for full solution.**

---

## Mistakes to Avoid

### ❌ Not canceling requests
```typescript
// Bad - causes race conditions
useEffect(() => {
  fetch(url).then(setData);
}, [url]);
```

### ✅ Correct
```typescript
// Good - cancels previous
useEffect(() => {
  const controller = new AbortController();
  fetch(url, { signal: controller.signal }).then(setData);
  return () => controller.abort();
}, [url]);
```

---

### ❌ Not debouncing
```typescript
// Bad - API call on every keystroke
<input onChange={(e) => fetchResults(e.target.value)} />
```

### ✅ Correct
```typescript
// Good - debounced
const [search, setSearch] = useState('');
const debouncedSearch = useDebounce(search, 300);
useEffect(() => fetchResults(debouncedSearch), [debouncedSearch]);
```

---

### ❌ Not handling loading states
```typescript
// Bad - no feedback
<div>{results.map(/* ... */)}</div>
```

### ✅ Correct
```typescript
// Good - clear states
{loading && <Spinner />}
{error && <Error message={error.message} />}
{!loading && !error && results.map(/* ... */)}
```

---

## Practice Schedule

### Monday
- Read all exercise READMEs
- Study provided solutions
- Understand async patterns

### Tuesday-Wednesday
- Implement Autocomplete
- Focus on debouncing
- Add keyboard navigation

### Thursday
- Implement Infinite Scroll
- Learn IntersectionObserver
- Test with large datasets

### Friday
- Build Advanced useFetch
- Add caching and retry
- Write tests

### Weekend
- Combine patterns
- Build complete search page
- Practice timing

---

## Success Metrics

By end of Week 2, you should be able to:

✅ Implement debouncing from scratch  
✅ Handle async state properly  
✅ Use IntersectionObserver  
✅ Build keyboard navigation  
✅ Cancel requests correctly  
✅ Handle race conditions  
✅ Complete autocomplete in < 45 mins  

---

## Next Week Preview

**Week 3** covers performance optimization:
- React.memo
- useMemo and useCallback
- Virtualized lists
- Performance profiling
- Code splitting

These are CRITICAL for senior roles at finance companies.

---

**Ready?** Start with [Exercise 4: Autocomplete](./exercise-4-autocomplete/README.md)
