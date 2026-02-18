# Advanced React Patterns & Concepts

These are senior-level topics that frequently appear in interviews but aren't
covered in the weekly exercises. Study these to fill the gaps.

---

## 1. React 18+ Concurrent Features

### useTransition — Non-Blocking State Updates

```typescript
import { useState, useTransition } from 'react';

function SearchResults({ items }: { items: Item[] }) {
  const [query, setQuery] = useState('');
  const [isPending, startTransition] = useTransition();
  const [filteredItems, setFilteredItems] = useState(items);

  const handleSearch = (value: string) => {
    // Urgent: update input immediately
    setQuery(value);

    // Non-urgent: filter can be deferred
    startTransition(() => {
      setFilteredItems(
        items.filter(item =>
          item.name.toLowerCase().includes(value.toLowerCase())
        )
      );
    });
  };

  return (
    <div>
      <input value={query} onChange={e => handleSearch(e.target.value)} />
      {isPending && <div className="spinner" />}
      <ul>
        {filteredItems.map(item => (
          <li key={item.id}>{item.name}</li>
        ))}
      </ul>
    </div>
  );
}
```

**Interview talking point:** "useTransition lets me mark state updates as
non-urgent. React will keep the UI responsive by allowing the urgent update
(typing) to interrupt the deferred update (filtering). The `isPending` flag
lets me show a loading indicator."

### useDeferredValue — Deferred Rendering

```typescript
import { useDeferredValue, useMemo } from 'react';

function HeavyList({ query }: { query: string }) {
  // Defers re-rendering this component when query changes quickly
  const deferredQuery = useDeferredValue(query);
  const isStale = query !== deferredQuery;

  const results = useMemo(
    () => expensiveFilter(deferredQuery),
    [deferredQuery]
  );

  return (
    <div style={{ opacity: isStale ? 0.6 : 1 }}>
      {results.map(r => <ResultCard key={r.id} result={r} />)}
    </div>
  );
}
```

**When to use useTransition vs useDeferredValue:**
| | useTransition | useDeferredValue |
|---|---|---|
| Controls | State update | Value |
| Use when | You own the state setter | You receive value as prop |
| Returns | `[isPending, startTransition]` | Deferred value |

---

## 2. Form Handling & Validation

### Controlled Form with Validation

```typescript
import { useState, useCallback, FormEvent } from 'react';

// ---- Types ----
interface FormValues {
  email: string;
  password: string;
  confirmPassword: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

// ---- Validation rules ----
function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};

  if (!values.email) {
    errors.email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = 'Invalid email format';
  }

  if (!values.password) {
    errors.password = 'Password is required';
  } else if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  }

  if (values.password !== values.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }

  return errors;
}

// ---- Custom hook: useForm ----
function useForm<T extends Record<string, string>>(
  initialValues: T,
  validateFn: (values: T) => Partial<Record<keyof T, string>>
) {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = useCallback(
    (field: keyof T) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setValues(prev => ({ ...prev, [field]: e.target.value }));

      // Clear error on change
      if (errors[field]) {
        setErrors(prev => ({ ...prev, [field]: undefined }));
      }
    },
    [errors]
  );

  const handleBlur = useCallback(
    (field: keyof T) => () => {
      setTouched(prev => ({ ...prev, [field]: true }));

      // Validate single field on blur
      const fieldErrors = validateFn(values);
      if (fieldErrors[field]) {
        setErrors(prev => ({ ...prev, [field]: fieldErrors[field] }));
      }
    },
    [values, validateFn]
  );

  const handleSubmit = useCallback(
    (onSubmit: (values: T) => Promise<void>) => async (e: FormEvent) => {
      e.preventDefault();

      const validationErrors = validateFn(values);
      setErrors(validationErrors);

      // Mark all fields as touched
      const allTouched = Object.keys(values).reduce(
        (acc, key) => ({ ...acc, [key]: true }),
        {} as Record<keyof T, boolean>
      );
      setTouched(allTouched);

      if (Object.keys(validationErrors).length === 0) {
        setIsSubmitting(true);
        try {
          await onSubmit(values);
        } finally {
          setIsSubmitting(false);
        }
      }
    },
    [values, validateFn]
  );

  const getFieldProps = useCallback(
    (field: keyof T) => ({
      value: values[field],
      onChange: handleChange(field),
      onBlur: handleBlur(field),
      'aria-invalid': touched[field] && !!errors[field],
      'aria-describedby': errors[field] ? `${String(field)}-error` : undefined,
    }),
    [values, handleChange, handleBlur, touched, errors]
  );

  return {
    values,
    errors,
    touched,
    isSubmitting,
    handleSubmit,
    getFieldProps,
    isValid: Object.keys(validate(values)).length === 0,
  };
}
```

**Usage:**
```typescript
function RegistrationForm() {
  const form = useForm(
    { email: '', password: '', confirmPassword: '' },
    validate
  );

  const onSubmit = async (values: FormValues) => {
    await api.register(values);
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <div>
        <label htmlFor="email">Email</label>
        <input id="email" type="email" {...form.getFieldProps('email')} />
        {form.touched.email && form.errors.email && (
          <span id="email-error" role="alert">{form.errors.email}</span>
        )}
      </div>
      {/* ... other fields ... */}
      <button type="submit" disabled={form.isSubmitting || !form.isValid}>
        {form.isSubmitting ? 'Submitting...' : 'Register'}
      </button>
    </form>
  );
}
```

**Interview insight:** Building a `useForm` hook from scratch is a common
interview question. Know the concepts: controlled inputs, validation timing
(blur vs change vs submit), error display, and accessibility.

---

## 3. React Design Patterns

### Pattern A: Compound Components

Used for components with shared implicit state (Tabs, Accordion, Select).

```typescript
import { createContext, useContext, useState, ReactNode } from 'react';

// ---- Context ----
interface AccordionContextValue {
  openItems: Set<string>;
  toggle: (id: string) => void;
}

const AccordionContext = createContext<AccordionContextValue | null>(null);

function useAccordion() {
  const ctx = useContext(AccordionContext);
  if (!ctx) throw new Error('Must be used within <Accordion>');
  return ctx;
}

// ---- Root ----
function Accordion({
  children,
  allowMultiple = false,
}: {
  children: ReactNode;
  allowMultiple?: boolean;
}) {
  const [openItems, setOpenItems] = useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    setOpenItems(prev => {
      const next = new Set(allowMultiple ? prev : []);
      if (prev.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <AccordionContext.Provider value={{ openItems, toggle }}>
      <div role="presentation">{children}</div>
    </AccordionContext.Provider>
  );
}

// ---- Item ----
function AccordionItem({ id, title, children }: {
  id: string; title: string; children: ReactNode;
}) {
  const { openItems, toggle } = useAccordion();
  const isOpen = openItems.has(id);

  return (
    <div>
      <button
        role="heading"
        aria-expanded={isOpen}
        aria-controls={`panel-${id}`}
        onClick={() => toggle(id)}
      >
        {title}
        <span>{isOpen ? '▲' : '▼'}</span>
      </button>
      {isOpen && (
        <div id={`panel-${id}`} role="region">
          {children}
        </div>
      )}
    </div>
  );
}

// Attach subcomponents
Accordion.Item = AccordionItem;

// ---- Usage ----
// <Accordion allowMultiple>
//   <Accordion.Item id="1" title="Section 1">Content 1</Accordion.Item>
//   <Accordion.Item id="2" title="Section 2">Content 2</Accordion.Item>
// </Accordion>
```

### Pattern B: Render Props (Less Common Now)

```typescript
interface RenderProps<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
}

function DataLoader<T>({
  url,
  children,
}: {
  url: string;
  children: (props: RenderProps<T>) => ReactNode;
}) {
  const { data, loading, error } = useFetch<T>(url);
  return <>{children({ data, loading, error })}</>;
}

// Usage:
// <DataLoader<User[]> url="/api/users">
//   {({ data, loading }) => loading ? <Spinner /> : <UserList users={data!} />}
// </DataLoader>
```

**Interview insight:** Know when to use each pattern:
- **Compound Components** — Shared state between related components (recommended)
- **Render Props** — Share logic via function children (mostly replaced by hooks)
- **HOCs** — Wrap components to add behavior (legacy, avoid in new code)
- **Custom Hooks** — Share stateful logic (preferred for most cases)

---

## 4. useReducer — Complex State

### When to Use useReducer vs useState

| Criteria | useState | useReducer |
|----------|----------|------------|
| State values | 1-3 related values | 4+ related values |
| Update logic | Simple | Complex (depends on prev state) |
| Next state depends on | Single value | Multiple values |
| State transitions | Few | Many named actions |

### Pattern: Form with useReducer

```typescript
interface FormState {
  values: Record<string, string>;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
  isSubmitting: boolean;
  submitCount: number;
}

type FormAction =
  | { type: 'SET_FIELD'; field: string; value: string }
  | { type: 'SET_ERROR'; field: string; error: string }
  | { type: 'TOUCH_FIELD'; field: string }
  | { type: 'SUBMIT_START' }
  | { type: 'SUBMIT_SUCCESS' }
  | { type: 'SUBMIT_FAILURE'; errors: Record<string, string> }
  | { type: 'RESET' };

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case 'SET_FIELD':
      return {
        ...state,
        values: { ...state.values, [action.field]: action.value },
        errors: { ...state.errors, [action.field]: '' },
      };
    case 'TOUCH_FIELD':
      return {
        ...state,
        touched: { ...state.touched, [action.field]: true },
      };
    case 'SUBMIT_START':
      return { ...state, isSubmitting: true, submitCount: state.submitCount + 1 };
    case 'SUBMIT_SUCCESS':
      return { ...state, isSubmitting: false };
    case 'SUBMIT_FAILURE':
      return { ...state, isSubmitting: false, errors: action.errors };
    case 'RESET':
      return initialFormState;
    default:
      return state;
  }
}
```

---

## 5. Accessibility (a11y) Essentials

### ARIA Roles & Attributes Cheat Sheet

| Pattern | Role | Key Attributes |
|---------|------|----------------|
| Modal | `dialog` | `aria-modal`, `aria-labelledby` |
| Tabs | `tablist`, `tab`, `tabpanel` | `aria-selected`, `aria-controls` |
| Autocomplete | `combobox`, `listbox`, `option` | `aria-expanded`, `aria-activedescendant` |
| Accordion | `heading`, `region` | `aria-expanded`, `aria-controls` |
| Alert | `alert` | `aria-live="assertive"` |
| Toast | `status` | `aria-live="polite"` |
| Table | `table`, `row`, `cell` | `aria-sort`, `aria-label` |

### Focus Management

```typescript
// Focus trap for modals
function useFocusTrap(containerRef: React.RefObject<HTMLElement>) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const focusable = container.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    container.addEventListener('keydown', handleKeyDown);
    first?.focus();

    return () => container.removeEventListener('keydown', handleKeyDown);
  }, [containerRef]);
}
```

### Live Regions for Dynamic Content

```typescript
// Announce changes to screen readers
function SearchStatus({ count, query }: { count: number; query: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="sr-only" // Visually hidden, announced to screen readers
    >
      {count} results found for "{query}"
    </div>
  );
}
```

**Interview insight:** Accessibility is increasingly tested in senior interviews.
Know: focus management, ARIA roles, keyboard navigation, screen reader
announcements, and color contrast basics.

---

## 6. Security in React Applications

### XSS Prevention

```typescript
// ❌ DANGEROUS — renders raw HTML (XSS vulnerability)
<div dangerouslySetInnerHTML={{ __html: userInput }} />

// ✅ SAFE — React auto-escapes text content
<div>{userInput}</div>

// ✅ If you MUST render HTML, sanitize first
import DOMPurify from 'dompurify';
<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(userInput) }} />
```

### Content Security Policy Awareness

```typescript
// Avoid inline styles from user input
// ❌ BAD
<div style={{ color: userProvidedColor }} />

// ✅ Validate inputs
const ALLOWED_COLORS = ['red', 'blue', 'green'];
const safeColor = ALLOWED_COLORS.includes(userProvidedColor)
  ? userProvidedColor
  : 'black';
```

### Auth Token Handling

```typescript
// ❌ BAD — localStorage is accessible to XSS
localStorage.setItem('token', jwt);

// ✅ BETTER — HttpOnly cookies (set by server, not accessible to JS)
// The token is sent automatically with requests via cookies

// ✅ If you must use localStorage, use short-lived tokens + refresh
class AuthService {
  private static TOKEN_KEY = 'access_token';

  static getToken(): string | null {
    return sessionStorage.getItem(this.TOKEN_KEY); // sessionStorage > localStorage
  }

  static setToken(token: string): void {
    sessionStorage.setItem(this.TOKEN_KEY, token);
  }

  static clearToken(): void {
    sessionStorage.removeItem(this.TOKEN_KEY);
  }
}
```

---

## 7. State Management Decision Framework

```
What kind of state is it?
│
├── Server data (API responses)?
│   └── Use React Query / SWR / RTK Query
│       ├── Caching, refetching, invalidation built-in
│       └── Replaces 80% of Redux usage
│
├── Global UI state (theme, auth, toast)?
│   ├── < 5 values → React Context + useReducer
│   └── > 5 values or frequent updates → Zustand
│       (Simpler than Redux, no boilerplate)
│
├── URL state (filters, pagination, search)?
│   └── Use URL search params (useSearchParams)
│       ├── Shareable links
│       └── Browser back/forward works
│
├── Form state?
│   ├── Simple form → useState
│   ├── Complex form → useReducer or useForm hook
│   └── Very complex → React Hook Form / Formik
│
└── Component-local state?
    └── useState or useReducer
```

**Interview insight:** The #1 thing interviewers want to hear is your
*decision framework*, not your favorite library. Explain *when* and *why*
you'd choose each approach.

---

## 8. WebSocket Real-Time Pattern

```typescript
import { useEffect, useRef, useState, useCallback } from 'react';

interface UseWebSocketOptions {
  url: string;
  onMessage?: (data: unknown) => void;
  reconnectAttempts?: number;
  reconnectInterval?: number;
}

type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'reconnecting';

function useWebSocket({
  url,
  onMessage,
  reconnectAttempts = 5,
  reconnectInterval = 3000,
}: UseWebSocketOptions) {
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const wsRef = useRef<WebSocket | null>(null);
  const attemptsRef = useRef(0);
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  const connect = useCallback(() => {
    const ws = new WebSocket(url);

    ws.onopen = () => {
      setStatus('connected');
      attemptsRef.current = 0;
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        onMessageRef.current?.(data);
      } catch {
        console.error('Failed to parse WebSocket message');
      }
    };

    ws.onclose = () => {
      setStatus('disconnected');
      if (attemptsRef.current < reconnectAttempts) {
        attemptsRef.current++;
        setStatus('reconnecting');
        setTimeout(connect, reconnectInterval);
      }
    };

    ws.onerror = () => ws.close();

    wsRef.current = ws;
  }, [url, reconnectAttempts, reconnectInterval]);

  useEffect(() => {
    connect();
    return () => wsRef.current?.close();
  }, [connect]);

  const send = useCallback((data: unknown) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data));
    }
  }, []);

  return { status, send };
}
```

**Usage:**
```typescript
function StockTicker() {
  const [prices, setPrices] = useState<Record<string, number>>({});

  const { status, send } = useWebSocket({
    url: 'wss://api.example.com/prices',
    onMessage: (data) => {
      const { symbol, price } = data as { symbol: string; price: number };
      setPrices(prev => ({ ...prev, [symbol]: price }));
    },
  });

  return (
    <div>
      <div>Status: {status}</div>
      {Object.entries(prices).map(([symbol, price]) => (
        <div key={symbol}>{symbol}: ${price}</div>
      ))}
    </div>
  );
}
```

---

## 9. CI/CD & Build Tooling Awareness

Senior engineers should understand the build pipeline:

### Bundle Analysis
```bash
# Vite
npx vite-bundle-visualizer

# Webpack
npx webpack-bundle-analyzer stats.json
```

### Performance Budgets
```json
// package.json
{
  "bundlesize": [
    { "path": "dist/index.js", "maxSize": "150 kB" },
    { "path": "dist/vendor.js", "maxSize": "250 kB" }
  ]
}
```

### Key Build Concepts
- **Tree shaking** — Remove unused exports (requires ES modules)
- **Code splitting** — Dynamic `import()` creates separate chunks
- **Source maps** — Map minified code back to original for debugging
- **Environment variables** — `VITE_*` or `REACT_APP_*` prefixes

### Lighthouse CI
```yaml
# .github/workflows/lighthouse.yml
- name: Lighthouse CI
  run: npx lhci autorun
  env:
    LHCI_GITHUB_APP_TOKEN: ${{ secrets.LHCI_TOKEN }}
```

**Interview insight:** You won't be asked to configure webpack from scratch,
but you should be able to discuss bundle size optimization, tree shaking,
and performance monitoring in a CI pipeline.

---

## Quick Reference: What's Missing From Most Prep

| Topic | Why It Matters | Where Tested |
|-------|---------------|--------------|
| useTransition | React 18 knowledge | System design, performance |
| Form validation | Every app has forms | Live coding |
| Compound components | Advanced patterns | Live coding, code review |
| Accessibility | Legal compliance, UX | Code review, live coding |
| Security (XSS) | Finance = security-critical | System design, behavioral |
| State management decision | Architecture maturity | System design |
| WebSocket patterns | Real-time finance apps | System design, live coding |
| Build tooling awareness | Senior responsibility | System design, behavioral |
