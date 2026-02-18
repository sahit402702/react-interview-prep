# Appendices

## Must-Know Concepts Checklist

This checklist covers everything you need to master for senior React interviews at UK finance companies.

### 📖 Also See
- [Common Mistakes](./common-mistakes.md) — Top 10 React mistakes with fixes
- [Karat Interview Questions](./karat-questions.md) — 8 real-style coding problems with solutions
- [Interview Tips](./interview-tips.md) — Strategy guide for the interview day
- [Advanced Patterns](./advanced-patterns.md) — React 18, Forms, Accessibility, Security, Design Patterns, CI/CD
- [CSS & UI Architecture](./css-ui-architecture.md) — Layout, SCSS, Theming, Responsive, Specificity, Performance
- [ES6+ JavaScript](./es6-javascript.md) — Closures, Promises, Event Loop, Prototypes, Array Methods, Interview Q&A
- [SSR & Next.js](./ssr-nextjs.md) — Server-Side Rendering, React Server Components, Hydration, Streaming, SEO, Auth
- [Authentication & JWT](./authentication-jwt.md) — Token storage, refresh patterns, RBAC, OAuth 2.0, security best practices

---

## React Core Concepts

### Hooks (CRITICAL)

#### useState
- ✅ Basic usage
- ✅ Functional updates: `setState(prev => prev + 1)`
- ✅ Lazy initialization: `useState(() => expensiveComputation())`
- ✅ Updating objects/arrays immutably

#### useEffect
- ✅ Dependency array behavior
- ✅ Cleanup functions
- ✅ Common mistakes (stale closures)
- ✅ When it runs (after paint)
- ✅ Avoiding infinite loops

#### useCallback
- ✅ Purpose: Memoize functions
- ✅ When to use (passing callbacks to memoized children)
- ✅ Dependency array
- ✅ Common mistake: forgetting dependencies

#### useMemo
- ✅ Purpose: Memoize expensive calculations
- ✅ When to use (expensive computations, referential equality)
- ✅ Difference from useCallback
- ✅ Don't overuse

#### useRef
- ✅ Storing mutable values without re-renders
- ✅ DOM references
- ✅ Storing previous values
- ✅ Timers and intervals

#### useContext
- ✅ Creating and providing context
- ✅ Consuming context
- ✅ Performance considerations
- ✅ When to use vs prop drilling

#### Custom Hooks
- ✅ When to create
- ✅ Rules of hooks
- ✅ Common patterns (useDebounce, useFetch, etc.)

---

## TypeScript for React

### Essential TypeScript

#### Component Typing
```typescript
// Function components
const Component: React.FC<Props> = ({ prop }) => { };

// Or better (no implicit children)
function Component({ prop }: Props) { }
```

#### Props Interface
```typescript
interface Props {
  required: string;
  optional?: number;
  children?: React.ReactNode;
  onClick: (id: string) => void;
}
```

#### Generics
```typescript
function Component<T>({ data }: { data: T[] }) { }

interface Column<T> {
  key: keyof T;
  render: (value: T[keyof T], row: T) => React.ReactNode;
}
```

#### Event Types
```typescript
const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => { };
const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => { };
const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => { };
```

#### Hook Types
```typescript
const [state, setState] = useState<string>('');
const ref = useRef<HTMLDivElement>(null);
const memoized = useMemo<number>(() => expensiveCalc(), [dep]);
```

#### Utility Types
- ✅ `Partial<T>` - All properties optional
- ✅ `Required<T>` - All properties required
- ✅ `Pick<T, K>` - Select specific properties
- ✅ `Omit<T, K>` - Exclude specific properties
- ✅ `Record<K, V>` - Object with specific key/value types

---

## Performance Optimization

### React.memo
```typescript
const MemoizedComponent = React.memo(Component);

// With custom comparison
const MemoizedComponent = React.memo(Component, (prevProps, nextProps) => {
  return prevProps.id === nextProps.id; // true = don't re-render
});
```

**When to use:**
- Component receives same props often
- Expensive render
- Component is in a list

**When NOT to use:**
- Props change frequently
- Component is cheap to render
- Premature optimization

---

### useMemo
```typescript
const expensiveValue = useMemo(() => {
  return computeExpensiveValue(a, b);
}, [a, b]);
```

**Use cases:**
- Expensive calculations
- Referential equality (passing objects to children)
- Filtering/sorting large arrays

**Don't use for:**
- Simple calculations
- Values that change every render
- Everything (measure first!)

---

### useCallback
```typescript
const handleClick = useCallback(() => {
  doSomething(a, b);
}, [a, b]);
```

**Use cases:**
- Passing callbacks to memoized children
- Dependencies in other hooks
- Event handlers passed to many children

---

### Virtualization
```typescript
import { FixedSizeList } from 'react-window';

<FixedSizeList
  height={400}
  itemCount={10000}
  itemSize={35}
  width="100%"
>
  {Row}
</FixedSizeList>
```

**When to use:**
- Lists with 100+ items
- Tables with many rows
- Infinite scroll

---

## Async Patterns

### Request Cancellation
```typescript
useEffect(() => {
  const controller = new AbortController();
  
  fetch(url, { signal: controller.signal })
    .then(response => response.json())
    .then(setData)
    .catch(err => {
      if (err.name !== 'AbortError') {
        setError(err);
      }
    });
  
  return () => controller.abort();
}, [url]);
```

---

### Debouncing
```typescript
const debouncedValue = useDebounce(value, 500);

useEffect(() => {
  // API call with debounced value
}, [debouncedValue]);
```

---

### Race Condition Prevention
```typescript
// Method 1: AbortController (preferred)
useEffect(() => {
  const controller = new AbortController();
  fetchData({ signal: controller.signal });
  return () => controller.abort();
}, [query]);

// Method 2: Request ID
const requestIdRef = useRef(0);
useEffect(() => {
  const requestId = ++requestIdRef.current;
  fetchData().then(data => {
    if (requestId === requestIdRef.current) {
      setData(data);
    }
  });
}, [query]);
```

---

## Testing

### React Testing Library

#### Rendering
```typescript
import { render, screen } from '@testing-library/react';

test('renders component', () => {
  render(<Component />);
  expect(screen.getByText('Hello')).toBeInTheDocument();
});
```

#### User Interactions
```typescript
import userEvent from '@testing-library/user-event';

test('handles click', async () => {
  const user = userEvent.setup();
  render(<Button onClick={handleClick} />);
  await user.click(screen.getByRole('button'));
  expect(handleClick).toHaveBeenCalled();
});
```

#### Async Testing
```typescript
test('loads data', async () => {
  render(<Component />);
  expect(screen.getByText('Loading...')).toBeInTheDocument();
  
  const data = await screen.findByText('Loaded');
  expect(data).toBeInTheDocument();
});
```

#### Testing Hooks
```typescript
import { renderHook, waitFor } from '@testing-library/react';

test('useFetch hook', async () => {
  const { result } = renderHook(() => useFetch('/api/data'));
  
  expect(result.current.loading).toBe(true);
  
  await waitFor(() => {
    expect(result.current.loading).toBe(false);
  });
  
  expect(result.current.data).toBeDefined();
});
```

---

## Architecture

### Folder Structure
```
src/
  components/
    common/          # Reusable UI components
    features/        # Feature-specific components
  hooks/             # Custom hooks
  services/          # API calls
  types/             # TypeScript types
  utils/             # Helper functions
  contexts/          # React contexts
  pages/             # Page components
```

---

### API Layer
```typescript
// services/api.ts
class ApiClient {
  private baseURL: string;
  
  async get<T>(endpoint: string): Promise<T> {
    const response = await fetch(`${this.baseURL}${endpoint}`);
    if (!response.ok) throw new Error(response.statusText);
    return response.json();
  }
}

// services/userService.ts
export const userService = {
  getUsers: () => apiClient.get<User[]>('/users'),
  getUser: (id: string) => apiClient.get<User>(`/users/${id}`),
};
```

---

## Common Pitfalls

### 1. Stale Closures
```typescript
// ❌ Bad
useEffect(() => {
  setInterval(() => {
    console.log(count); // Always logs initial value!
  }, 1000);
}, []);

// ✅ Good
useEffect(() => {
  const interval = setInterval(() => {
    setCount(c => c + 1); // Functional update
  }, 1000);
  return () => clearInterval(interval);
}, []);
```

---

### 2. Missing Dependencies
```typescript
// ❌ Bad
useEffect(() => {
  doSomething(value);
}, []); // Missing 'value' dependency

// ✅ Good
useEffect(() => {
  doSomething(value);
}, [value]);
```

---

### 3. Infinite Loops
```typescript
// ❌ Bad
useEffect(() => {
  setData(newData); // Causes infinite loop!
});

// ✅ Good
useEffect(() => {
  setData(newData);
}, [dependency]); // Only when dependency changes
```

---

### 4. Not Cleaning Up
```typescript
// ❌ Bad
useEffect(() => {
  const timer = setTimeout(() => setShow(true), 1000);
}, []);

// ✅ Good
useEffect(() => {
  const timer = setTimeout(() => setShow(true), 1000);
  return () => clearTimeout(timer);
}, []);
```

---

### 5. Mutating State
```typescript
// ❌ Bad
const handleClick = () => {
  user.name = 'New Name';
  setUser(user); // Won't trigger re-render!
};

// ✅ Good
const handleClick = () => {
  setUser({ ...user, name: 'New Name' });
};
```

---

## Interview Tips

### Before the Interview
- ✅ Review all Week 1-6 exercises
- ✅ Practice on whiteboard/screenshare
- ✅ Prepare questions about the company
- ✅ Test your setup (camera, mic, internet)

### During the Interview
- ✅ Think out loud
- ✅ Ask clarifying questions
- ✅ Start with simple solution
- ✅ Mention edge cases
- ✅ Explain tradeoffs
- ✅ Test your code

### Communication
- "I'm using useMemo here to avoid re-computing on every render"
- "This could be optimized with virtual scrolling for larger datasets"
- "I'm handling the loading state to improve UX"
- "With more time, I'd add error boundaries and retry logic"

---

## Resources

### Official Documentation
- [React Documentation](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [React TypeScript Cheatsheet](https://react-typescript-cheatsheet.netlify.app/)

### Practice Platforms
- [StackBlitz](https://stackblitz.com/)
- [CodeSandbox](https://codesandbox.io/)
- [Karat](https://karat.com/) - Interview platform

### Books
- "React Hooks in Action" by John Larsen
- "Effective TypeScript" by Dan Vanderkam

---

## Final Checklist

Before your interview, make sure you can:

- ✅ Build a generic DataTable in 45 minutes
- ✅ Implement custom hooks from scratch
- ✅ Create an autocomplete with debouncing
- ✅ Explain React rendering lifecycle
- ✅ Optimize component performance
- ✅ Handle async operations properly
- ✅ Write TypeScript without errors
- ✅ Test components with React Testing Library
- ✅ Design scalable folder structures
- ✅ Discuss tradeoffs confidently

**You're ready!** 🚀
