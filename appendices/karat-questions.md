# Karat-Style Interview Questions

These are the types of questions commonly asked in Karat technical screens and
similar first-round coding interviews for React/frontend positions.

---

## Format

Karat interviews typically:
- Last **60 minutes** (5 min intro, 45 min coding, 10 min questions)
- Use a **shared editor** (CoderPad, CodeSignal)
- Have **2 questions** (1 warm-up, 1 main)
- Focus on **working code**, not perfection
- Want to see **communication** and **problem-solving process**

---

## Warm-Up Questions (15 min)

### Q1: Array Transformation
Given an array of transactions, group them by category and calculate totals:

```typescript
interface Transaction {
  id: number;
  category: string;
  amount: number;
  type: 'credit' | 'debit';
}

// Input
const transactions: Transaction[] = [
  { id: 1, category: 'Food', amount: 25, type: 'debit' },
  { id: 2, category: 'Salary', amount: 5000, type: 'credit' },
  { id: 3, category: 'Food', amount: 30, type: 'debit' },
  { id: 4, category: 'Transport', amount: 50, type: 'debit' },
  { id: 5, category: 'Food', amount: 15, type: 'debit' },
];

// Expected output
// {
//   Food: { total: 70, count: 3 },
//   Salary: { total: 5000, count: 1 },
//   Transport: { total: 50, count: 1 }
// }
```

**Solution:**
```typescript
function groupByCategory(
  transactions: Transaction[]
): Record<string, { total: number; count: number }> {
  return transactions.reduce((acc, txn) => {
    if (!acc[txn.category]) {
      acc[txn.category] = { total: 0, count: 0 };
    }
    acc[txn.category].total += txn.amount;
    acc[txn.category].count += 1;
    return acc;
  }, {} as Record<string, { total: number; count: number }>);
}
```

---

### Q2: Debounce Implementation
Implement a debounce function:

```typescript
function debounce<T extends (...args: any[]) => void>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;

  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}
```

**Follow-up:** Add a `cancel()` method and an `immediate` option.

```typescript
function debounce<T extends (...args: any[]) => void>(
  fn: T,
  delay: number,
  immediate = false
) {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const debounced = (...args: Parameters<T>) => {
    const callNow = immediate && !timeoutId;

    if (timeoutId) clearTimeout(timeoutId);

    timeoutId = setTimeout(() => {
      timeoutId = null;
      if (!immediate) fn(...args);
    }, delay);

    if (callNow) fn(...args);
  };

  debounced.cancel = () => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = null;
  };

  return debounced;
}
```

---

### Q3: Flatten Nested Object
Flatten a deeply nested object with dot-notation keys:

```typescript
// Input
const nested = {
  a: 1,
  b: { c: 2, d: { e: 3 } },
  f: [4, 5],
};

// Output
// { 'a': 1, 'b.c': 2, 'b.d.e': 3, 'f.0': 4, 'f.1': 5 }
```

**Solution:**
```typescript
function flatten(
  obj: Record<string, any>,
  prefix = '',
  result: Record<string, any> = {}
): Record<string, any> {
  for (const key in obj) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    const value = obj[key];

    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      flatten(value, fullKey, result);
    } else if (Array.isArray(value)) {
      value.forEach((item, index) => {
        if (typeof item === 'object' && item !== null) {
          flatten(item, `${fullKey}.${index}`, result);
        } else {
          result[`${fullKey}.${index}`] = item;
        }
      });
    } else {
      result[fullKey] = value;
    }
  }

  return result;
}
```

---

## Main Questions (30 min)

### Q4: Build a Star Rating Component
Build a reusable star rating component:

**Requirements:**
- Display 5 stars
- Click a star to set rating
- Hover preview (highlight stars up to hovered one)
- Support read-only mode
- Accept `onChange` callback
- Accessible (keyboard nav, ARIA)

**Solution:**
```typescript
import React, { useState, useCallback } from 'react';

interface StarRatingProps {
  value: number;
  onChange?: (rating: number) => void;
  max?: number;
  readOnly?: boolean;
  size?: number;
}

export default function StarRating({
  value,
  onChange,
  max = 5,
  readOnly = false,
  size = 24,
}: StarRatingProps) {
  const [hoverValue, setHoverValue] = useState<number | null>(null);

  const displayValue = hoverValue ?? value;

  const handleClick = useCallback(
    (rating: number) => {
      if (!readOnly && onChange) {
        onChange(rating);
      }
    },
    [readOnly, onChange]
  );

  return (
    <div
      role="radiogroup"
      aria-label="Star rating"
      style={{ display: 'inline-flex', gap: 2 }}
      onMouseLeave={() => !readOnly && setHoverValue(null)}
    >
      {Array.from({ length: max }, (_, i) => {
        const starValue = i + 1;
        const isFilled = starValue <= displayValue;

        return (
          <button
            key={starValue}
            role="radio"
            aria-checked={starValue === value}
            aria-label={`${starValue} star${starValue > 1 ? 's' : ''}`}
            disabled={readOnly}
            onClick={() => handleClick(starValue)}
            onMouseEnter={() => !readOnly && setHoverValue(starValue)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' && starValue < max) {
                handleClick(starValue + 1);
              }
              if (e.key === 'ArrowLeft' && starValue > 1) {
                handleClick(starValue - 1);
              }
            }}
            style={{
              background: 'none',
              border: 'none',
              cursor: readOnly ? 'default' : 'pointer',
              padding: 2,
              fontSize: size,
              color: isFilled ? '#f59e0b' : '#d1d5db',
              transition: 'color 0.15s',
            }}
          >
            ★
          </button>
        );
      })}
    </div>
  );
}
```

---

### Q5: Build a Tabs Component
Build an accessible tabs component:

**Requirements:**
- Render tab headers and content panels
- Click tab to switch content
- Only one panel visible at a time
- Keyboard navigation (Arrow keys between tabs)
- Proper ARIA attributes

**Solution:**
```typescript
import React, { useState, useRef, useCallback } from 'react';

interface Tab {
  id: string;
  label: string;
  content: React.ReactNode;
}

interface TabsProps {
  tabs: Tab[];
  defaultActiveId?: string;
  onChange?: (id: string) => void;
}

export default function Tabs({ tabs, defaultActiveId, onChange }: TabsProps) {
  const [activeId, setActiveId] = useState(defaultActiveId ?? tabs[0]?.id);
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const handleSelect = useCallback(
    (id: string) => {
      setActiveId(id);
      onChange?.(id);
    },
    [onChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, currentIndex: number) => {
      let nextIndex: number | null = null;

      if (e.key === 'ArrowRight') {
        nextIndex = (currentIndex + 1) % tabs.length;
      } else if (e.key === 'ArrowLeft') {
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      } else if (e.key === 'Home') {
        nextIndex = 0;
      } else if (e.key === 'End') {
        nextIndex = tabs.length - 1;
      }

      if (nextIndex !== null) {
        e.preventDefault();
        const nextTab = tabs[nextIndex];
        handleSelect(nextTab.id);
        tabRefs.current.get(nextTab.id)?.focus();
      }
    },
    [tabs, handleSelect]
  );

  const activeTab = tabs.find((t) => t.id === activeId);

  return (
    <div>
      <div
        role="tablist"
        style={{
          display: 'flex',
          borderBottom: '2px solid #e5e7eb',
        }}
      >
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            ref={(el) => {
              if (el) tabRefs.current.set(tab.id, el);
            }}
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={tab.id === activeId}
            aria-controls={`panel-${tab.id}`}
            tabIndex={tab.id === activeId ? 0 : -1}
            onClick={() => handleSelect(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            style={{
              padding: '10px 20px',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              fontWeight: tab.id === activeId ? 600 : 400,
              color: tab.id === activeId ? '#2563eb' : '#6b7280',
              borderBottom:
                tab.id === activeId ? '2px solid #2563eb' : '2px solid transparent',
              marginBottom: -2,
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab && (
        <div
          role="tabpanel"
          id={`panel-${activeTab.id}`}
          aria-labelledby={`tab-${activeTab.id}`}
          style={{ padding: 16 }}
        >
          {activeTab.content}
        </div>
      )}
    </div>
  );
}
```

---

### Q6: Event Emitter
Implement a typed event emitter:

```typescript
type EventHandler<T = any> = (data: T) => void;

class EventEmitter {
  private listeners = new Map<string, Set<EventHandler>>();

  on<T>(event: string, handler: EventHandler<T>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);

    // Return unsubscribe function
    return () => {
      this.listeners.get(event)?.delete(handler);
    };
  }

  emit<T>(event: string, data: T): void {
    this.listeners.get(event)?.forEach((handler) => handler(data));
  }

  off(event: string, handler: EventHandler): void {
    this.listeners.get(event)?.delete(handler);
  }

  once<T>(event: string, handler: EventHandler<T>): () => void {
    const wrapper: EventHandler<T> = (data) => {
      handler(data);
      this.off(event, wrapper);
    };
    return this.on(event, wrapper);
  }

  removeAllListeners(event?: string): void {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }
}
```

---

### Q7: LRU Cache
Implement a Least Recently Used cache:

```typescript
class LRUCache<K, V> {
  private capacity: number;
  private cache = new Map<K, V>();

  constructor(capacity: number) {
    this.capacity = capacity;
  }

  get(key: K): V | undefined {
    if (!this.cache.has(key)) return undefined;

    // Move to end (most recently used)
    const value = this.cache.get(key)!;
    this.cache.delete(key);
    this.cache.set(key, value);
    return value;
  }

  put(key: K, value: V): void {
    // If key exists, delete to re-insert at end
    if (this.cache.has(key)) {
      this.cache.delete(key);
    }

    // If at capacity, delete oldest (first item)
    if (this.cache.size >= this.capacity) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      }
    }

    this.cache.set(key, value);
  }

  get size(): number {
    return this.cache.size;
  }

  clear(): void {
    this.cache.clear();
  }
}
```

---

### Q8: Promise.all Implementation
Implement a simplified `Promise.all`:

```typescript
function promiseAll<T>(promises: Promise<T>[]): Promise<T[]> {
  return new Promise((resolve, reject) => {
    if (promises.length === 0) {
      resolve([]);
      return;
    }

    const results: T[] = new Array(promises.length);
    let completed = 0;

    promises.forEach((promise, index) => {
      Promise.resolve(promise)
        .then((value) => {
          results[index] = value;
          completed++;

          if (completed === promises.length) {
            resolve(results);
          }
        })
        .catch(reject);
    });
  });
}
```

---

## Tips for Karat Interviews

### Before Writing Code
1. **Restate the problem** — "So I need to build X that does Y, correct?"
2. **Clarify edge cases** — "What should happen if the input is empty?"
3. **Outline your approach** — "I'll start with the data structure, then the UI"

### While Writing Code
4. **Narrate your thinking** — "I'm using a Map here because O(1) lookup..."
5. **Start with the happy path** — Get it working, then handle edge cases
6. **Write clean code** — Variable names matter, even in interviews

### If You Get Stuck
7. **Say it out loud** — "I'm stuck on X, let me think about this differently"
8. **Simplify** — "Let me solve a simpler version first"
9. **Ask for hints** — "Could you give me a hint about the data structure?"

### After Writing Code
10. **Walk through an example** — Trace through your code with sample input
11. **Discuss trade-offs** — "This is O(n) time, O(n) space. We could optimize..."
12. **Mention what you'd add** — "In production, I'd add error handling and tests"

---

## Difficulty Ratings

| Question | Difficulty | Time | Key Concept |
|----------|-----------|------|-------------|
| Q1: Array Grouping | ⭐ | 5-10 min | reduce, TypeScript |
| Q2: Debounce | ⭐⭐ | 10 min | Closures, timers |
| Q3: Flatten Object | ⭐⭐ | 10-15 min | Recursion |
| Q4: Star Rating | ⭐⭐⭐ | 20-25 min | React, a11y, events |
| Q5: Tabs | ⭐⭐⭐ | 20-25 min | React, ARIA, keyboard |
| Q6: Event Emitter | ⭐⭐ | 15 min | Design patterns, generics |
| Q7: LRU Cache | ⭐⭐⭐ | 15-20 min | Data structures, Map |
| Q8: Promise.all | ⭐⭐⭐ | 15 min | Promises, async |
