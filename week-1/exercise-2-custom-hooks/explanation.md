# Custom Hooks Library - Detailed Explanation

## Architecture Overview

Custom hooks are the primary mechanism for **extracting and reusing stateful logic** in React. Each hook in this library follows a consistent pattern:

1. **Single Responsibility** — One hook does one thing well
2. **TypeScript Generics** — Type-safe for any data shape
3. **Cleanup** — Prevents memory leaks on unmount
4. **Composability** — Hooks can use other hooks

---

## Hook-by-Hook Deep Dive

### 1. useDebounce — The Most Important Hook ⭐⭐⭐

#### What It Does
Delays updating a value until a specified period of inactivity. If the value changes again before the delay expires, the timer resets.

#### How It Works (Step by Step)

```
User types: "r" → "re" → "rea" → "reac" → "react"
Timeline:   0ms   50ms   100ms   150ms    200ms

With useDebounce(value, 300):
- At 0ms: Timer starts (will fire at 300ms)
- At 50ms: Timer resets (will fire at 350ms)
- At 100ms: Timer resets (will fire at 400ms)
- At 150ms: Timer resets (will fire at 450ms)
- At 200ms: Timer resets (will fire at 500ms)
- At 500ms: ✅ Debounced value updates to "react"

Result: Only 1 API call instead of 5!
```

#### Implementation Breakdown

```typescript
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    // Start a new timer every time value changes
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // CRITICAL: Cleanup clears the previous timer
    // This is what makes debouncing work!
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}
```

**Why This Works:**
1. Every time `value` changes, useEffect's cleanup runs first (clears old timer)
2. Then a new timer is set
3. Only when `value` stops changing for `delay` ms does the timer fire
4. The debounced value then updates, triggering dependents

#### Interview Talking Points
- "I chose `setTimeout` over `requestAnimationFrame` because we want a specific delay, not frame-based timing"
- "The cleanup function prevents memory leaks if the component unmounts"
- "Generic type `<T>` ensures this works with strings, objects, numbers — any type"

---

### 2. useThrottle — Rate Limiting ⭐⭐

#### Debounce vs Throttle

| Aspect | Debounce | Throttle |
|--------|----------|----------|
| **When it fires** | After silence | At regular intervals |
| **Use case** | Search input | Scroll position |
| **Behavior** | Waits for user to stop | Updates at max frequency |
| **Example** | API search | Scroll animation |

```
Scroll events: ||||||||||||||||||||||||||||  (every ~16ms)

Debounce(200ms): ........................X   (only fires once at end)
Throttle(200ms): X.....X.....X.....X....X   (fires every 200ms)
```

#### Implementation Breakdown

```typescript
function useThrottle<T>(value: T, interval: number): T {
  const [throttledValue, setThrottledValue] = useState<T>(value);
  const lastExecuted = useRef<number>(Date.now());

  useEffect(() => {
    const now = Date.now();
    const timeSinceLastExecution = now - lastExecuted.current;

    if (timeSinceLastExecution >= interval) {
      // Enough time passed → update immediately
      setThrottledValue(value);
      lastExecuted.current = now;
    } else {
      // Too soon → schedule for later
      const timer = setTimeout(() => {
        setThrottledValue(value);
        lastExecuted.current = Date.now();
      }, interval - timeSinceLastExecution);

      return () => clearTimeout(timer);
    }
  }, [value, interval]);

  return throttledValue;
}
```

**Why `useRef` for `lastExecuted`?**
- `useRef` persists across renders without causing re-renders
- `useState` would cause an infinite loop (state change → re-render → effect → state change...)
- `useRef.current` is mutable and survives re-renders

---

### 3. useFetch — Data Fetching ⭐⭐⭐

#### The 3 States of Data Fetching

Every async operation has exactly 3 states:
```
Loading  →  Success (data)
         →  Error (error message)
```

#### Critical Feature: Request Cancellation

```typescript
useEffect(() => {
  const abortController = new AbortController();

  fetch(url, { signal: abortController.signal })
    .then(res => res.json())
    .then(setData)
    .catch(err => {
      // IMPORTANT: Don't set error for aborted requests
      if (err.name !== 'AbortError') {
        setError(err);
      }
    });

  // Cleanup: Cancel the request if component unmounts or URL changes
  return () => abortController.abort();
}, [url]);
```

**Why AbortController?**
- Prevents race conditions when URL changes rapidly
- Prevents state updates on unmounted components
- Saves bandwidth by canceling unnecessary requests
- Built into the Fetch API — no library needed

#### The Refetch Pattern

```typescript
const [refetchIndex, setRefetchIndex] = useState(0);

const refetch = useCallback(() => {
  setRefetchIndex(prev => prev + 1);
}, []);

useEffect(() => {
  // fetch logic...
}, [url, refetchIndex]); // refetchIndex forces re-fetch
```

**Why a counter instead of a boolean?**
- A boolean toggle only gives you 2 states
- A counter ensures every `refetch()` call triggers a new fetch
- `useCallback` memoizes the function to prevent unnecessary re-renders

---

### 4. useLocalStorage — Persistent State ⭐⭐

#### Key Design Decisions

**1. Lazy Initialization:**
```typescript
const [storedValue, setStoredValue] = useState<T>(() => {
  const item = window.localStorage.getItem(key);
  return item ? JSON.parse(item) : initialValue;
});
```
Using a function in `useState` ensures localStorage is only read once on mount, not on every render.

**2. SSR Safety:**
```typescript
if (typeof window === 'undefined') {
  return initialValue;
}
```
Next.js and other SSR frameworks render on the server where `window` doesn't exist.

**3. Functional Updates:**
```typescript
const setValue = (value: T | ((prev: T) => T)) => {
  const valueToStore = value instanceof Function ? value(storedValue) : value;
  // ...
};
```
This mirrors `useState`'s API — allowing both direct values and updater functions.

**4. Cross-Tab Sync:**
```typescript
useEffect(() => {
  const handleStorageChange = (e: StorageEvent) => {
    if (e.key === key && e.newValue) {
      setStoredValue(JSON.parse(e.newValue));
    }
  };
  window.addEventListener('storage', handleStorageChange);
  return () => window.removeEventListener('storage', handleStorageChange);
}, [key]);
```
This enables state synchronization across browser tabs — a production-quality feature that impresses interviewers.

---

### 5. usePrevious — Value History ⭐

#### The Timing Trick

```
Render cycle:
1. Component renders with new value
2. usePrevious returns ref.current (still the OLD value)
3. useEffect runs AFTER render, updates ref.current to NEW value
4. Next render: ref.current now holds what was "new" — now it's "previous"
```

```typescript
function usePrevious<T>(value: T): T | undefined {
  const ref = useRef<T>();

  useEffect(() => {
    ref.current = value; // Updates AFTER render
  }, [value]);

  return ref.current; // Returns value from BEFORE this render's effect
}
```

**Why `useRef` instead of `useState`?**
- `useState` would cause an extra re-render
- `useRef` updates silently — no re-render triggered
- The value is available synchronously on next render

---

### 6. useToggle — Simple But Instructive ⭐

#### Why It Matters

```typescript
// Without useToggle
const [isOpen, setIsOpen] = useState(false);
const toggle = () => setIsOpen(!isOpen); // ⚠️ Stale closure risk!

// With useToggle
const [isOpen, toggle] = useToggle(false);
// toggle uses functional update internally — always correct
```

**The Stale Closure Problem:**
```typescript
// ❌ DANGEROUS
const toggle = () => setIsOpen(!isOpen);
// If called multiple times rapidly, `isOpen` might be stale

// ✅ SAFE (inside useToggle)
const toggle = useCallback(() => {
  setValue(prev => !prev); // Functional update — always uses latest value
}, []);
```

---

## Common Interview Questions About Hooks

### Q: When should you create a custom hook?
**A:** When you have:
1. Stateful logic shared between 2+ components
2. Complex useEffect logic that needs encapsulation
3. A pattern that would benefit from a clean API
4. Side effects that need proper cleanup

### Q: What are the rules of hooks?
**A:**
1. Only call hooks at the top level (not in loops, conditions, or nested functions)
2. Only call hooks from React functions (components or other hooks)
3. Custom hooks must start with "use"

### Q: How do you test custom hooks?
**A:** Using `renderHook` from `@testing-library/react`:
```typescript
import { renderHook, act } from '@testing-library/react';

test('useToggle', () => {
  const { result } = renderHook(() => useToggle(false));
  
  expect(result.current[0]).toBe(false);
  
  act(() => {
    result.current[1](); // Call toggle
  });
  
  expect(result.current[0]).toBe(true);
});
```

### Q: How do you handle cleanup in hooks?
**A:** Return a cleanup function from `useEffect`:
```typescript
useEffect(() => {
  const timer = setTimeout(callback, delay);
  const controller = new AbortController();
  
  return () => {
    clearTimeout(timer);
    controller.abort();
  };
}, [dependency]);
```

---

## Performance Considerations

| Hook | Re-render Trigger | Optimization |
|------|-------------------|--------------|
| useDebounce | Only after delay expires | Reduces API calls |
| useThrottle | At most every `interval` ms | Limits update frequency |
| useFetch | On data/loading/error change | AbortController prevents unnecessary updates |
| useLocalStorage | On value change | Lazy initialization |
| usePrevious | Never (uses ref) | Zero extra renders |
| useToggle | On toggle | Memoized toggle function |

---

## Production Enhancements

If you have extra time in an interview, mention these improvements:

1. **useDebounce** — Add a `maxWait` option for guaranteed updates
2. **useFetch** — Add response caching with a Map
3. **useLocalStorage** — Add schema validation with Zod
4. **useThrottle** — Add leading/trailing edge options
5. **useFetch** — Add retry logic with exponential backoff

---

## Summary

These 6 hooks cover the most common interview scenarios:
- **useDebounce** — Search optimization (⭐ most asked)
- **useFetch** — Data fetching lifecycle (⭐ second most asked)
- **useLocalStorage** — State persistence
- **useThrottle** — Event rate limiting
- **usePrevious** — Value comparison
- **useToggle** — Boolean state management

Master all 6, and you'll handle any hooks-related interview question confidently.
