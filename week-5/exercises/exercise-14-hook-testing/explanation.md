# Exercise 14: Hook Testing — Explanation

## Core Concept: `renderHook`

`renderHook` is a utility from React Testing Library that lets you test hooks
without writing a throwaway component. It creates a test component internally.

```typescript
// This is equivalent to:
function TestComponent() {
  const result = useDebounce('hello', 300);
  // capture result...
}

// But without the boilerplate:
const { result } = renderHook(() => useDebounce('hello', 300));
```

---

## Pattern 1: Testing Timer-Based Hooks (useDebounce)

### The Problem
`useDebounce` uses `setTimeout` internally. Real timers make tests slow and flaky.

### The Solution: Fake Timers

```typescript
beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('debounces value changes', () => {
  const { result, rerender } = renderHook(
    ({ value }) => useDebounce(value, 300),
    { initialProps: { value: 'a' } }
  );

  rerender({ value: 'ab' });
  expect(result.current).toBe('a'); // Not updated yet

  act(() => jest.advanceTimersByTime(300));
  expect(result.current).toBe('ab'); // Now updated
});
```

**Why `act()`?** State updates triggered by `advanceTimersByTime` need to be
wrapped in `act()` so React processes them before your assertions run.

### Interview Insight
Interviewers love timer testing because it reveals:
1. Understanding of JavaScript event loop
2. Familiarity with fake timers API
3. Knowledge of React's batching behavior

---

## Pattern 2: Testing Async Hooks (useFetch)

### Mocking `fetch`

```typescript
beforeEach(() => {
  global.fetch = jest.fn();
});
```

**Why mock?** Tests should be:
- **Fast** — No real network calls
- **Deterministic** — Same results every time
- **Isolated** — Not dependent on external services

### Testing the Loading → Success Flow

```typescript
it('transitions from loading to data', async () => {
  (global.fetch as jest.Mock).mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ name: 'Test' }),
  });

  const { result } = renderHook(() => useFetch('/api/test'));

  // Initially loading
  expect(result.current.loading).toBe(true);

  // After fetch resolves
  await waitFor(() => {
    expect(result.current.loading).toBe(false);
  });

  expect(result.current.data).toEqual({ name: 'Test' });
});
```

### Testing Cleanup (AbortController)

```typescript
it('aborts on unmount', () => {
  const abortSpy = jest.fn();
  global.AbortController = jest.fn().mockImplementation(() => ({
    signal: { aborted: false },
    abort: abortSpy,
  }));

  const { unmount } = renderHook(() => useFetch('/api/slow'));
  unmount();

  expect(abortSpy).toHaveBeenCalled();
});
```

**Interview insight:** Testing cleanup shows you understand memory leak prevention —
a critical concern in production React applications.

---

## Pattern 3: Testing Storage Hooks (useLocalStorage)

### Setup

```typescript
beforeEach(() => localStorage.clear());
```

### Testing Corrupted Data

```typescript
it('handles corrupted storage gracefully', () => {
  localStorage.setItem('key', 'not{valid}json');

  const { result } = renderHook(() =>
    useLocalStorage('key', 'fallback')
  );

  expect(result.current[0]).toBe('fallback');
});
```

**Interview insight:** Testing error paths (not just happy paths) demonstrates
defensive programming skills.

---

## Pattern 4: Testing Reference Stability

```typescript
it('toggle function is memoized', () => {
  const { result, rerender } = renderHook(() => useToggle());
  const firstRef = result.current[1];

  rerender();
  expect(result.current[1]).toBe(firstRef); // Same reference
});
```

**Why it matters:** If the toggle function creates a new reference each render,
any component using it as a dependency (in `useEffect`, `useMemo`, etc.) will
re-run unnecessarily. This test catches that performance bug.

---

## Common Mistakes in Hook Testing

### ❌ Not wrapping state updates in `act()`
```typescript
// BAD — React warning, potentially flaky
result.current.toggle();
expect(result.current.value).toBe(true);

// GOOD
act(() => result.current.toggle());
expect(result.current.value).toBe(true);
```

### ❌ Using real timers for debounce tests
```typescript
// BAD — Slow and flaky
await new Promise(resolve => setTimeout(resolve, 500));

// GOOD — Instant and deterministic
act(() => jest.advanceTimersByTime(500));
```

### ❌ Not cleaning up mocks
```typescript
// BAD — Leaks between tests
global.fetch = jest.fn();

// GOOD
afterEach(() => jest.restoreAllMocks());
```

### ❌ Testing implementation instead of behavior
```typescript
// BAD — Tests internal state shape
expect(result.current.__internalTimer).toBeDefined();

// GOOD — Tests observable behavior
expect(result.current).toBe('debounced value');
```

---

## Hook Testing Decision Tree

```
Is your hook synchronous?
├── YES → Use renderHook + act
│   ├── Does it use timers?
│   │   ├── YES → jest.useFakeTimers()
│   │   └── NO  → Just act() for state updates
│   └── Does it use refs?
│       └── Test via rerender()
└── NO → Use renderHook + waitFor
    ├── Does it fetch data?
    │   └── Mock global.fetch
    └── Does it use AbortController?
        └── Mock AbortController, test unmount
```
