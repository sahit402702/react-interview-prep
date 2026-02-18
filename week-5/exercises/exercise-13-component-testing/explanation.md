# Exercise 13: Component Testing — Explanation

## Why Component Testing Matters in Interviews

Interviewers use component testing to assess:
1. **Understanding of React's rendering model** — You know what triggers re-renders
2. **User-centric thinking** — You test what users see, not internal state
3. **Attention to edge cases** — Empty states, loading, errors
4. **Accessibility awareness** — Using `getByRole` shows you think about a11y

---

## Key Patterns Explained

### 1. Test Structure: Arrange-Act-Assert

Every test follows this pattern:

```typescript
it('sorts ascending on first click', async () => {
  // ARRANGE — Set up the component
  const user = userEvent.setup();
  render(<DataTable data={testUsers} columns={columns} />);

  // ACT — Simulate user behavior
  await user.click(screen.getByText('Name'));

  // ASSERT — Check the outcome
  const rows = screen.getAllByRole('row');
  expect(within(rows[1]).getByText('Alice')).toBeInTheDocument();
});
```

### 2. Query Priority

React Testing Library provides queries in order of preference:

| Priority | Method | When to Use |
|----------|--------|-------------|
| 1 | `getByRole` | Buttons, links, headings, inputs |
| 2 | `getByLabelText` | Form inputs with labels |
| 3 | `getByPlaceholderText` | Inputs (when no label) |
| 4 | `getByText` | Static text content |
| 5 | `getByDisplayValue` | Input current values |
| 6 | `getByAltText` | Images |
| 7 | `getByTitle` | Title attributes |
| 8 | `getByTestId` | **Last resort** — means your UI isn't accessible |

**Interview insight:** Using `getByRole` everywhere signals to the interviewer that you
understand accessibility. Using `getByTestId` everywhere signals you don't.

### 3. `userEvent` vs `fireEvent`

```typescript
// ❌ fireEvent — dispatches a DOM event directly
fireEvent.click(button);

// ✅ userEvent — simulates real user interaction
// Fires: pointerDown → mouseDown → pointerUp → mouseUp → click → focus
await user.click(button);
```

`userEvent` catches bugs that `fireEvent` misses:
- Focus management issues
- Event handler ordering bugs
- Keyboard interaction problems

### 4. `within()` — Scoping Queries

When testing a table, you need to assert values in specific rows:

```typescript
const rows = screen.getAllByRole('row');
const firstDataRow = rows[1]; // Skip header

// Without within — might match text in any row
screen.getByText('Alice'); // Could be in any row!

// With within — scoped to specific row
within(firstDataRow).getByText('Alice'); // Definitely in row 1
```

### 5. Testing Callbacks

```typescript
it('calls onRowClick with correct data', async () => {
  const handleClick = jest.fn();
  render(<DataTable onRowClick={handleClick} data={data} columns={columns} />);

  await user.click(screen.getByText('Alice'));

  // Check it was called once
  expect(handleClick).toHaveBeenCalledTimes(1);

  // Check it received correct data
  expect(handleClick).toHaveBeenCalledWith(
    expect.objectContaining({ name: 'Alice' })
  );
});
```

**Why `expect.objectContaining`?** It's more resilient than exact matching —
your test won't break if the data object gets new fields.

---

## Common Interview Questions About This Test

### Q: "Why don't you test internal state?"
**A:** "React Testing Library encourages testing from the user's perspective.
Internal state is an implementation detail. If I refactor the component to use
`useReducer` instead of `useState`, the tests should still pass because the
user-facing behavior hasn't changed."

### Q: "How do you decide what to test?"
**A:** "I follow the testing trophy approach:
1. **Test user interactions** — clicks, typing, navigation
2. **Test rendered output** — what the user sees
3. **Test edge cases** — empty state, loading, error, boundary values
4. **Don't test** — CSS, third-party libraries, implementation details"

### Q: "Why not use snapshot testing?"
**A:** "Snapshot tests are fragile and don't convey intent. They fail on any
change, which leads developers to mindlessly update them. Explicit assertions
like `expect(screen.getByText('Alice')).toBeInTheDocument()` clearly communicate
what behavior the test is protecting."

### Q: "How do you handle flaky tests?"
**A:** "I avoid flakiness by:
1. Using `findBy` queries for async content (auto-retries)
2. Using `waitFor` with specific assertions
3. Avoiding arbitrary `setTimeout` in tests
4. Using fake timers for debounce/throttle
5. Mocking network requests deterministically"

---

## Test Organization Best Practices

```
__tests__/
  DataTable/
    DataTable.test.tsx         # Main test file
    DataTable.sorting.test.tsx # Complex feature gets its own file
    testUtils.ts               # Shared test helpers
    fixtures.ts                # Shared test data
```

**Or co-located (preferred):**
```
DataTable/
  DataTable.tsx
  DataTable.css
  DataTable.test.tsx
  DataTable.stories.tsx  # If using Storybook
```

---

## Coverage Targets

| Metric | Target | Why |
|--------|--------|-----|
| Statement | 80% | Reasonable for UI code |
| Branch | 75% | Cover main paths + key edges |
| Function | 90% | Every exported function |
| Line | 80% | Consistent with statement |

**Interview insight:** Don't chase 100% coverage. It's diminishing returns.
Focus on covering critical paths and edge cases.
