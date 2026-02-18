# ES6+ JavaScript for Senior React Interviews

Finance companies test JavaScript fundamentals **before** React knowledge. Expect 1–2 pure JS questions in every interview (Karat, phone screen, or onsite). This reference covers what you must know cold.

---

## Table of Contents

1. [Closures & Scope](#1-closures--scope)
2. [this Keyword](#2-this-keyword)
3. [Prototypes & Inheritance](#3-prototypes--inheritance)
4. [Promises, async/await & the Event Loop](#4-promises-asyncawait--the-event-loop)
5. [Destructuring, Spread & Rest](#5-destructuring-spread--rest)
6. [Array & Object Methods](#6-array--object-methods)
7. [Map, Set, WeakMap, WeakRef](#7-map-set-weakmap-weakref)
8. [Optional Chaining & Nullish Coalescing](#8-optional-chaining--nullish-coalescing)
9. [Modules (import / export)](#9-modules-import--export)
10. [Proxy & Reflect](#10-proxy--reflect)
11. [Generators & Iterators](#11-generators--iterators)
12. [Common Interview Questions](#12-common-interview-questions)

---

## 1. Closures & Scope

### What Is a Closure?

A closure is a function that **remembers the variables from its outer scope** even after the outer function has returned.

```javascript
function createCounter(initial = 0) {
  let count = initial; // Enclosed variable

  return {
    increment: () => ++count,
    decrement: () => --count,
    getCount: () => count,
  };
}

const counter = createCounter(10);
counter.increment(); // 11
counter.increment(); // 12
counter.getCount();  // 12
// `count` is not accessible directly — it's private
```

### The Classic Interview Trap

```javascript
// ❌ What does this print?
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 100);
}
// Prints: 3, 3, 3 — because `var` is function-scoped, not block-scoped

// ✅ Fix 1: Use `let` (block-scoped)
for (let i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 100);
}
// Prints: 0, 1, 2

// ✅ Fix 2: IIFE (old-school but shows understanding)
for (var i = 0; i < 3; i++) {
  (function (j) {
    setTimeout(() => console.log(j), 100);
  })(i);
}
```

### Scope Chain

```
Global Scope
  └── Function Scope (outer)
        └── Block Scope (if/for/while)
              └── Block Scope (nested)
```

- `var` → function-scoped (hoisted to top of function)
- `let` / `const` → block-scoped (temporal dead zone until declaration)

### React Relevance: Stale Closures

```typescript
function Timer() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      console.log(count); // Always 0! Stale closure captures initial render's count
      setCount(prev => prev + 1); // ✅ Functional update avoids the stale closure
    }, 1000);
    return () => clearInterval(id);
  }, []);
}
```

---

## 2. `this` Keyword

### Rules (in order of precedence)

| Rule | Example | `this` is |
|------|---------|-----------|
| `new` binding | `new Foo()` | The new object |
| Explicit binding | `fn.call(obj)` / `fn.apply(obj)` / `fn.bind(obj)` | `obj` |
| Implicit binding | `obj.fn()` | `obj` |
| Default binding | `fn()` | `window` (sloppy) / `undefined` (strict) |
| Arrow function | `() => {}` | Inherits from enclosing scope (**lexical**) |

### Classic Interview Problem

```javascript
const user = {
  name: 'Alice',
  greet() {
    console.log(`Hi, I'm ${this.name}`);
  },
  greetLater() {
    setTimeout(function () {
      console.log(`Hi, I'm ${this.name}`); // ❌ this === window/undefined
    }, 100);
  },
  greetLaterFixed() {
    setTimeout(() => {
      console.log(`Hi, I'm ${this.name}`); // ✅ Arrow inherits `this` from greetLaterFixed
    }, 100);
  },
};

user.greet();          // "Hi, I'm Alice"
user.greetLater();     // "Hi, I'm undefined"
user.greetLaterFixed(); // "Hi, I'm Alice"

const greet = user.greet;
greet();               // "Hi, I'm undefined" — lost implicit binding!
```

### `call`, `apply`, `bind`

```javascript
function introduce(greeting, punctuation) {
  console.log(`${greeting}, I'm ${this.name}${punctuation}`);
}

const person = { name: 'Bob' };

introduce.call(person, 'Hello', '!');    // "Hello, I'm Bob!"
introduce.apply(person, ['Hello', '!']); // "Hello, I'm Bob!" (args as array)

const bound = introduce.bind(person, 'Hey');
bound('.');                               // "Hey, I'm Bob."
```

### React Relevance

```typescript
// ❌ Class component without binding
class MyComponent extends React.Component {
  handleClick() {
    console.log(this); // undefined — method lost `this` when passed as callback
  }
  render() {
    return <button onClick={this.handleClick}>Click</button>;
  }
}

// ✅ Fix: Arrow function in class field (auto-binds)
class MyComponent extends React.Component {
  handleClick = () => {
    console.log(this); // MyComponent instance
  };
}

// ✅✅ Best: Just use function components — no `this` issues
function MyComponent() {
  const handleClick = () => { /* no `this` needed */ };
}
```

---

## 3. Prototypes & Inheritance

### Prototype Chain

```javascript
const animal = {
  breathe() { return 'breathing'; },
};

const dog = Object.create(animal);
dog.bark = function () { return 'woof'; };

dog.bark();    // "woof"    — own property
dog.breathe(); // "breathing" — found via prototype chain

// The chain: dog → animal → Object.prototype → null
```

### ES6 Classes (Sugar Over Prototypes)

```typescript
class Account {
  #balance: number; // Private field (ES2022)

  constructor(
    public readonly id: string,
    public name: string,
    initialBalance: number,
  ) {
    this.#balance = initialBalance;
  }

  get balance(): number {
    return this.#balance;
  }

  deposit(amount: number): void {
    if (amount <= 0) throw new Error('Amount must be positive');
    this.#balance += amount;
  }

  withdraw(amount: number): void {
    if (amount > this.#balance) throw new Error('Insufficient funds');
    this.#balance -= amount;
  }
}

class SavingsAccount extends Account {
  constructor(id: string, name: string, balance: number, public interestRate: number) {
    super(id, name, balance);
  }

  addInterest(): void {
    this.deposit(this.balance * this.interestRate);
  }
}
```

### Interview Question: "Implement `instanceof`"

```javascript
function myInstanceOf(obj, Constructor) {
  let proto = Object.getPrototypeOf(obj);
  while (proto !== null) {
    if (proto === Constructor.prototype) return true;
    proto = Object.getPrototypeOf(proto);
  }
  return false;
}
```

---

## 4. Promises, async/await & the Event Loop

### The Event Loop

```
┌───────────────────────────┐
│        Call Stack          │  ← Synchronous code runs here
└───────────┬───────────────┘
            │ (empty?)
            ▼
┌───────────────────────────┐
│    Microtask Queue        │  ← Promise.then, queueMicrotask, MutationObserver
│    (runs ALL before next  │
│     macrotask)            │
└───────────┬───────────────┘
            │ (empty?)
            ▼
┌───────────────────────────┐
│    Macrotask Queue        │  ← setTimeout, setInterval, I/O, UI rendering
│    (runs ONE, then check  │
│     microtasks again)     │
└───────────────────────────┘
```

### Classic Interview Question

```javascript
console.log('1');

setTimeout(() => console.log('2'), 0);

Promise.resolve().then(() => console.log('3'));

console.log('4');

// Output: 1, 4, 3, 2
// Why: Sync first (1, 4), then microtask (3), then macrotask (2)
```

### Promise Patterns

```typescript
// Sequential
async function sequential() {
  const user = await fetchUser();     // Wait...
  const orders = await fetchOrders(user.id); // Then wait...
  return { user, orders };
}

// Parallel — MUCH faster
async function parallel() {
  const [user, products] = await Promise.all([
    fetchUser(),
    fetchProducts(),
  ]);
  return { user, products };
}

// Race — first to resolve wins
const result = await Promise.race([
  fetch('/api/data'),
  new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Timeout')), 5000)
  ),
]);

// allSettled — wait for all, even failures
const results = await Promise.allSettled([
  fetchUser(),
  fetchOrders(),
  fetchProducts(),
]);
// [
//   { status: 'fulfilled', value: user },
//   { status: 'rejected', reason: Error },
//   { status: 'fulfilled', value: products },
// ]

// any — first fulfilled (ignores rejections unless ALL reject)
const fastest = await Promise.any([
  fetchFromCDN1(),
  fetchFromCDN2(),
  fetchFromCDN3(),
]);
```

### Error Handling

```typescript
// ✅ Correct — catch at the right level
async function loadDashboard() {
  try {
    const [accounts, transactions] = await Promise.all([
      fetchAccounts(),
      fetchTransactions(),
    ]);
    return { accounts, transactions };
  } catch (error) {
    if (error instanceof TypeError) {
      // Network error
      return { error: 'Network unavailable' };
    }
    if (error instanceof HttpError && error.status === 401) {
      // Auth error — redirect
      redirectToLogin();
      return;
    }
    throw error; // Re-throw unexpected errors
  }
}
```

### Implement `Promise.all` (Interview Favourite)

```typescript
function promiseAll<T>(promises: Promise<T>[]): Promise<T[]> {
  return new Promise((resolve, reject) => {
    if (promises.length === 0) return resolve([]);

    const results: T[] = new Array(promises.length);
    let remaining = promises.length;

    promises.forEach((promise, index) => {
      Promise.resolve(promise)
        .then((value) => {
          results[index] = value;
          remaining--;
          if (remaining === 0) resolve(results);
        })
        .catch(reject); // First rejection rejects the whole thing
    });
  });
}
```

---

## 5. Destructuring, Spread & Rest

### Object Destructuring

```typescript
const user = { name: 'Alice', age: 30, role: 'admin', email: 'alice@bank.com' };

// Basic
const { name, age } = user;

// Rename
const { name: userName, role: userRole } = user;

// Default values
const { theme = 'light' } = settings;

// Nested
const { address: { city, postcode } } = customer;

// Rest — collect remaining properties
const { name, ...rest } = user;
// rest = { age: 30, role: 'admin', email: 'alice@bank.com' }
```

### Array Destructuring

```typescript
const [first, second, ...remaining] = [1, 2, 3, 4, 5];
// first = 1, second = 2, remaining = [3, 4, 5]

// Skip elements
const [, , third] = [1, 2, 3]; // third = 3

// Swap without temp variable
let a = 1, b = 2;
[a, b] = [b, a]; // a = 2, b = 1

// React hooks use this pattern
const [state, setState] = useState(initialValue);
```

### Spread Operator

```typescript
// Shallow copy object
const updated = { ...user, name: 'Bob' }; // Override name

// Merge objects
const config = { ...defaults, ...userConfig };

// Shallow copy array
const copy = [...items];

// Combine arrays
const all = [...oldItems, newItem, ...moreItems];

// Function arguments
const args = [1, 2, 3];
Math.max(...args); // 3
```

### ⚠️ Shallow vs Deep Copy

```typescript
const original = {
  name: 'Alice',
  address: { city: 'London' },
};

// Spread is SHALLOW — nested objects are still references!
const copy = { ...original };
copy.address.city = 'Manchester';
console.log(original.address.city); // 'Manchester' ← MUTATED!

// Deep copy options:
const deep1 = structuredClone(original);    // ✅ Modern (no functions/symbols)
const deep2 = JSON.parse(JSON.stringify(original)); // ⚠️ Loses undefined, Date, functions
```

---

## 6. Array & Object Methods

### Must-Know Array Methods

```typescript
const transactions = [
  { id: 1, amount: -50, category: 'food' },
  { id: 2, amount: 200, category: 'salary' },
  { id: 3, amount: -30, category: 'food' },
  { id: 4, amount: -100, category: 'rent' },
];

// map — transform each element (returns new array)
const amounts = transactions.map(t => t.amount);
// [-50, 200, -30, -100]

// filter — keep matching elements (returns new array)
const expenses = transactions.filter(t => t.amount < 0);

// reduce — accumulate to single value
const total = transactions.reduce((sum, t) => sum + t.amount, 0);
// 20

// find — first matching element (or undefined)
const salary = transactions.find(t => t.category === 'salary');

// findIndex — index of first match (or -1)
const idx = transactions.findIndex(t => t.id === 3);

// some — does ANY element match?
const hasExpenses = transactions.some(t => t.amount < 0); // true

// every — do ALL elements match?
const allPositive = transactions.every(t => t.amount > 0); // false

// flat — flatten nested arrays
const nested = [[1, 2], [3, [4, 5]]];
nested.flat();     // [1, 2, 3, [4, 5]]
nested.flat(Infinity); // [1, 2, 3, 4, 5]

// flatMap — map + flat(1)
const words = ['hello world', 'foo bar'];
words.flatMap(s => s.split(' ')); // ['hello', 'world', 'foo', 'bar']

// at — access from end with negative index
const last = transactions.at(-1);  // { id: 4, ... }

// groupBy (ES2024)
const grouped = Object.groupBy(transactions, t => t.category);
// { food: [...], salary: [...], rent: [...] }
```

### Chaining Example (Interview Common)

```typescript
// "Get the total spending on food"
const foodTotal = transactions
  .filter(t => t.category === 'food')
  .map(t => t.amount)
  .reduce((sum, amt) => sum + amt, 0);
// -80
```

### Object Methods

```typescript
const config = { theme: 'dark', lang: 'en', debug: false };

Object.keys(config);    // ['theme', 'lang', 'debug']
Object.values(config);  // ['dark', 'en', false]
Object.entries(config);  // [['theme','dark'], ['lang','en'], ['debug',false]]
Object.fromEntries([['a', 1], ['b', 2]]); // { a: 1, b: 2 }

// Check property existence
'theme' in config;                   // true
config.hasOwnProperty('theme');      // true (own, not prototype)
Object.hasOwn(config, 'theme');      // ✅ Modern replacement

// Freeze — prevent modification
const frozen = Object.freeze({ x: 1, y: 2 });
frozen.x = 99; // Silently fails (throws in strict mode)

// Freeze is SHALLOW — nested objects are still mutable!
```

---

## 7. Map, Set, WeakMap, WeakRef

### Map vs Object

```typescript
// Map — when keys are not strings
const cache = new Map<string, Response>();
cache.set('/api/users', response);
cache.get('/api/users');
cache.has('/api/users');
cache.delete('/api/users');
cache.size; // number of entries

// Map preserves insertion order and allows any key type
const componentMap = new Map<React.ComponentType, string>();

// Object — when keys are strings and you need JSON serialization
const config = { theme: 'dark' }; // JSON.stringify works
```

### Set — Unique Values

```typescript
const ids = new Set<number>();
ids.add(1);
ids.add(2);
ids.add(1); // No duplicate
ids.size;    // 2
ids.has(1);  // true

// Common interview pattern: remove duplicates
const unique = [...new Set([1, 2, 2, 3, 3, 3])]; // [1, 2, 3]

// Set operations (ES2025 / polyfill)
const a = new Set([1, 2, 3]);
const b = new Set([2, 3, 4]);
a.union(b);        // Set {1, 2, 3, 4}
a.intersection(b); // Set {2, 3}
a.difference(b);   // Set {1}
```

### WeakMap — Garbage-Collectible Keys

```typescript
// Keys MUST be objects — they don't prevent garbage collection
const metadata = new WeakMap<HTMLElement, { clicks: number }>();

function trackClicks(element: HTMLElement) {
  const data = metadata.get(element) ?? { clicks: 0 };
  data.clicks++;
  metadata.set(element, data);
}
// When `element` is removed from DOM and dereferenced, the WeakMap entry is auto-cleaned
```

**React use case:** Store per-component metadata without causing memory leaks.

### WeakRef — Weak References

```typescript
// Hold a reference that doesn't prevent garbage collection
class Cache<T extends object> {
  private ref: WeakRef<T> | null = null;

  set(value: T) { this.ref = new WeakRef(value); }

  get(): T | undefined {
    return this.ref?.deref(); // Returns undefined if GC'd
  }
}
```

---

## 8. Optional Chaining & Nullish Coalescing

### Optional Chaining (`?.`)

```typescript
const user = {
  name: 'Alice',
  address: {
    city: 'London',
  },
  getRole: () => 'admin',
};

// Property access
user?.address?.city;      // 'London'
user?.billing?.postcode;  // undefined (no crash!)

// Method call
user?.getRole?.();        // 'admin'
user?.nonExistent?.();    // undefined

// Array access
const first = users?.[0]?.name; // Safe even if users is nullish

// ⚠️ Only short-circuits on null/undefined, NOT on other falsy values
// 0?.toString()  → '0' (doesn't short-circuit)
// ''?.length     → 0   (doesn't short-circuit)
```

### Nullish Coalescing (`??`)

```typescript
// Returns right side ONLY for null/undefined — NOT for 0, '', false
const port = config.port ?? 3000;      // Uses 3000 only if port is null/undefined
const name = user.name ?? 'Anonymous';

// Compare with ||
const port2 = config.port || 3000;     // ❌ Also replaces 0 (valid port!)
const count = data.count || 10;        // ❌ Also replaces 0 (valid count!)

// Nullish assignment (??=)
user.nickname ??= user.name; // Assign only if nickname is null/undefined
```

### Logical Assignment Operators

```typescript
x ||= y;   // x = x || y  (assign if falsy)
x &&= y;   // x = x && y  (assign if truthy)
x ??= y;   // x = x ?? y  (assign if nullish)

// Real-world: initialise config
options.timeout ??= 5000;
options.retries ??= 3;
```

---

## 9. Modules (import / export)

### Named Exports

```typescript
// utils.ts
export function formatCurrency(amount: number): string { ... }
export function formatDate(date: Date): string { ... }
export const API_URL = 'https://api.bank.com';

// consumer.ts
import { formatCurrency, formatDate } from './utils';
import { formatCurrency as fmtMoney } from './utils'; // Rename
import * as Utils from './utils'; // Namespace import
```

### Default Export

```typescript
// DataTable.tsx
export default function DataTable<T>({ data, columns }: Props<T>) { ... }

// consumer.tsx
import DataTable from './DataTable'; // Any name works
```

### Re-exports (Barrel Files)

```typescript
// hooks/index.ts
export { useDebounce } from './useDebounce';
export { useFetch } from './useFetch';
export { useLocalStorage } from './useLocalStorage';

// consumer.ts
import { useDebounce, useFetch } from './hooks';
```

### Dynamic Import (Code Splitting)

```typescript
// Lazy load a route
const Dashboard = React.lazy(() => import('./pages/Dashboard'));

// Dynamic import for conditional logic
async function loadChart() {
  const { Chart } = await import('chart.js');
  return new Chart(canvas, config);
}
```

---

## 10. Proxy & Reflect

### Proxy — Intercept Object Operations

```typescript
// Validation proxy
function createValidated<T extends Record<string, unknown>>(obj: T): T {
  return new Proxy(obj, {
    set(target, prop, value) {
      if (typeof prop === 'string' && prop.startsWith('_')) {
        throw new Error(`Cannot set private property: ${String(prop)}`);
      }
      return Reflect.set(target, prop, value);
    },
    get(target, prop) {
      const value = Reflect.get(target, prop);
      if (value === undefined) {
        console.warn(`Accessing undefined property: ${String(prop)}`);
      }
      return value;
    },
  });
}

const config = createValidated({ port: 3000, host: 'localhost' });
config.port = 8080;  // ✅ Works
config._secret = 'x'; // ❌ Throws
```

### React Relevance

- MobX and Vue 3 use `Proxy` for reactivity
- Immer uses `Proxy` for draft state (used by Redux Toolkit)
- Useful for logging, validation, access control

---

## 11. Generators & Iterators

### Generator Functions

```typescript
function* idGenerator(): Generator<number> {
  let id = 0;
  while (true) {
    yield ++id;
  }
}

const gen = idGenerator();
gen.next(); // { value: 1, done: false }
gen.next(); // { value: 2, done: false }

// Spread into array (careful with infinite generators!)
function* range(start: number, end: number) {
  for (let i = start; i <= end; i++) yield i;
}
[...range(1, 5)]; // [1, 2, 3, 4, 5]
```

### Async Generators (Streaming)

```typescript
async function* streamTransactions(accountId: string) {
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const response = await fetch(`/api/transactions?account=${accountId}&page=${page}`);
    const data = await response.json();
    yield* data.transactions; // Yield each transaction individually
    hasMore = data.hasNext;
    page++;
  }
}

// Usage
for await (const txn of streamTransactions('acc-123')) {
  console.log(txn.amount);
  if (txn.amount > 10000) break; // Can stop early!
}
```

### The Iterable Protocol

```typescript
class NumberRange {
  constructor(private start: number, private end: number) {}

  [Symbol.iterator]() {
    let current = this.start;
    const end = this.end;
    return {
      next(): IteratorResult<number> {
        if (current <= end) {
          return { value: current++, done: false };
        }
        return { value: undefined, done: true };
      },
    };
  }
}

// Now works with for...of, spread, destructuring
const range = new NumberRange(1, 5);
for (const n of range) console.log(n); // 1, 2, 3, 4, 5
const arr = [...range]; // [1, 2, 3, 4, 5]
```

---

## 12. Common Interview Questions

### Q1: "What's the output?"

```javascript
console.log(typeof null);        // "object" — historic JS bug
console.log(typeof undefined);   // "undefined"
console.log(typeof NaN);         // "number"
console.log(NaN === NaN);        // false — use Number.isNaN()

console.log(0.1 + 0.2 === 0.3); // false — floating point
// Fix: Math.abs(0.1 + 0.2 - 0.3) < Number.EPSILON
```

### Q2: "Explain hoisting"

```javascript
console.log(x); // undefined (var is hoisted, but not the assignment)
var x = 5;

console.log(y); // ❌ ReferenceError (let has temporal dead zone)
let y = 5;

greet();        // ✅ Works (function declarations are fully hoisted)
function greet() { console.log('hello'); }

greet2();       // ❌ TypeError (arrow/expression not hoisted)
const greet2 = () => console.log('hello');
```

### Q3: "Implement debounce"

```typescript
function debounce<T extends (...args: any[]) => void>(
  fn: T,
  delay: number,
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>;

  return function (...args: Parameters<T>) {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}
```

### Q4: "Implement throttle"

```typescript
function throttle<T extends (...args: any[]) => void>(
  fn: T,
  limit: number,
): (...args: Parameters<T>) => void {
  let inThrottle = false;

  return function (...args: Parameters<T>) {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => { inThrottle = false; }, limit);
    }
  };
}
```

### Q5: "Implement deep clone"

```typescript
function deepClone<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime()) as T;
  if (obj instanceof RegExp) return new RegExp(obj.source, obj.flags) as T;
  if (Array.isArray(obj)) return obj.map(deepClone) as T;

  const cloned = Object.create(Object.getPrototypeOf(obj));
  for (const key of Object.keys(obj)) {
    cloned[key] = deepClone((obj as any)[key]);
  }
  return cloned;
}

// Or just use structuredClone() in modern environments
```

### Q6: "Implement `Array.prototype.flat`"

```typescript
function flat<T>(arr: (T | T[])[], depth: number = 1): T[] {
  if (depth <= 0) return arr as T[];

  return arr.reduce<T[]>((result, item) => {
    if (Array.isArray(item)) {
      result.push(...flat(item, depth - 1));
    } else {
      result.push(item);
    }
    return result;
  }, []);
}
```

### Q7: "Implement curry"

```typescript
function curry(fn: (...args: any[]) => any) {
  return function curried(...args: any[]): any {
    if (args.length >= fn.length) {
      return fn(...args);
    }
    return (...moreArgs: any[]) => curried(...args, ...moreArgs);
  };
}

const add = (a: number, b: number, c: number) => a + b + c;
const curriedAdd = curry(add);
curriedAdd(1)(2)(3);    // 6
curriedAdd(1, 2)(3);    // 6
curriedAdd(1)(2, 3);    // 6
```

### Q8: "Event loop ordering"

```javascript
console.log('A');

setTimeout(() => console.log('B'), 0);

Promise.resolve()
  .then(() => {
    console.log('C');
    return Promise.resolve();
  })
  .then(() => console.log('D'));

queueMicrotask(() => console.log('E'));

console.log('F');

// Output: A, F, C, E, D, B
// Sync (A, F) → Microtasks (C, E, D) → Macrotask (B)
```

---

## Quick Reference Card

| Feature | Syntax | Notes |
|---------|--------|-------|
| `let` / `const` | Block-scoped | Always prefer over `var` |
| Arrow functions | `() => {}` | Lexical `this`, no `arguments` |
| Template literals | `` `Hello ${name}` `` | Multi-line, expressions |
| Destructuring | `const { a, b } = obj` | Works on objects and arrays |
| Spread | `{ ...obj }` / `[...arr]` | Shallow copy only |
| Rest | `(...args)` | Collect remaining arguments |
| Optional chaining | `obj?.prop?.method?.()` | Short-circuits on null/undefined |
| Nullish coalescing | `value ?? fallback` | Only null/undefined triggers fallback |
| `Promise.all` | Wait for all | Fails fast on first rejection |
| `Promise.allSettled` | Wait for all | Never rejects, gives status array |
| `Promise.race` | First to settle | Useful for timeouts |
| `Promise.any` | First to fulfil | Ignores rejections |
| `Map` / `Set` | Collection types | Any key type, ordered |
| `WeakMap` / `WeakSet` | Weak references | Keys can be garbage collected |
| `Proxy` | Intercept operations | Validation, logging, reactivity |
| Generators | `function*` | Lazy iteration, async streams |
| `structuredClone` | Deep copy | Modern built-in, no functions |
| `Object.groupBy` | Group array by key | ES2024 |
| `Array.at(-1)` | Access from end | ES2022 |
