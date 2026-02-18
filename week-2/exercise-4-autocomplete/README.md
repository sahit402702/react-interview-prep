# Exercise 4: Autocomplete Component

## Problem Statement

Build a **production-ready autocomplete/search component** with debounced API calls, keyboard navigation, and proper async handling.

This is one of the **most common Karat interview questions**. It tests:
- Debouncing API calls
- Async state management
- Keyboard event handling
- Race condition prevention
- UX polish (loading, empty, error states)

---

## Requirements

### Must Have (MVP)
1. Text input that fetches suggestions from an API
2. Debounced API calls (300ms)
3. Display results dropdown
4. Click to select a result
5. Loading indicator while fetching
6. Handle empty results

### Should Have
7. Keyboard navigation (↑ ↓ Enter Escape)
8. Highlight matching text in results
9. Cancel previous requests (prevent race conditions)
10. Click outside to close dropdown

### Nice to Have
11. Recent searches
12. Minimum character threshold
13. Custom result rendering
14. ARIA accessibility

---

## Time Limit

**Interview Setting:** 45 minutes
**Practice:** 2-3 hours for complete implementation

---

## Interface Design

```typescript
interface AutocompleteProps<T> {
  fetchSuggestions: (query: string) => Promise<T[]>;
  onSelect: (item: T) => void;
  renderItem?: (item: T, query: string) => React.ReactNode;
  getLabel: (item: T) => string;
  placeholder?: string;
  debounceMs?: number;
  minChars?: number;
}
```

---

## Example Usage

```tsx
interface City {
  id: number;
  name: string;
  country: string;
  population: number;
}

const fetchCities = async (query: string): Promise<City[]> => {
  const response = await fetch(`/api/cities?q=${encodeURIComponent(query)}`);
  return response.json();
};

function App() {
  return (
    <Autocomplete<City>
      fetchSuggestions={fetchCities}
      onSelect={(city) => console.log('Selected:', city)}
      getLabel={(city) => city.name}
      renderItem={(city, query) => (
        <div>
          <strong>{highlightMatch(city.name, query)}</strong>
          <span> — {city.country}</span>
        </div>
      )}
      placeholder="Search cities..."
      debounceMs={300}
      minChars={2}
    />
  );
}
```

---

## What Interviewers Look For

### 1. Debouncing (CRITICAL)
- Do you debounce API calls?
- Can you explain why? (Performance, rate limiting)
- Can you implement debounce from scratch?

### 2. Race Condition Handling (CRITICAL)
- What if request A returns after request B?
- How do you cancel stale requests?
- AbortController usage

### 3. Keyboard Navigation
- Arrow keys to navigate results
- Enter to select
- Escape to close
- Proper scroll into view

### 4. State Management
- Loading, error, results states
- Selected index tracking
- Dropdown open/close state

### 5. Edge Cases
- Empty query
- No results
- API errors
- Very fast typing
- Component unmount during fetch

---

## Implementation Approach

### Step 1: Basic Input + State (5 mins)
```tsx
const [query, setQuery] = useState('');
const [results, setResults] = useState<T[]>([]);
const [isOpen, setIsOpen] = useState(false);
const [loading, setLoading] = useState(false);
```

### Step 2: Debounced Fetching (10 mins)
```tsx
const debouncedQuery = useDebounce(query, debounceMs);

useEffect(() => {
  if (!debouncedQuery || debouncedQuery.length < minChars) {
    setResults([]);
    return;
  }
  const controller = new AbortController();
  fetchAndSetResults(debouncedQuery, controller.signal);
  return () => controller.abort();
}, [debouncedQuery]);
```

### Step 3: Keyboard Navigation (10 mins)
```tsx
const handleKeyDown = (e: React.KeyboardEvent) => {
  switch (e.key) {
    case 'ArrowDown': moveSelection(1); break;
    case 'ArrowUp': moveSelection(-1); break;
    case 'Enter': selectCurrent(); break;
    case 'Escape': closeDropdown(); break;
  }
};
```

### Step 4: Click Outside (5 mins)
```tsx
useEffect(() => {
  const handler = (e: MouseEvent) => {
    if (!containerRef.current?.contains(e.target as Node)) {
      setIsOpen(false);
    }
  };
  document.addEventListener('mousedown', handler);
  return () => document.removeEventListener('mousedown', handler);
}, []);
```

### Step 5: Result Rendering + Highlight (10 mins)
### Step 6: Polish + Edge Cases (5 mins)

---

## Solution

See the `solution/` folder for:
- `Autocomplete.tsx` — Complete implementation
- `Autocomplete.css` — Styling
- `App.tsx` — Example usage with mock API
- `useDebounce.ts` — Debounce hook (reused from Week 1)
