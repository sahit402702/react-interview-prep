# Autocomplete Component - Detailed Explanation

## Architecture Overview

The Autocomplete component combines several critical patterns: debouncing, async state management, keyboard navigation, and race condition prevention. This is arguably the **most important interview exercise** because it tests so many skills simultaneously.

---

## Data Flow

```
User types "lon"
      │
      ▼
  [query state = "lon"]
      │
      ▼ (300ms debounce)
  [debouncedQuery = "lon"]
      │
      ▼ (useEffect triggers)
  [AbortController created]
      │
      ▼
  [fetchSuggestions("lon", signal)]
      │
      ▼ (async response)
  [setResults(["London", "Long Beach", ...])]
      │
      ▼
  [Dropdown renders with results]
```

---

## Key Pattern 1: Debouncing + AbortController

### The Problem

Without debouncing:
```
User types: "l" → "lo" → "lon" → "lond" → "londo" → "london"
API calls:   1     2      3       4        5         6

= 6 API calls for 1 search!
```

Without request cancellation:
```
Request 1: "lo"     → Takes 500ms → Arrives at 500ms ✅
Request 2: "lon"    → Takes 100ms → Arrives at 400ms ← This arrives FIRST!
Request 3: "londo"  → Takes 200ms → Arrives at 600ms

Display order: "lon" → "lo" → "londo" ← WRONG! Shows "lo" results briefly!
```

### The Solution

```typescript
const debouncedQuery = useDebounce(query, 300);

useEffect(() => {
  if (!debouncedQuery) return;

  const controller = new AbortController();

  fetchSuggestions(debouncedQuery, controller.signal)
    .then(setResults)
    .catch(err => {
      if (err.name !== 'AbortError') setError(err.message);
    });

  // When debouncedQuery changes, abort the PREVIOUS request
  return () => controller.abort();
}, [debouncedQuery]);
```

**How it works:**
1. User types rapidly — debounce waits 300ms of silence
2. After 300ms, `debouncedQuery` updates
3. useEffect cleanup aborts any in-flight request
4. New request starts with fresh AbortController
5. Result: Only 1 API call, always showing latest results

---

## Key Pattern 2: Keyboard Navigation

### State Machine

```
                    ┌─ ArrowDown ──► selectedIndex + 1
                    │
[Results Open] ◄────┼─ ArrowUp ───► selectedIndex - 1
                    │
                    ├─ Enter ──────► Select item, close dropdown
                    │
                    └─ Escape ─────► Close dropdown, clear selection
```

### Implementation Details

```typescript
const handleKeyDown = (e: React.KeyboardEvent) => {
  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault(); // Prevent cursor moving in input
      setSelectedIndex(prev =>
        prev < results.length - 1 ? prev + 1 : 0  // Wrap around
      );
      break;
    case 'ArrowUp':
      e.preventDefault();
      setSelectedIndex(prev =>
        prev > 0 ? prev - 1 : results.length - 1  // Wrap around
      );
      break;
    case 'Enter':
      e.preventDefault(); // Prevent form submission
      if (selectedIndex >= 0) {
        handleSelect(results[selectedIndex]);
      }
      break;
    case 'Escape':
      setIsOpen(false);
      setSelectedIndex(-1);
      break;
  }
};
```

**Why `e.preventDefault()`?**
- `ArrowDown/Up`: Prevents cursor from moving in the input field
- `Enter`: Prevents form submission if autocomplete is inside a form

### Scroll Into View

When the user navigates with arrow keys, the selected item should always be visible:

```typescript
useEffect(() => {
  if (selectedIndex >= 0 && listRef.current) {
    const selectedElement = listRef.current.children[selectedIndex] as HTMLElement;
    selectedElement?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}, [selectedIndex]);
```

---

## Key Pattern 3: Click Outside

```typescript
useEffect(() => {
  const handleClickOutside = (e: MouseEvent) => {
    if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
      setIsOpen(false);
    }
  };

  document.addEventListener('mousedown', handleClickOutside);
  return () => document.removeEventListener('mousedown', handleClickOutside);
}, []);
```

**Why `mousedown` instead of `click`?**
- `mousedown` fires before `click`
- If we used `click`, the dropdown item's `onClick` would fire first
- `mousedown` ensures the dropdown closes before other click handlers

---

## Key Pattern 4: Text Highlighting

```typescript
function highlightMatch(text: string, query: string): React.ReactNode {
  // Escape regex special characters in query
  const regex = new RegExp(
    `(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`,
    'gi'  // global, case-insensitive
  );

  const parts = text.split(regex);

  return parts.map((part, index) =>
    regex.test(part)
      ? <mark key={index}>{part}</mark>
      : part
  );
}

// "London" with query "lon" → ["", "Lon", "don"]
// Renders: <mark>Lon</mark>don
```

**Why escape the query?**
If the user types `.*` or `(`, it would break the regex. We escape special characters to treat them as literal text.

---

## ARIA Accessibility

```tsx
<div role="combobox" aria-expanded={isOpen}>
  <input
    role="searchbox"
    aria-autocomplete="list"
    aria-controls="autocomplete-list"
    aria-activedescendant={selectedIndex >= 0 ? `item-${selectedIndex}` : undefined}
  />
  <ul id="autocomplete-list" role="listbox">
    <li role="option" aria-selected={index === selectedIndex}>
      {item}
    </li>
  </ul>
</div>
```

| Attribute | Purpose |
|-----------|---------|
| `role="combobox"` | Identifies as a combo box pattern |
| `aria-expanded` | Whether the dropdown is open |
| `aria-autocomplete="list"` | Indicates suggestions appear in a list |
| `aria-controls` | Links input to the dropdown list |
| `aria-activedescendant` | Points to the currently highlighted item |
| `role="option"` | Each dropdown item is a selectable option |
| `aria-selected` | Which option is currently highlighted |

---

## Performance Considerations

| Technique | Purpose | Impact |
|-----------|---------|--------|
| Debouncing | Reduces API calls | 5-10x fewer requests |
| AbortController | Cancels stale requests | Prevents race conditions |
| `useCallback` | Memoizes handlers | Prevents child re-renders |
| Conditional rendering | Only render dropdown when open | Less DOM |
| `scrollIntoView` | Uses browser API | Smooth, native performance |

---

## Common Interview Questions

### Q: How would you add caching?
**A:** Use a `Map<string, T[]>` to cache results:
```typescript
const cacheRef = useRef(new Map<string, T[]>());

// Before fetch:
if (cacheRef.current.has(query)) {
  setResults(cacheRef.current.get(query)!);
  return;
}

// After fetch:
cacheRef.current.set(query, data);
```

### Q: How would you handle server-side rendering?
**A:** Use a `mounted` ref to avoid hydration mismatches, and ensure `document.addEventListener` only runs client-side.

### Q: How would you add "recent searches"?
**A:** Combine with `useLocalStorage` to persist recent selections and show them when the input is focused but empty.

### Q: What if the API is very slow?
**A:** Show a "Still searching..." message after 2-3 seconds using a secondary timeout, and consider adding a "Cancel" button.

---

## Summary

This exercise tests:
1. **Debouncing** — Most critical API optimization
2. **AbortController** — Race condition prevention
3. **Keyboard navigation** — UX and accessibility
4. **State management** — Multiple interconnected states
5. **TypeScript generics** — Works with any data type
6. **Click outside** — Common UI pattern
7. **Text highlighting** — Regex and React rendering
