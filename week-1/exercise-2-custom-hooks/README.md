# Exercise 2: Custom Hooks Library

## Problem Statement

Build a **library of 6 essential custom hooks** from scratch. These hooks are commonly asked in senior React interviews because they test your understanding of React's internal mechanisms.

**Why this is asked:**
- Tests deep understanding of hooks
- Shows you can write reusable abstractions
- Demonstrates knowledge of React lifecycle
- Proves you understand closures and refs

---

## Time Limit

**Interview Setting:** 40-50 minutes (all 6 hooks)  
**Practice:** 2-3 hours for complete, tested implementation

---

## Required Hooks

### 1. useDebounce ⭐⭐⭐
Delays updating a value until after a specified time has passed.

**Signature:**
```typescript
function useDebounce<T>(value: T, delay: number): T
```

**Use Case:**
```typescript
const [search, setSearch] = useState('');
const debouncedSearch = useDebounce(search, 500);

// Only makes API call 500ms after user stops typing
useEffect(() => {
  fetchResults(debouncedSearch);
}, [debouncedSearch]);
```

**Importance:** CRITICAL - Asked in 60% of interviews

---

### 2. useThrottle ⭐⭐
Limits how often a value can update.

**Signature:**
```typescript
function useThrottle<T>(value: T, interval: number): T
```

**Use Case:**
```typescript
const [scrollY, setScrollY] = useState(0);
const throttledScrollY = useThrottle(scrollY, 200);

// Only updates every 200ms instead of every scroll event
```

**Importance:** HIGH - Asked in 40% of interviews

---

### 3. useFetch ⭐⭐⭐
Generic data fetching hook with loading, error, and data states.

**Signature:**
```typescript
function useFetch<T>(url: string, options?: RequestInit): {
  data: T | null;
  loading: boolean;
  error: Error | null;
  refetch: () => void;
}
```

**Use Case:**
```typescript
const { data, loading, error, refetch } = useFetch<User[]>('/api/users');

if (loading) return <Spinner />;
if (error) return <Error message={error.message} />;
return <UserList users={data} />;
```

**Importance:** CRITICAL - Asked in 70% of interviews

---

### 4. useLocalStorage ⭐⭐
Syncs state with localStorage.

**Signature:**
```typescript
function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T) => void]
```

**Use Case:**
```typescript
const [theme, setTheme] = useLocalStorage('theme', 'light');

// Persists automatically to localStorage
setTheme('dark');
```

**Importance:** HIGH - Asked in 50% of interviews

---

### 5. usePrevious ⭐⭐
Returns the previous value of a variable.

**Signature:**
```typescript
function usePrevious<T>(value: T): T | undefined
```

**Use Case:**
```typescript
const [count, setCount] = useState(0);
const previousCount = usePrevious(count);

// Compare current vs previous
console.log(`Changed from ${previousCount} to ${count}`);
```

**Importance:** MEDIUM - Asked in 30% of interviews

---

### 6. useToggle ⭐
Simplifies boolean state toggling.

**Signature:**
```typescript
function useToggle(initialValue?: boolean): [boolean, () => void]
```

**Use Case:**
```typescript
const [isOpen, toggleOpen] = useToggle(false);

<button onClick={toggleOpen}>
  {isOpen ? 'Close' : 'Open'}
</button>
```

**Importance:** MEDIUM - Asked in 25% of interviews

---

## What Interviewers Look For

### 1. Understanding of useEffect
- Correct dependency arrays
- Proper cleanup functions
- Understanding of when effects run

### 2. Understanding of useRef
- When to use ref vs state
- How refs persist between renders
- Avoiding re-renders with refs

### 3. Understanding of Closures
- Stale closure problems
- How to capture current values
- When to use functional updates

### 4. TypeScript Generics
- Generic type parameters
- Type inference
- Proper typing of return values

### 5. Edge Cases
- Cleanup on unmount
- Handling async operations
- Memory leak prevention

---

## Implementation Approach

### Priority Order (if time-limited):
1. useDebounce (most common)
2. useFetch (second most common)
3. useLocalStorage
4. usePrevious
5. useThrottle
6. useToggle

### Time Allocation (45 mins total):
- useDebounce: 10 mins
- useFetch: 12 mins
- useLocalStorage: 8 mins
- usePrevious: 5 mins
- useThrottle: 7 mins
- useToggle: 3 mins

---

## Common Patterns

### Pattern 1: Timer Cleanup
```typescript
useEffect(() => {
  const timer = setTimeout(() => {
    // Do something
  }, delay);
  
  return () => clearTimeout(timer); // ALWAYS cleanup!
}, [deps]);
```

### Pattern 2: Using Refs to Avoid Dependencies
```typescript
const ref = useRef(value);

useEffect(() => {
  ref.current = value; // Update ref without triggering effect
});

useEffect(() => {
  // Use ref.current - doesn't need value in deps
}, []);
```

### Pattern 3: Functional State Updates
```typescript
// Bad - depends on current state
setState(state + 1);

// Good - uses functional update
setState(prev => prev + 1);
```

---

## Common Mistakes

### ❌ Mistake 1: Missing Cleanup
```typescript
// Bad - memory leak!
useEffect(() => {
  setTimeout(() => setDebouncedValue(value), delay);
}, [value, delay]);
```

### ✅ Correct
```typescript
// Good - clears timer
useEffect(() => {
  const timer = setTimeout(() => setDebouncedValue(value), delay);
  return () => clearTimeout(timer);
}, [value, delay]);
```

---

### ❌ Mistake 2: Stale Closures
```typescript
// Bad - captures stale value
useEffect(() => {
  const interval = setInterval(() => {
    console.log(count); // Always logs initial value!
  }, 1000);
  return () => clearInterval(interval);
}, []); // Empty deps - closure problem
```

### ✅ Correct
```typescript
// Good - uses ref
const countRef = useRef(count);
useEffect(() => { countRef.current = count; });

useEffect(() => {
  const interval = setInterval(() => {
    console.log(countRef.current); // Always current value
  }, 1000);
  return () => clearInterval(interval);
}, []);
```

---

### ❌ Mistake 3: Not Handling localStorage Errors
```typescript
// Bad - can throw in private browsing
localStorage.setItem(key, JSON.stringify(value));
```

### ✅ Correct
```typescript
// Good - handles errors
try {
  localStorage.setItem(key, JSON.stringify(value));
} catch (error) {
  console.error('localStorage error:', error);
}
```

---

## Interview Tips

### If Asked to Implement All 6:
- Start with useDebounce (most important)
- Explain your approach first
- Write type signatures first
- Implement core logic
- Add cleanup
- Mention edge cases you'd handle

### If Running Out of Time:
- Skip useToggle (simplest)
- Focus on useDebounce and useFetch
- Explain what you'd add with more time

### Communication Points:
- "I'm using useRef here to avoid recreating the timer"
- "I'm cleaning up the timer to prevent memory leaks"
- "I'm using a functional update here to avoid stale closures"
- "I'm using a generic to make this reusable"

---

## Real Interview Example

**Interviewer:** "Implement useDebounce hook."

**Expected Time:** 10 minutes

**What they want to see:**
1. Correct use of useState
2. Correct use of useEffect
3. Timer cleanup
4. Proper dependencies
5. Generic TypeScript

**See [solution/useDebounce.ts](./solution/useDebounce.ts) for complete implementation.**

---

## Testing Checklist

Before submitting, verify:

- ✅ useDebounce delays updates
- ✅ useDebounce cleans up timers
- ✅ useFetch handles loading states
- ✅ useFetch handles errors
- ✅ useLocalStorage persists data
- ✅ useLocalStorage handles JSON errors
- ✅ usePrevious returns previous value
- ✅ useThrottle limits updates
- ✅ useToggle toggles boolean
- ✅ No memory leaks
- ✅ TypeScript compiles without errors

---

## Complete Solutions

See the `solution/` directory for:
- [useDebounce.ts](./solution/useDebounce.ts)
- [useThrottle.ts](./solution/useThrottle.ts)
- [useFetch.ts](./solution/useFetch.ts)
- [useLocalStorage.ts](./solution/useLocalStorage.ts)
- [usePrevious.ts](./solution/usePrevious.ts)
- [useToggle.ts](./solution/useToggle.ts)
- [index.ts](./solution/index.ts) - All hooks exported
- [hooks.test.ts](./solution/hooks.test.ts) - Comprehensive tests

See [explanation.md](./explanation.md) for detailed walkthrough.

---

## Follow-Up Questions

**Q: What's the difference between debounce and throttle?**  
A: Debounce waits for silence (delay after last call). Throttle limits frequency (max one call per interval).

**Q: When would you use useRef instead of useState?**  
A: When you need to store a value that doesn't trigger re-renders, like timer IDs or DOM references.

**Q: How do you prevent memory leaks in useEffect?**  
A: Always return a cleanup function that cancels timers, subscriptions, and async operations.

**Q: Why is useFetch better than just using fetch in useEffect?**  
A: Encapsulation, reusability, consistent error handling, loading states, cancellation support.

---

## Next Steps

1. Implement each hook yourself (don't peek!)
2. Write tests for each hook
3. Compare with provided solutions
4. Practice explaining each hook
5. Time yourself implementing all 6

---

**Ready to code?** Start with [solution/useDebounce.ts](./solution/useDebounce.ts) after attempting yourself.
