# Common React Interview Mistakes

Avoid these pitfalls that trip up even experienced developers.

---

## 1. Mutating State Directly

### ❌ Wrong
```typescript
const [items, setItems] = useState([1, 2, 3]);

// Mutates the existing array — React won't detect the change
const addItem = () => {
  items.push(4);
  setItems(items); // Same reference! No re-render
};
```

### ✅ Correct
```typescript
const addItem = () => {
  setItems(prev => [...prev, 4]); // New array reference
};
```

### Why It Matters
React uses **referential equality** (`===`) to decide if state changed.
Mutating an object/array keeps the same reference, so React skips re-rendering.

---

## 2. Missing Dependency in useEffect

### ❌ Wrong
```typescript
const [count, setCount] = useState(0);

useEffect(() => {
  const interval = setInterval(() => {
    setCount(count + 1); // Stale closure — always reads initial count (0)
  }, 1000);
  return () => clearInterval(interval);
}, []); // Missing `count` dependency
```

### ✅ Correct
```typescript
useEffect(() => {
  const interval = setInterval(() => {
    setCount(prev => prev + 1); // Functional update — always current
  }, 1000);
  return () => clearInterval(interval);
}, []); // Empty deps is fine with functional update
```

### Why It Matters
Closures capture the values from the render they were created in. Without
functional updates or proper dependencies, you get stale data.

---

## 3. Creating Objects in Render

### ❌ Wrong
```typescript
function Parent() {
  // New object every render — breaks React.memo on Child
  return <Child style={{ color: 'red' }} config={{ theme: 'dark' }} />;
}
```

### ✅ Correct
```typescript
// Move outside component — stable reference
const style = { color: 'red' };
const config = { theme: 'dark' };

function Parent() {
  return <Child style={style} config={config} />;
}

// Or use useMemo if values depend on props/state
function Parent({ color }: { color: string }) {
  const style = useMemo(() => ({ color }), [color]);
  return <Child style={style} />;
}
```

---

## 4. useEffect as onChange Handler

### ❌ Wrong
```typescript
function Form() {
  const [value, setValue] = useState('');
  const [debouncedValue, setDebouncedValue] = useState('');

  // Effect to "sync" derived state — unnecessary
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), 300);
    return () => clearTimeout(timer);
  }, [value]);
}
```

### ✅ Better — Custom Hook
```typescript
function Form() {
  const [value, setValue] = useState('');
  const debouncedValue = useDebounce(value, 300);
}
```

### Why It Matters
Effects should synchronize with external systems (DOM, APIs, subscriptions),
not transform state. Derived state should be computed with `useMemo` or
extracted into custom hooks.

---

## 5. Not Handling Cleanup

### ❌ Wrong
```typescript
useEffect(() => {
  fetch('/api/data').then(res => res.json()).then(setData);
}, []);
// No cleanup — if component unmounts during fetch, setState on unmounted component
```

### ✅ Correct
```typescript
useEffect(() => {
  const controller = new AbortController();

  fetch('/api/data', { signal: controller.signal })
    .then(res => res.json())
    .then(setData)
    .catch(err => {
      if (err.name !== 'AbortError') setError(err);
    });

  return () => controller.abort();
}, []);
```

---

## 6. Over-Optimizing (Premature Optimization)

### ❌ Wrong — Memoizing everything
```typescript
function Counter() {
  const [count, setCount] = useState(0);

  // Unnecessary — this is a cheap operation
  const doubled = useMemo(() => count * 2, [count]);

  // Unnecessary — no child components use this via React.memo
  const increment = useCallback(() => setCount(c => c + 1), []);

  return <button onClick={increment}>{doubled}</button>;
}
```

### ✅ Correct — Optimize when needed
```typescript
function Counter() {
  const [count, setCount] = useState(0);
  const doubled = count * 2; // Just compute it

  return (
    <button onClick={() => setCount(c => c + 1)}>
      {doubled}
    </button>
  );
}
```

### When to Memoize
- `useMemo`: Expensive computations (filtering 10K items, complex math)
- `useCallback`: Functions passed to `React.memo` children
- `React.memo`: List items that re-render with same props

---

## 7. Misunderstanding Keys

### ❌ Wrong — Using index as key for dynamic lists
```typescript
{items.map((item, index) => (
  <TodoItem key={index} item={item} />
))}
// Adding/removing items causes wrong components to update
```

### ✅ Correct
```typescript
{items.map(item => (
  <TodoItem key={item.id} item={item} />
))}
```

### When Index Keys Are OK
- Static lists that never change order
- Lists without add/remove/reorder operations
- Lists where items have no internal state

---

## 8. Prop Drilling Through Many Layers

### ❌ Wrong
```typescript
<App user={user}>
  <Layout user={user}>
    <Sidebar user={user}>
      <UserMenu user={user} />  // 4 levels deep!
    </Sidebar>
  </Layout>
</App>
```

### ✅ Correct — Context for deeply shared state
```typescript
const UserContext = createContext<User | null>(null);

function App() {
  return (
    <UserContext.Provider value={user}>
      <Layout>
        <Sidebar>
          <UserMenu />
        </Sidebar>
      </Layout>
    </UserContext.Provider>
  );
}

function UserMenu() {
  const user = useContext(UserContext);
  return <div>{user?.name}</div>;
}
```

### ✅ Also Correct — Component Composition
```typescript
function App() {
  return (
    <Layout sidebar={<UserMenu user={user} />}>
      <MainContent />
    </Layout>
  );
}
```

---

## 9. Not Handling Error Boundaries

### ❌ Wrong — Unhandled errors crash the entire app
```typescript
function App() {
  return (
    <div>
      <Header />
      <BuggyComponent />  {/* Error here crashes everything */}
      <Footer />
    </div>
  );
}
```

### ✅ Correct — Isolate error-prone sections
```typescript
function App() {
  return (
    <div>
      <Header />
      <ErrorBoundary fallback={<p>Something went wrong</p>}>
        <BuggyComponent />
      </ErrorBoundary>
      <Footer />  {/* Still renders even if BuggyComponent crashes */}
    </div>
  );
}
```

---

## 10. Forgetting TypeScript Generics

### ❌ Wrong
```typescript
function DataTable({ data, columns }: { data: any[]; columns: any[] }) {
  // Lost all type safety
}
```

### ✅ Correct
```typescript
interface Column<T> {
  key: keyof T;
  title: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
}

function DataTable<T extends Record<string, unknown>>({
  data,
  columns,
}: DataTableProps<T>) {
  // Full type safety — columns must match data shape
}
```

---

## Quick Reference: The Top 10

| # | Mistake | Fix |
|---|---------|-----|
| 1 | Mutating state | Spread operator / new reference |
| 2 | Stale closures | Functional updates / correct deps |
| 3 | New objects in render | Module-level or useMemo |
| 4 | useEffect as onChange | Derived state or custom hooks |
| 5 | No cleanup in effects | AbortController, return cleanup |
| 6 | Over-optimization | Only memo when measurably needed |
| 7 | Index as key | Stable unique IDs |
| 8 | Prop drilling | Context or composition |
| 9 | No error boundaries | Wrap error-prone sections |
| 10 | `any` types | TypeScript generics |

---

## CSS / UI Mistakes

These come up in live-coding sessions when you're building UI under time pressure.

---

## 11. Forgetting `min-width: 0` on Flex Children

### ❌ Wrong — Text overflows the flex container
```css
.sidebar { width: 280px; flex-shrink: 0; }
.main    { flex: 1; }

.main .long-text {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  /* Text still overflows because flex children default to min-width: auto */
}
```

### ✅ Correct
```css
.main {
  flex: 1;
  min-width: 0;  /* Allow flex child to shrink below content size */
}
```

### Why It Matters
Flex items default to `min-width: auto`, meaning they won't shrink smaller than their content. Without `min-width: 0`, text truncation, table scroll, and overflow patterns break inside flex layouts.

---

## 12. Using `z-index` Without Understanding Stacking Contexts

### ❌ Wrong — Modal trapped behind sidebar
```css
.sidebar {
  position: relative;
  z-index: 10;    /* Creates a stacking context */
}

.sidebar .modal {
  position: fixed;
  z-index: 99999; /* TRAPPED inside .sidebar's context! */
}
```

### ✅ Correct — Render modals at the top level (React Portal)
```tsx
// Use a portal to render outside the DOM hierarchy
createPortal(<Modal />, document.body);
```

```css
/* Use a z-index scale token system */
:root {
  --z-sidebar: 100;
  --z-modal: 400;
}
.modal { z-index: var(--z-modal); }
```

### What Creates a Stacking Context
`position: fixed/sticky` · `opacity < 1` · `transform` · `filter` · `isolation: isolate` · `z-index` on flex/grid children

---

## 13. Using `:focus` Instead of `:focus-visible`

### ❌ Wrong — Ugly focus ring on mouse click
```css
button:focus {
  outline: 2px solid blue;  /* Shows on click AND keyboard — bad UX */
}
```

### ✅ Correct — Only show focus ring for keyboard users
```css
button:focus { outline: none; }

button:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
```

---

## 14. Forgetting `font-variant-numeric: tabular-nums` for Financial Data

### ❌ Wrong — Numbers jump around in columns
```css
.amount {
  text-align: right;
  /* Each digit has different width — £1,234 and £5,678 misalign */
}
```

### ✅ Correct — Fixed-width digits align perfectly
```css
.amount {
  text-align: right;
  font-variant-numeric: tabular-nums;
  font-family: var(--font-mono); /* Monospace as fallback */
}
```

---

## 15. Not Respecting `prefers-reduced-motion`

### ❌ Wrong — Animations run for users who get motion sickness
```css
.card {
  animation: slideIn 0.3s ease;
  transition: transform 0.2s ease;
}
```

### ✅ Correct — Disable for users who prefer reduced motion
```css
.card {
  animation: slideIn 0.3s ease;
  transition: transform 0.2s ease;
}

@media (prefers-reduced-motion: reduce) {
  .card {
    animation: none;
    transition: none;
  }
}
```

---

## Updated Quick Reference: Top 15

| # | Mistake | Fix |
|---|---------|-----|
| 1 | Mutating state | Spread operator / new reference |
| 2 | Stale closures | Functional updates / correct deps |
| 3 | New objects in render | Module-level or useMemo |
| 4 | useEffect as onChange | Derived state or custom hooks |
| 5 | No cleanup in effects | AbortController, return cleanup |
| 6 | Over-optimization | Only memo when measurably needed |
| 7 | Index as key | Stable unique IDs |
| 8 | Prop drilling | Context or composition |
| 9 | No error boundaries | Wrap error-prone sections |
| 10 | `any` types | TypeScript generics |
| 11 | Flex overflow | `min-width: 0` on flex children |
| 12 | z-index wars | Stacking context awareness + token scale |
| 13 | `:focus` everywhere | Use `:focus-visible` for keyboard only |
| 14 | Misaligned numbers | `font-variant-numeric: tabular-nums` |
| 15 | Ignoring reduced motion | `prefers-reduced-motion` media query |

---

## JavaScript / ES6+ Mistakes

These are the pure-JS traps interviewers use to test your fundamentals.

---

## 16. Confusing `==` with `===` (and Truthy/Falsy)

### ❌ Wrong — Loose equality surprises
```javascript
0 == '';         // true  (both coerce to 0)
0 == false;      // true
'' == false;     // true
null == undefined; // true
[] == false;     // true  ([] → '' → 0 → false)
```

### ✅ Correct — Always use strict equality
```javascript
0 === '';        // false
0 === false;     // false
null === undefined; // false
```

### Falsy Values (Memorise These)
`false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN` — everything else is truthy (including `[]`, `{}`, `'0'`).

---

## 17. Using `||` Instead of `??` for Defaults

### ❌ Wrong — `||` treats 0, '', and false as fallback triggers
```typescript
const port = config.port || 3000;   // If port is 0, fallback fires!
const name = user.name || 'Guest';  // If name is '', fallback fires!
const debug = options.debug || true; // debug can never be false!
```

### ✅ Correct — `??` only triggers on null/undefined
```typescript
const port = config.port ?? 3000;   // 0 is kept as a valid port
const name = user.name ?? 'Guest';  // '' is kept as a valid name
const debug = options.debug ?? true; // false is a valid value
```

---

## 18. Mutating Arrays Instead of Returning New Ones

### ❌ Wrong — Mutating methods
```typescript
const sorted = items.sort((a, b) => a - b);
// ⚠️ .sort() mutates the original array AND returns it!
// items === sorted (same reference)

items.reverse();  // Mutates
items.splice(1, 1); // Mutates
```

### ✅ Correct — Use immutable alternatives
```typescript
const sorted = items.toSorted((a, b) => a - b);  // ES2023 — new array
const reversed = items.toReversed();               // ES2023 — new array
const removed = items.toSpliced(1, 1);             // ES2023 — new array

// Or classic spread
const sorted = [...items].sort((a, b) => a - b);
```

### Mutation Reference
| Mutates ❌ | Immutable ✅ |
|-----------|-------------|
| `.sort()` | `.toSorted()` / `[...arr].sort()` |
| `.reverse()` | `.toReversed()` / `[...arr].reverse()` |
| `.splice()` | `.toSpliced()` / `.filter()` |
| `.push()` | `[...arr, item]` |
| `.unshift()` | `[item, ...arr]` |
| `.pop()` | `.slice(0, -1)` |

---

## 19. Forgetting That `Promise.all` Fails Fast

### ❌ Wrong — One failure kills all results
```typescript
const [users, orders, products] = await Promise.all([
  fetchUsers(),    // ✅ succeeds
  fetchOrders(),   // ❌ throws
  fetchProducts(), // ✅ succeeds — but result is lost!
]);
```

### ✅ Correct — Use `allSettled` when partial failure is OK
```typescript
const results = await Promise.allSettled([
  fetchUsers(),
  fetchOrders(),
  fetchProducts(),
]);

const users = results[0].status === 'fulfilled' ? results[0].value : [];
const orders = results[1].status === 'fulfilled' ? results[1].value : [];
```

---

## 20. Shallow Spread Copy Surprises

### ❌ Wrong — Assuming spread is deep
```typescript
const original = { user: { name: 'Alice' }, items: [1, 2] };
const copy = { ...original };

copy.user.name = 'Bob';
console.log(original.user.name); // 'Bob' ← MUTATED the original!
```

### ✅ Correct — Use structuredClone for deep copy
```typescript
const copy = structuredClone(original);
copy.user.name = 'Bob';
console.log(original.user.name); // 'Alice' ✅
```

---

## SSR / Next.js Mistakes

These trip up developers moving from CSR to SSR patterns.

---

## 21. Hydration Mismatches from Client-Only APIs

### ❌ Wrong — Using browser APIs during render
```typescript
function UserGreeting() {
  const name = localStorage.getItem('name') || 'Guest';
  // ❌ Server: ReferenceError — localStorage doesn't exist
  // ❌ Even if wrapped: server renders "Guest", client renders "Alice" → mismatch!
  return <h1>Welcome, {name}</h1>;
}
```

### ✅ Correct — Defer to useEffect
```typescript
function UserGreeting() {
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    setName(localStorage.getItem('name') || 'Guest');
  }, []);

  // Server and initial client render both show null → no mismatch
  return <h1>Welcome, {name ?? 'Guest'}</h1>;
}

// ✅ Alternative: suppressHydrationWarning if mismatch is expected
function Timestamp() {
  return <time suppressHydrationWarning>{new Date().toLocaleString()}</time>;
}
```

---

## 22. Not Checking `typeof window !== 'undefined'`

### ❌ Wrong — Crashes on server
```typescript
const isMobile = window.innerWidth < 768;
// ❌ ReferenceError: window is not defined (server)

if (window.location.href.includes('/admin')) { ... }
// ❌ Crashes during SSR
```

### ✅ Correct — Guard all browser APIs
```typescript
const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

// Or use a custom hook
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return isMobile;
}
```

---

## 23. Exposing Secrets with `NEXT_PUBLIC_` Prefix

### ❌ Wrong — API keys leaked to client
```bash
# .env.local
NEXT_PUBLIC_API_SECRET=sk_live_abc123  # ❌ EXPOSED IN BROWSER!
```

```typescript
// Client Component
const secret = process.env.NEXT_PUBLIC_API_SECRET;
// ⚠️ Anyone can view source and steal the key
```

### ✅ Correct — Keep secrets server-side
```bash
# .env.local
DATABASE_URL=postgres://...    # Server-only (safe)
API_SECRET=sk_live_abc123      # Server-only (safe)
NEXT_PUBLIC_API_URL=https://api.bank.com  # Client-safe (just the URL)
```

```typescript
// Server Component or API Route
const secret = process.env.API_SECRET; // ✅ Never sent to client
```

**Rule:** Only use `NEXT_PUBLIC_*` for truly public values (API URLs, feature flags, analytics IDs).

---

## 24. Forgetting `async` in Server Components

### ❌ Wrong — Synchronous data fetch in Server Component
```typescript
// app/dashboard/page.tsx
export default function Dashboard() {
  const data = fetchData(); // ❌ Returns Promise<Data>, not Data!
  return <div>{data.balance}</div>; // Type error
}
```

### ✅ Correct — Server Components can be async
```typescript
export default async function Dashboard() {
  const data = await fetchData(); // ✅ Server waits
  return <div>{data.balance}</div>;
}
```

This is unique to Server Components — Client Components **cannot** be async.

---

## 25. Using Hooks in Server Components

### ❌ Wrong — Hooks don't work in Server Components
```typescript
// Server Component (no 'use client' directive)
function Dashboard() {
  const [count, setCount] = useState(0); // ❌ Error: useState in Server Component
  return <div>{count}</div>;
}
```

### ✅ Correct — Add 'use client' directive
```typescript
'use client';

function Dashboard() {
  const [count, setCount] = useState(0); // ✅ Now it's a Client Component
  return <div>{count}</div>;
}
```

**Server Components** can:
- Be async
- Access database directly
- Use server-only packages

**Client Components** can:
- Use hooks
- Handle events
- Use browser APIs

---

## Updated Final Quick Reference: Top 25

| # | Mistake | Fix |
|---|---------|-----|
| 1 | Mutating state | Spread operator / new reference |
| 2 | Stale closures | Functional updates / correct deps |
| 3 | New objects in render | Module-level or useMemo |
| 4 | useEffect as onChange | Derived state or custom hooks |
| 5 | No cleanup in effects | AbortController, return cleanup |
| 6 | Over-optimization | Only memo when measurably needed |
| 7 | Index as key | Stable unique IDs |
| 8 | Prop drilling | Context or composition |
| 9 | No error boundaries | Wrap error-prone sections |
| 10 | `any` types | TypeScript generics |
| 11 | Flex overflow | `min-width: 0` on flex children |
| 12 | z-index wars | Stacking context awareness + token scale |
| 13 | `:focus` everywhere | Use `:focus-visible` for keyboard only |
| 14 | Misaligned numbers | `font-variant-numeric: tabular-nums` |
| 15 | Ignoring reduced motion | `prefers-reduced-motion` media query |
| 16 | Loose equality (`==`) | Always use `===` |
| 17 | `\|\|` for defaults | Use `??` (nullish coalescing) |
| 18 | Mutating arrays | `.toSorted()`, `.toReversed()`, spread |
| 19 | `Promise.all` fail-fast | Use `Promise.allSettled` when needed |
| 20 | Shallow spread copy | `structuredClone()` for deep copy |
| 21 | localStorage in SSR | `useEffect` or `typeof window` check |
| 22 | Missing `window` check | `typeof window !== 'undefined'` |
| 23 | `NEXT_PUBLIC_` secrets | Never prefix secrets with `NEXT_PUBLIC_` |
| 24 | Sync Server Component | Server Components can be `async` |
| 25 | Hooks in Server Component | Add `'use client'` directive |

| # | Mistake | Fix |
|---|---------|-----|
| 1 | Mutating state | Spread operator / new reference |
| 2 | Stale closures | Functional updates / correct deps |
| 3 | New objects in render | Module-level or useMemo |
| 4 | useEffect as onChange | Derived state or custom hooks |
| 5 | No cleanup in effects | AbortController, return cleanup |
| 6 | Over-optimization | Only memo when measurably needed |
| 7 | Index as key | Stable unique IDs |
| 8 | Prop drilling | Context or composition |
| 9 | No error boundaries | Wrap error-prone sections |
| 10 | `any` types | TypeScript generics |
| 11 | Flex overflow | `min-width: 0` on flex children |
| 12 | z-index wars | Stacking context awareness + token scale |
| 13 | `:focus` everywhere | Use `:focus-visible` for keyboard only |
| 14 | Misaligned numbers | `font-variant-numeric: tabular-nums` |
| 15 | Ignoring reduced motion | `prefers-reduced-motion` media query |
| 16 | Loose equality (`==`) | Always use `===` |
| 17 | `\|\|` for defaults | Use `??` (nullish coalescing) |
| 18 | Mutating arrays | `.toSorted()`, `.toReversed()`, spread |
| 19 | `Promise.all` fail-fast | Use `Promise.allSettled` when needed |
| 20 | Shallow spread copy | `structuredClone()` for deep copy |
