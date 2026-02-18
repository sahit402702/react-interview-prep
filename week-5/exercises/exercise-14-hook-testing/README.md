# Exercise 14: Hook Testing

## Objective
Test custom hooks in isolation using `renderHook` from React Testing Library.

---

## Why Test Hooks Separately?

Hooks contain reusable logic that multiple components depend on. A bug in
`useDebounce` could break the Autocomplete, search, and filter components
simultaneously. Testing hooks in isolation gives you:

1. **Faster feedback** — No need to render full components
2. **Better coverage** — Test edge cases hard to trigger through UI
3. **Confidence in refactoring** — Change hook internals freely

---

## Hooks to Test

### 1. useDebounce
- Returns initial value immediately
- Debounces rapid changes (only latest value after delay)
- Resets timer when value changes
- Cleans up on unmount

### 2. useToggle
- Starts with initial value (default: false)
- Toggle function flips the value
- Toggle function reference is stable (memoized)

### 3. useFetch
- Starts in loading state
- Returns data on successful fetch
- Returns error on failed fetch
- Cancels request on unmount (AbortController)

### 4. useLocalStorage
- Returns initial value when key not in storage
- Returns stored value when key exists
- Updates localStorage when value changes
- Handles JSON parse errors

### 5. usePrevious
- Returns undefined on first render
- Returns previous value after update

---

## Key Testing Concepts

### `renderHook`
```typescript
const { result } = renderHook(() => useToggle(false));
// result.current contains the return value of the hook
```

### `act`
State updates must be wrapped in `act`:
```typescript
act(() => {
  result.current[1](); // toggle function
});
```

### `rerender`
Simulate prop changes:
```typescript
const { result, rerender } = renderHook(
  ({ value }) => useDebounce(value, 300),
  { initialProps: { value: 'hello' } }
);

rerender({ value: 'world' });
```

### Fake Timers
For debounce/throttle hooks:
```typescript
jest.useFakeTimers();
act(() => jest.advanceTimersByTime(300));
jest.useRealTimers();
```

---

## Evaluation Criteria

| Criteria | Weight |
|----------|--------|
| Hook behavior coverage | 30% |
| Timer testing (useDebounce) | 20% |
| Async testing (useFetch) | 20% |
| Cleanup / unmount testing | 15% |
| Code quality | 15% |
