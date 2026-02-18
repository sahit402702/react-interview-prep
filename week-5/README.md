# Week 5 — Testing

## Goal
Master **React Testing Library** and testing strategies that demonstrate senior-level quality. Finance companies particularly care about tested, reliable code.

---

## Overview

This week focuses on:
1. **Component Testing** — Render, interact, assert
2. **Hook Testing** — `renderHook`, `act`, async testing
3. **Integration Testing** — Testing multiple components together
4. **Mocking** — APIs, modules, timers
5. **Testing Patterns** — What to test, what not to test

---

## Exercises

### Exercise 13: Component Testing ⭐⭐⭐
**Difficulty:** Medium
**Time:** 2 hours

Write comprehensive tests for the DataTable component:
- Renders data correctly
- Sorting works (ascending, descending, reset)
- Pagination works
- Loading state displays
- Empty state displays
- Row click fires callback
- Custom render functions work

### Exercise 14: Hook Testing ⭐⭐
**Difficulty:** Medium
**Time:** 1-2 hours

Test custom hooks using `renderHook`:
- useDebounce — Timer behavior
- useFetch — Loading, success, error states
- useLocalStorage — Read/write localStorage
- useToggle — Toggle behavior

### Exercise 15: Async UI Testing ⭐⭐
**Difficulty:** Medium-Hard
**Time:** 2 hours

Test the Autocomplete component:
- Debounced API calls
- Keyboard navigation
- Result selection
- Loading and error states
- Click outside closes dropdown

---

## Key Concepts

### Testing Philosophy: Test User Behavior, Not Implementation

```typescript
// ❌ BAD: Testing implementation details
test('sets internal state when clicked', () => {
  const { result } = renderHook(() => useToggle());
  expect(result.current[0]).toBe(false);
  act(() => result.current[1]());
  expect(result.current[0]).toBe(true);
  // ↑ Testing internal state, not user behavior
});

// ✅ GOOD: Testing what the user sees
test('toggles visibility when button clicked', async () => {
  const user = userEvent.setup();
  render(<TogglePanel />);

  expect(screen.queryByText('Panel content')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /show/i }));
  expect(screen.getByText('Panel content')).toBeInTheDocument();
});
```

### The Testing Pyramid for React

```
     /‾‾‾‾‾‾‾‾‾‾‾\
    /   E2E Tests   \        ← Few (Cypress/Playwright)
   /   (full flows)   \
  /─────────────────────\
 /  Integration Tests    \    ← Some (component interactions)
/ (components + hooks)     \
/───────────────────────────\
/      Unit Tests            \  ← Many (hooks, utils, services)
/ (pure functions, hooks)      \
/‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾\
```

---

## Exercise 13: Component Testing (Solution)

```typescript
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DataTable from './DataTable';

// ---- Test data ----

interface TestUser {
  id: number;
  name: string;
  email: string;
  age: number;
}

const mockUsers: TestUser[] = [
  { id: 1, name: 'Alice', email: 'alice@test.com', age: 30 },
  { id: 2, name: 'Bob', email: 'bob@test.com', age: 25 },
  { id: 3, name: 'Charlie', email: 'charlie@test.com', age: 35 },
];

const columns = [
  { key: 'name' as const, title: 'Name', sortable: true },
  { key: 'email' as const, title: 'Email', sortable: true },
  { key: 'age' as const, title: 'Age', sortable: true },
];

// ---- Tests ----

describe('DataTable', () => {
  it('renders all data rows', () => {
    render(<DataTable data={mockUsers} columns={columns} />);

    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText('Charlie')).toBeInTheDocument();
  });

  it('renders column headers', () => {
    render(<DataTable data={mockUsers} columns={columns} />);

    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Email')).toBeInTheDocument();
    expect(screen.getByText('Age')).toBeInTheDocument();
  });

  it('shows loading state', () => {
    render(<DataTable data={[]} columns={columns} loading />);

    expect(screen.getByText(/loading/i)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows empty state when no data', () => {
    render(<DataTable data={[]} columns={columns} />);

    expect(screen.getByText(/no data/i)).toBeInTheDocument();
  });

  it('sorts ascending on first column click', async () => {
    const user = userEvent.setup();
    render(<DataTable data={mockUsers} columns={columns} />);

    await user.click(screen.getByText('Name'));

    const rows = screen.getAllByRole('row');
    // First row is header, data starts at index 1
    expect(within(rows[1]).getByText('Alice')).toBeInTheDocument();
    expect(within(rows[2]).getByText('Bob')).toBeInTheDocument();
    expect(within(rows[3]).getByText('Charlie')).toBeInTheDocument();
  });

  it('sorts descending on second column click', async () => {
    const user = userEvent.setup();
    render(<DataTable data={mockUsers} columns={columns} />);

    await user.click(screen.getByText('Name'));
    await user.click(screen.getByText('Name'));

    const rows = screen.getAllByRole('row');
    expect(within(rows[1]).getByText('Charlie')).toBeInTheDocument();
    expect(within(rows[3]).getByText('Alice')).toBeInTheDocument();
  });

  it('paginates data correctly', async () => {
    const user = userEvent.setup();
    // Create 15 items, pageSize 10
    const manyUsers = Array.from({ length: 15 }, (_, i) => ({
      id: i + 1,
      name: `User ${i + 1}`,
      email: `user${i + 1}@test.com`,
      age: 20 + i,
    }));

    render(<DataTable data={manyUsers} columns={columns} pageSize={10} />);

    // Page 1 should show 10 items
    expect(screen.getByText('User 1')).toBeInTheDocument();
    expect(screen.getByText('User 10')).toBeInTheDocument();
    expect(screen.queryByText('User 11')).not.toBeInTheDocument();

    // Navigate to page 2
    await user.click(screen.getByText('2'));

    expect(screen.queryByText('User 1')).not.toBeInTheDocument();
    expect(screen.getByText('User 11')).toBeInTheDocument();
  });

  it('calls onRowClick when a row is clicked', async () => {
    const user = userEvent.setup();
    const handleClick = jest.fn();

    render(
      <DataTable data={mockUsers} columns={columns} onRowClick={handleClick} />
    );

    await user.click(screen.getByText('Alice'));

    expect(handleClick).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Alice' })
    );
  });
});
```

---

## Exercise 14: Hook Testing (Solution)

```typescript
import { renderHook, act, waitFor } from '@testing-library/react';
import useDebounce from './useDebounce';
import useToggle from './useToggle';
import useFetch from './useFetch';

// ---- useDebounce ----

describe('useDebounce', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('returns initial value immediately', () => {
    const { result } = renderHook(() => useDebounce('hello', 500));
    expect(result.current).toBe('hello');
  });

  it('debounces value changes', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'hello', delay: 500 } }
    );

    // Change value
    rerender({ value: 'world', delay: 500 });
    expect(result.current).toBe('hello'); // Not updated yet

    // Advance time
    act(() => jest.advanceTimersByTime(500));
    expect(result.current).toBe('world'); // Now updated
  });

  it('resets timer when value changes rapidly', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, 300),
      { initialProps: { value: 'a' } }
    );

    rerender({ value: 'ab' });
    act(() => jest.advanceTimersByTime(100));

    rerender({ value: 'abc' });
    act(() => jest.advanceTimersByTime(100));

    expect(result.current).toBe('a'); // Still initial value

    act(() => jest.advanceTimersByTime(300));
    expect(result.current).toBe('abc'); // Final value
  });
});

// ---- useToggle ----

describe('useToggle', () => {
  it('starts with initial value', () => {
    const { result } = renderHook(() => useToggle(true));
    expect(result.current[0]).toBe(true);
  });

  it('toggles value', () => {
    const { result } = renderHook(() => useToggle(false));

    act(() => result.current[1]());
    expect(result.current[0]).toBe(true);

    act(() => result.current[1]());
    expect(result.current[0]).toBe(false);
  });

  it('toggle function is stable (memoized)', () => {
    const { result, rerender } = renderHook(() => useToggle());
    const firstToggle = result.current[1];
    rerender();
    expect(result.current[1]).toBe(firstToggle);
  });
});

// ---- useFetch ----

describe('useFetch', () => {
  const mockData = { id: 1, name: 'Test' };

  beforeEach(() => {
    global.fetch = jest.fn();
  });

  it('starts in loading state', () => {
    (global.fetch as jest.Mock).mockImplementation(() => new Promise(() => {}));

    const { result } = renderHook(() => useFetch('/api/test'));
    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();
  });

  it('returns data on success', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockData),
    });

    const { result } = renderHook(() => useFetch('/api/test'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toEqual(mockData);
    expect(result.current.error).toBeNull();
  });

  it('returns error on failure', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
    });

    const { result } = renderHook(() => useFetch('/api/test'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBeTruthy();
    expect(result.current.data).toBeNull();
  });
});
```

---

## Exercise 15: Async UI Testing (Solution)

```typescript
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Autocomplete from './Autocomplete';

const mockFetch = jest.fn();
const mockSelect = jest.fn();

const defaultProps = {
  fetchSuggestions: mockFetch,
  onSelect: mockSelect,
  getLabel: (item: { name: string }) => item.name,
  placeholder: 'Search...',
  debounceMs: 0, // No debounce in tests for speed
  minChars: 1,
};

describe('Autocomplete', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockFetch.mockReset();
    mockSelect.mockReset();
  });

  afterEach(() => jest.useRealTimers());

  it('renders input with placeholder', () => {
    render(<Autocomplete {...defaultProps} />);
    expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument();
  });

  it('fetches and displays results', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    mockFetch.mockResolvedValue([
      { name: 'London' },
      { name: 'Liverpool' },
    ]);

    render(<Autocomplete {...defaultProps} />);
    await user.type(screen.getByPlaceholderText('Search...'), 'L');

    await waitFor(() => {
      expect(screen.getByText('London')).toBeInTheDocument();
      expect(screen.getByText('Liverpool')).toBeInTheDocument();
    });
  });

  it('shows empty state when no results', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    mockFetch.mockResolvedValue([]);

    render(<Autocomplete {...defaultProps} />);
    await user.type(screen.getByPlaceholderText('Search...'), 'xyz');

    await waitFor(() => {
      expect(screen.getByText(/no results/i)).toBeInTheDocument();
    });
  });

  it('selects item on click', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const london = { name: 'London' };
    mockFetch.mockResolvedValue([london]);

    render(<Autocomplete {...defaultProps} />);
    await user.type(screen.getByPlaceholderText('Search...'), 'Lon');

    await waitFor(() => {
      expect(screen.getByText('London')).toBeInTheDocument();
    });

    await user.click(screen.getByText('London'));
    expect(mockSelect).toHaveBeenCalledWith(london);
  });

  it('navigates with arrow keys', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    mockFetch.mockResolvedValue([
      { name: 'London' },
      { name: 'Liverpool' },
    ]);

    render(<Autocomplete {...defaultProps} />);
    await user.type(screen.getByPlaceholderText('Search...'), 'L');

    await waitFor(() => {
      expect(screen.getByText('London')).toBeInTheDocument();
    });

    await user.keyboard('{ArrowDown}');
    expect(screen.getByText('London').closest('li')).toHaveClass('selected');

    await user.keyboard('{ArrowDown}');
    expect(screen.getByText('Liverpool').closest('li')).toHaveClass('selected');

    await user.keyboard('{Enter}');
    expect(mockSelect).toHaveBeenCalledWith({ name: 'Liverpool' });
  });

  it('closes dropdown on Escape', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    mockFetch.mockResolvedValue([{ name: 'London' }]);

    render(<Autocomplete {...defaultProps} />);
    await user.type(screen.getByPlaceholderText('Search...'), 'L');

    await waitFor(() => {
      expect(screen.getByText('London')).toBeInTheDocument();
    });

    await user.keyboard('{Escape}');
    expect(screen.queryByText('London')).not.toBeInTheDocument();
  });
});
```

---

## Testing Cheat Sheet

### Queries (How to Find Elements)

| Priority | Query | Use When |
|----------|-------|----------|
| 1 | `getByRole` | Accessible elements (buttons, inputs) |
| 2 | `getByLabelText` | Form fields |
| 3 | `getByPlaceholderText` | Inputs with placeholders |
| 4 | `getByText` | Non-interactive text |
| 5 | `getByTestId` | Last resort |

### Assertions

```typescript
expect(element).toBeInTheDocument();
expect(element).toBeVisible();
expect(element).toHaveTextContent('text');
expect(element).toHaveAttribute('disabled');
expect(element).toHaveClass('active');
expect(element).toHaveValue('input value');
```

### Async Patterns

```typescript
// Wait for element to appear
const element = await screen.findByText('Loaded');

// Wait for condition
await waitFor(() => {
  expect(screen.getByText('Done')).toBeInTheDocument();
});

// Wait for element to disappear
await waitFor(() => {
  expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
});
```

### Mocking

```typescript
// Mock module
jest.mock('./api', () => ({
  fetchUsers: jest.fn().mockResolvedValue([{ id: 1, name: 'Test' }]),
}));

// Mock fetch
global.fetch = jest.fn().mockResolvedValue({
  ok: true,
  json: () => Promise.resolve(data),
});

// Mock timers
jest.useFakeTimers();
act(() => jest.advanceTimersByTime(500));
jest.useRealTimers();
```

---

## Practice Schedule

| Day | Activity |
|-----|----------|
| Mon | Read testing concepts, set up Jest + React Testing Library |
| Tue | Exercise 13: Test DataTable (rendering, sorting, pagination) |
| Wed | Exercise 14: Test hooks (useDebounce, useToggle, useFetch) |
| Thu | Exercise 15: Test Autocomplete (async, keyboard) |
| Fri | Write tests for Week 1-2 exercises |
| Sat | Practice testing patterns, explore edge cases |
| Sun | Review, ensure 80%+ coverage on all exercises |

---

## Success Metrics

By end of Week 5:
- ✅ Test components with React Testing Library
- ✅ Test hooks with renderHook
- ✅ Handle async testing (waitFor, findBy)
- ✅ Mock APIs and timers
- ✅ Achieve 80%+ code coverage
- ✅ Know what to test and what not to test
