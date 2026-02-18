# Exercise 15: Async UI Testing — Explanation

## Why Async Testing Is the Hardest Part

Async UI testing combines three challenging areas:
1. **Timing** — When does the API call happen? When do results render?
2. **User simulation** — Typing, clicking, keyboard navigation
3. **State management** — Loading → success/error transitions

Mastering this exercise demonstrates senior-level React testing skills.

---

## Strategy 1: Handling Debounce in Tests

### Option A: Zero Debounce (Recommended for most tests)
```typescript
<Autocomplete debounceMs={0} />
```

**Pros:** Simpler tests, no fake timers needed
**Cons:** Doesn't test the debounce behavior itself

### Option B: Fake Timers (For testing debounce specifically)
```typescript
jest.useFakeTimers();
const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

await user.type(input, 'Lon');
act(() => jest.advanceTimersByTime(300));
```

**Key:** Pass `advanceTimers` to `userEvent.setup()` so userEvent can advance
timers for its internal delays (like between keystrokes).

### Best Practice
- Use Option A for 90% of tests (keeps them simple)
- Use Option B for 1-2 tests specifically about debounce behavior

---

## Strategy 2: Async Query Methods

React Testing Library provides three categories of queries:

| Type | Method | Behavior |
|------|--------|----------|
| **get** | `getByText` | Synchronous, throws if not found |
| **query** | `queryByText` | Synchronous, returns null if not found |
| **find** | `findByText` | Async, retries until found (or timeout) |

### When to Use Each

```typescript
// Element should be there RIGHT NOW
expect(screen.getByText('Search')).toBeInTheDocument();

// Element should NOT be there
expect(screen.queryByText('Loading')).not.toBeInTheDocument();

// Element will appear AFTER async operation
const result = await screen.findByText('London');
```

### `findBy` vs `waitFor`

```typescript
// findBy — shorthand for a single element
const element = await screen.findByText('London');

// waitFor — for complex assertions or multiple elements
await waitFor(() => {
  expect(screen.getByText('London')).toBeInTheDocument();
  expect(screen.getByText('Liverpool')).toBeInTheDocument();
});
```

---

## Strategy 3: Testing Keyboard Navigation

### The Setup Pattern

```typescript
async function setupWithResults() {
  const user = userEvent.setup();
  mockFetch.mockResolvedValue(mockCities);
  renderAutocomplete();

  await user.type(screen.getByPlaceholderText('Search...'), 'L');
  await screen.findByText('London'); // Wait for results

  return user;
}

it('navigates with arrow keys', async () => {
  const user = await setupWithResults();

  await user.keyboard('{ArrowDown}');
  expect(screen.getByText('London').closest('li')).toHaveClass('highlighted');

  await user.keyboard('{ArrowDown}');
  expect(screen.getByText('Liverpool').closest('li')).toHaveClass('highlighted');
});
```

### Testing Enter Selection

```typescript
it('Enter selects highlighted item', async () => {
  const user = await setupWithResults();

  await user.keyboard('{ArrowDown}');
  await user.keyboard('{Enter}');

  expect(mockOnSelect).toHaveBeenCalledWith(
    expect.objectContaining({ name: 'London' })
  );
});
```

---

## Strategy 4: Testing Race Conditions

Race conditions happen when:
1. User types "Lo" → API call #1 starts
2. User types "Lon" → API call #2 starts
3. API call #2 returns first → shows "London"
4. API call #1 returns → should NOT overwrite results

### How to Test

```typescript
it('ignores stale API responses', async () => {
  const user = userEvent.setup();

  // First query takes 500ms
  mockFetch.mockImplementationOnce(
    () => new Promise(resolve =>
      setTimeout(() => resolve([{ name: 'Lima' }]), 500)
    )
  );

  // Second query resolves immediately
  mockFetch.mockResolvedValueOnce([{ name: 'London' }]);

  renderAutocomplete();

  // Type 'Li' → starts slow request
  await user.type(input, 'Li');

  // Clear and type 'Lo' → starts fast request
  await user.clear(input);
  await user.type(input, 'Lo');

  // Wait for fast request to complete
  await screen.findByText('London');

  // Advance time so slow request completes
  act(() => jest.advanceTimersByTime(500));

  // Should still show London, not Lima
  expect(screen.getByText('London')).toBeInTheDocument();
  expect(screen.queryByText('Lima')).not.toBeInTheDocument();
});
```

### How the Component Prevents This
- **AbortController** — Cancels previous request when new one starts
- **Request ID** — Each request gets a unique ID; only the latest one updates state

---

## Strategy 5: Testing "Click Outside"

```typescript
it('closes on click outside', async () => {
  const user = userEvent.setup();
  mockFetch.mockResolvedValue([{ name: 'London' }]);

  // Render with a sibling element
  const { container } = render(
    <div>
      <Autocomplete {...props} />
      <button>Other button</button>
    </div>
  );

  await user.type(screen.getByPlaceholderText('Search...'), 'L');
  await screen.findByText('London');

  // Click outside the autocomplete
  await user.click(screen.getByText('Other button'));

  await waitFor(() => {
    expect(screen.queryByText('London')).not.toBeInTheDocument();
  });
});
```

---

## Common Interview Questions

### Q: "How do you test components that call APIs?"
**A:** "I mock the fetch function and control what it returns. This makes
tests fast, deterministic, and independent of backend availability. I test
three paths: loading, success, and error."

### Q: "How do you prevent flaky async tests?"
**A:** "I use `findBy` queries that automatically retry, `waitFor` for
complex assertions, and fake timers for time-dependent behavior. I never
use `setTimeout` or `sleep` in tests."

### Q: "How do you test accessibility in an autocomplete?"
**A:** "I verify ARIA attributes like `role='combobox'`, `aria-expanded`,
`aria-activedescendant`, and `aria-autocomplete`. I also test that
keyboard navigation works correctly since screen reader users rely on it."

### Q: "What's the hardest thing to test in this component?"
**A:** "Race conditions. When a user types quickly, multiple API calls
fire. I test that only the most recent response updates the UI by mocking
different response times and verifying the final rendered state."

---

## Test Coverage Summary

| Category | Tests | Concepts Covered |
|----------|-------|-----------------|
| Rendering | 3 | Queries, ARIA |
| API Integration | 5 | Mock fetch, async/await, findBy |
| Debounce | 2 | Fake timers, userEvent timers |
| Selection | 5 | Click, Escape, outside click |
| Keyboard | 5 | Arrow keys, Enter, highlight |
| Edge Cases | 3 | Race conditions, clear, ARIA updates |

**Total: ~23 tests** — comprehensive coverage of the most complex React component.
