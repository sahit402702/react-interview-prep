# Week 3 — Performance Optimization

## Goal
Master React performance optimization techniques that are **critical for senior roles** at finance companies. You must be able to identify, diagnose, and fix performance problems.

---

## Overview

This week focuses on:
1. **React.memo, useMemo, useCallback** — Prevent unnecessary re-renders
2. **Virtualized Lists** — Render only visible items
3. **Code Splitting** — Reduce initial bundle size
4. **Profiling** — Measure before optimizing

These topics appear in **80% of senior interviews**.

---

## Exercises

### Exercise 7: Preventing Unnecessary Re-renders ⭐⭐⭐
**Difficulty:** Medium
**Time:** 1-2 hours

Given a slow dashboard component, optimize it:
- Identify unnecessary re-renders using React DevTools
- Apply React.memo, useMemo, useCallback correctly
- Optimize context usage to prevent cascade re-renders
- Measure improvements with the Profiler

### Exercise 8: Virtualized List ⭐⭐
**Difficulty:** Hard
**Time:** 2-3 hours

Build a virtualized list that renders 10,000+ items smoothly:
- Only render items visible in the viewport
- Support variable item heights
- Smooth scrolling behavior
- Implement using IntersectionObserver or manual calculations

### Exercise 9: Code Splitting & Lazy Loading ⭐⭐
**Difficulty:** Medium
**Time:** 1 hour

Implement code splitting in a multi-page app:
- React.lazy + Suspense
- Route-based splitting
- Component-based splitting
- Loading fallbacks

---

## Key Concepts

### When to Use React.memo

```typescript
// ✅ USE when:
// 1. Component renders often with same props
// 2. Component is expensive to render
// 3. Parent re-renders frequently but child props don't change

const ExpensiveList = React.memo(({ items }: { items: Item[] }) => {
  return items.map(item => <ExpensiveItem key={item.id} item={item} />);
});

// ❌ DON'T USE when:
// 1. Props change on every render (waste of comparison)
// 2. Component is cheap to render
// 3. You haven't measured a performance problem
```

### useMemo — Memoize Expensive Calculations

```typescript
// ✅ Good use case: Expensive computation
const sortedAndFilteredData = useMemo(() => {
  return data
    .filter(item => item.status === filter)
    .sort((a, b) => a.name.localeCompare(b.name));
}, [data, filter]);

// ❌ Bad use case: Simple value
const fullName = useMemo(() => `${first} ${last}`, [first, last]);
// ↑ String concatenation is cheap, no need for useMemo
```

### useCallback — Memoize Functions

```typescript
// ✅ Good: Passed to memoized child
const handleClick = useCallback((id: string) => {
  setSelected(id);
}, []);

<MemoizedList items={items} onClick={handleClick} />

// ❌ Bad: Not passed to memoized child
const handleClick = useCallback(() => {
  setOpen(true);
}, []);

<button onClick={handleClick}>Open</button>
// ↑ <button> is not memoized, useCallback is wasted
```

### Virtualization Concept

```
Full list (10,000 items):
┌─────────────────────────┐
│ Item 1                  │ ← NOT rendered (above viewport)
│ Item 2                  │
│ ...                     │
│ Item 497                │
├═════════════════════════╡
│ Item 498                │ ← Rendered (visible in viewport)
│ Item 499                │
│ Item 500                │
│ Item 501                │
│ Item 502                │
├═════════════════════════╡
│ Item 503                │ ← NOT rendered (below viewport)
│ ...                     │
│ Item 10000              │
└─────────────────────────┘

Only ~20 DOM nodes instead of 10,000!
```

---

## Exercise 7: Re-render Optimization (Detailed)

### Problem Setup

You're given this slow dashboard:

```tsx
// ❌ SLOW: Everything re-renders when anything changes
function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [filter, setFilter] = useState('all');

  // Every 2 seconds, notifications update
  // This causes the ENTIRE dashboard to re-render!

  return (
    <div>
      <Header user={user} />                    {/* Re-renders unnecessarily */}
      <NotificationBell count={notifications.length} />
      <TradeList trades={trades} filter={filter} />  {/* Expensive! */}
      <FilterBar value={filter} onChange={setFilter} />
    </div>
  );
}
```

### Your Task
1. Identify which components re-render unnecessarily
2. Apply optimizations to prevent unnecessary re-renders
3. Measure the improvement

### Solution Approach

```tsx
// ✅ OPTIMIZED
const MemoizedHeader = React.memo(Header);
const MemoizedTradeList = React.memo(TradeList);
const MemoizedFilterBar = React.memo(FilterBar);

function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [filter, setFilter] = useState('all');

  // Memoize filtered trades
  const filteredTrades = useMemo(() => {
    return filter === 'all'
      ? trades
      : trades.filter(t => t.type === filter);
  }, [trades, filter]);

  // Memoize callback to prevent re-creating on every render
  const handleFilterChange = useCallback((newFilter: string) => {
    setFilter(newFilter);
  }, []);

  return (
    <div>
      <MemoizedHeader user={user} />
      <NotificationBell count={notifications.length} />
      <MemoizedTradeList trades={filteredTrades} />
      <MemoizedFilterBar value={filter} onChange={handleFilterChange} />
    </div>
  );
}
```

---

## Exercise 8: Virtualized List Solution

### Core Algorithm

```typescript
function useVirtualList<T>(
  items: T[],
  containerRef: React.RefObject<HTMLDivElement>,
  itemHeight: number
) {
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);

  // Calculate which items are visible
  const startIndex = Math.floor(scrollTop / itemHeight);
  const endIndex = Math.min(
    startIndex + Math.ceil(containerHeight / itemHeight) + 1,
    items.length
  );

  // Only the visible slice
  const visibleItems = items.slice(startIndex, endIndex);

  // Total height for scrollbar accuracy
  const totalHeight = items.length * itemHeight;

  // Offset to position visible items correctly
  const offsetY = startIndex * itemHeight;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setContainerHeight(container.clientHeight);

    const handleScroll = () => setScrollTop(container.scrollTop);
    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, [containerRef]);

  return { visibleItems, totalHeight, offsetY, startIndex };
}
```

---

## Exercise 9: Code Splitting

### Route-Based Splitting

```tsx
import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// Lazy load route components
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Settings = lazy(() => import('./pages/Settings'));
const Reports = lazy(() => import('./pages/Reports'));

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageSkeleton />}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/reports" element={<Reports />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
```

### Component-Based Splitting

```tsx
const HeavyChart = lazy(() => import('./components/HeavyChart'));

function Dashboard() {
  const [showChart, setShowChart] = useState(false);

  return (
    <div>
      <button onClick={() => setShowChart(true)}>Show Chart</button>
      {showChart && (
        <Suspense fallback={<ChartSkeleton />}>
          <HeavyChart data={data} />
        </Suspense>
      )}
    </div>
  );
}
```

---

## Common Interview Questions

### Q: When should you NOT optimize?
**A:** Don't optimize:
- Before measuring (premature optimization)
- Cheap components that render fast
- Components with frequently changing props
- When it adds significant complexity

**Rule:** Measure first with React DevTools Profiler, then optimize the bottleneck.

### Q: What causes unnecessary re-renders?
**A:**
1. Parent re-renders → all children re-render
2. New object/array references in props (inline `{}` or `[]`)
3. Context value changes → all consumers re-render
4. State updates in parent that don't affect child

### Q: How do you optimize Context?
**A:** Split context by update frequency:
```tsx
// ❌ Bad: One context for everything
const AppContext = createContext({ user, theme, notifications });

// ✅ Good: Separate contexts
const UserContext = createContext(user);       // Rarely changes
const ThemeContext = createContext(theme);      // Rarely changes
const NotificationContext = createContext(notifications); // Changes often
```

### Q: What's the difference between React.memo and useMemo?
**A:**
- `React.memo` wraps a **component** — prevents re-rendering when props haven't changed
- `useMemo` wraps a **value** — prevents re-computing when dependencies haven't changed
- `React.memo` does a shallow comparison of ALL props
- `useMemo` only recalculates when specified dependencies change

---

## Performance Profiling Checklist

1. **React DevTools Profiler** — Record, render, identify slow components
2. **Chrome DevTools Performance** — CPU profiling, layout shifts
3. **Lighthouse** — Overall web performance metrics
4. **Bundle Analyzer** — `webpack-bundle-analyzer` or `source-map-explorer`
5. **why-did-you-render** — Library that logs unnecessary re-renders

---

## Practice Schedule

| Day | Activity |
|-----|----------|
| Mon | Read concepts, study React.memo/useMemo/useCallback |
| Tue | Exercise 7: Optimize the dashboard |
| Wed | Exercise 8: Build virtualized list (part 1) |
| Thu | Exercise 8: Complete virtualized list (part 2) |
| Fri | Exercise 9: Code splitting |
| Sat | Profile and optimize a real project |
| Sun | Review and practice from memory |

---

## Success Metrics

By end of Week 3:
- ✅ Explain when to use memo/useMemo/useCallback
- ✅ Identify re-render issues using DevTools
- ✅ Implement basic list virtualization
- ✅ Set up code splitting with React.lazy
- ✅ Profile and measure optimizations
- ✅ Avoid premature optimization
