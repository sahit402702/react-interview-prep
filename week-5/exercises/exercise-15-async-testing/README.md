# Exercise 15: Async UI Testing

## Objective
Test the Autocomplete component from Week 2 — the most challenging testing
exercise because it combines async operations, debouncing, keyboard
navigation, and DOM interaction.

---

## Why This Is Hard

The Autocomplete component involves:
1. **Debounced input** — Typing triggers a delayed API call
2. **Async results** — API returns data asynchronously
3. **Keyboard navigation** — Arrow keys navigate the dropdown
4. **Focus management** — Click outside closes dropdown
5. **Race conditions** — Fast typing can cause stale results

Each of these needs careful testing with different strategies.

---

## What to Test

### Tier 1: Basic Rendering
- [ ] Renders input with placeholder
- [ ] Input accepts typed text
- [ ] No dropdown visible initially

### Tier 2: API Integration
- [ ] Calls fetchSuggestions after typing
- [ ] Shows loading indicator during fetch
- [ ] Displays results from API
- [ ] Shows "no results" when API returns empty array
- [ ] Shows error state on API failure

### Tier 3: Debounce Behavior
- [ ] Does NOT call API on every keystroke
- [ ] Calls API after debounce delay
- [ ] Only calls API once for rapid typing

### Tier 4: User Interaction
- [ ] Clicking a result calls onSelect
- [ ] Clicking a result closes dropdown
- [ ] Clicking a result fills input with selection
- [ ] Escape closes dropdown
- [ ] Click outside closes dropdown

### Tier 5: Keyboard Navigation
- [ ] ArrowDown highlights next item
- [ ] ArrowUp highlights previous item
- [ ] Enter selects highlighted item
- [ ] Highlight wraps around at boundaries

---

## Testing Strategies

### Handling Debounce in Tests

**Option A: Set debounce to 0 in tests**
```typescript
render(<Autocomplete debounceMs={0} />);
```

**Option B: Use fake timers**
```typescript
jest.useFakeTimers();
const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
```

### Handling Async Results
```typescript
// Wait for element to appear
await screen.findByText('London');

// Or use waitFor for complex assertions
await waitFor(() => {
  expect(screen.getByText('London')).toBeInTheDocument();
});
```

### Testing "Click Outside"
```typescript
// Click on the document body
await user.click(document.body);
// Or render a sibling element and click it
```

---

## Evaluation Criteria

| Criteria | Weight |
|----------|--------|
| Async testing patterns | 30% |
| Keyboard navigation tests | 25% |
| Debounce handling | 20% |
| Edge cases (empty, error) | 15% |
| Test readability | 10% |
