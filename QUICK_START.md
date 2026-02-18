# Quick Reference: React + TypeScript Interview Prep

## 🔥 Most Important Exercises (Priority Order)

### 1. Generic Data Table ⭐⭐⭐
**Location:** `week-1/exercise-1-data-table/`  
**Time:** 45-60 minutes  
**Why:** Asked in 70% of senior React interviews

**Quick Tips:**
- Use TypeScript generics: `<T extends Record<string, any>>`
- Use `keyof T` for column keys
- Memoize sorting with `useMemo`
- Handle loading/error/empty states

**Start Here:** `week-1/exercise-1-data-table/README.md`

---

### 2. Custom Hooks ⭐⭐⭐
**Location:** `week-1/exercise-2-custom-hooks/`  
**Time:** 10-15 minutes each  
**Why:** Tests React fundamentals

**Must Know:**
- `useDebounce` - Most common
- `useFetch` - Second most common
- `useLocalStorage`

**Start Here:** `week-1/exercise-2-custom-hooks/README.md`

---

### 3. Autocomplete ⭐⭐⭐
**Location:** `week-2/exercise-4-autocomplete/`  
**Time:** 45 minutes  
**Why:** Very common in Karat interviews

**Quick Tips:**
- Debounce input (300-500ms)
- Cancel previous requests
- Keyboard navigation (↑↓ Enter Esc)
- Loading indicator

---

## 📋 Interview Cheat Sheet

### TypeScript Generics
```typescript
// Component
function DataTable<T>({ data }: { data: T[] }) { }

// Column with keyof
interface Column<T> {
  key: keyof T;
  render?: (value: T[keyof T]) => React.ReactNode;
}
```

### useMemo vs useCallback
```typescript
// useMemo - memoize VALUES
const sorted = useMemo(() => data.sort(), [data]);

// useCallback - memoize FUNCTIONS
const handleClick = useCallback(() => {}, []);

// They're related:
useCallback(fn, deps) === useMemo(() => fn, deps)
```

### Debouncing Pattern
```typescript
const [search, setSearch] = useState('');
const debouncedSearch = useDebounce(search, 300);

useEffect(() => {
  fetchResults(debouncedSearch);
}, [debouncedSearch]);
```

### Request Cancellation
```typescript
useEffect(() => {
  const controller = new AbortController();
  
  fetch(url, { signal: controller.signal })
    .then(/* ... */);
  
  return () => controller.abort();
}, [url]);
```

### Common Event Types
```typescript
onClick: (e: React.MouseEvent<HTMLButtonElement>) => void
onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
onSubmit: (e: React.FormEvent<HTMLFormElement>) => void
onKeyDown: (e: React.KeyboardEvent) => void
```

---

## ⚠️ Common Mistakes to Avoid

### 1. Using `any`
```typescript
// ❌ Bad
function Table({ data }: { data: any[] }) { }

// ✅ Good
function Table<T>({ data }: { data: T[] }) { }
```

### 2. Missing Cleanup
```typescript
// ❌ Bad - memory leak
useEffect(() => {
  setTimeout(() => setShow(true), 1000);
}, []);

// ✅ Good
useEffect(() => {
  const timer = setTimeout(() => setShow(true), 1000);
  return () => clearTimeout(timer);
}, []);
```

### 3. Mutating State
```typescript
// ❌ Bad
data.sort();
setData(data);

// ✅ Good
setData([...data].sort());
```

### 4. Not Debouncing
```typescript
// ❌ Bad - API call every keystroke
<input onChange={(e) => fetch(e.target.value)} />

// ✅ Good - debounced
const debouncedSearch = useDebounce(search, 300);
useEffect(() => fetch(debouncedSearch), [debouncedSearch]);
```

### 5. Race Conditions
```typescript
// ❌ Bad - results can arrive out of order
useEffect(() => {
  fetch(query).then(setResults);
}, [query]);

// ✅ Good - cancel previous requests
useEffect(() => {
  const controller = new AbortController();
  fetch(query, { signal: controller.signal }).then(setResults);
  return () => controller.abort();
}, [query]);
```

---

## 🎯 45-Minute Exercise Checklist

When coding in an interview:

### First 5 Minutes
- ✅ Clarify requirements
- ✅ Discuss approach
- ✅ Draw component structure
- ✅ Mention edge cases

### Next 30 Minutes
- ✅ Write TypeScript interfaces first
- ✅ Implement core logic
- ✅ Handle loading/error states
- ✅ Add basic styling

### Last 10 Minutes
- ✅ Test manually
- ✅ Fix obvious bugs
- ✅ Explain what you'd add with more time
- ✅ Discuss tradeoffs

---

## 💬 What to Say in Interviews

### Starting
- "Let me clarify the requirements first..."
- "I'll start by defining the TypeScript types..."
- "The main challenge here is [X], so I'll..."

### While Coding
- "I'm using useMemo here to avoid re-computing..."
- "I'm creating a copy with [...data] to avoid mutation..."
- "I'll add cleanup here to prevent memory leaks..."

### Edge Cases
- "I should handle the loading state..."
- "What if the data is empty?"
- "I need to cancel this request on unmount..."

### Finishing
- "With more time, I'd add [X, Y, Z]..."
- "This could be optimized with virtualization..."
- "I'd add error boundaries in production..."

---

## 📊 Time Budget for Common Questions

| Exercise | Setup | Core | Polish | Total |
|----------|-------|------|--------|-------|
| Data Table | 5min | 25min | 15min | 45min |
| Autocomplete | 5min | 25min | 15min | 45min |
| Custom Hook | 2min | 8min | - | 10min |
| Modal | 5min | 15min | 10min | 30min |

---

## 🏆 Before Interview Checklist

### Day Before
- ✅ Review Week 1 exercises
- ✅ Practice DataTable from memory
- ✅ Review common mistakes
- ✅ Test your setup (camera, mic, screen share)

### 1 Hour Before
- ✅ Review this cheat sheet
- ✅ Review TypeScript generics
- ✅ Do 1 warm-up exercise
- ✅ Prepare questions for interviewer

### During Interview
- ✅ Think out loud
- ✅ Ask clarifying questions
- ✅ Start simple, then optimize
- ✅ Test your code
- ✅ Explain tradeoffs

---

## 📚 Quick Links

### Week 1 (Start Here)
- [Week 1 Overview](week-1/README.md)
- [Exercise 1: Data Table](week-1/exercise-1-data-table/README.md)
- [Exercise 2: Custom Hooks](week-1/exercise-2-custom-hooks/README.md)

### Week 2
- [Week 2 Overview](week-2/README.md)
- [Exercise 4: Autocomplete](week-2/exercise-4-autocomplete/README.md)

### Reference
- [Must-Know Concepts](appendices/README.md)
- [Main README](README.md)

---

## 🚀 Start Your Prep

**Right now:**
1. Open `week-1/exercise-1-data-table/README.md`
2. Read the problem (5 mins)
3. Try to implement (45 mins)
4. Compare with solution
5. Study explanation.md

**Good luck!** 🎯
