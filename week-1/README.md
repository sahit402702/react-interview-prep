# Week 1 — Core React + TypeScript Mastery

## Goal
Master the fundamentals that are tested in **every** senior React interview. You must be flawless in hooks, TypeScript, and building reusable components.

---

## Overview

This week focuses on:
1. **TypeScript Generics** - Essential for reusable components
2. **Custom Hooks** - Shows understanding of React internals
3. **Component Patterns** - Portals, compound components, composition

These three topics appear in **90% of senior interviews**.

---

## Exercises

### [Exercise 1: Generic Data Table Component](./exercise-1-data-table/README.md) ⭐⭐⭐
**Difficulty:** Hard  
**Time:** 2-3 hours  
**Importance:** CRITICAL - Asked in 70% of interviews

Build a fully generic, reusable data table with:
- TypeScript generics
- Sorting
- Filtering
- Pagination
- Loading/empty states

**Why it's asked:** Tests your ability to build production-ready, reusable components.

---

### [Exercise 2: Custom Hooks Library](./exercise-2-custom-hooks/README.md) ⭐⭐⭐
**Difficulty:** Medium  
**Time:** 2 hours  
**Importance:** CRITICAL - Asked in 60% of interviews

Implement these 6 hooks from scratch:
- `useDebounce`
- `useThrottle`
- `useFetch`
- `useLocalStorage`
- `usePrevious`
- `useToggle`

**Why it's asked:** Tests your understanding of React hooks internals.

---

### [Exercise 3: Modal Component with Portal](./exercise-3-modal/README.md) ⭐⭐
**Difficulty:** Medium  
**Time:** 1-2 hours  
**Importance:** HIGH - Asked in 40% of interviews

Build a production-ready modal with:
- React Portal
- Close on Escape key
- Close on outside click
- Focus trap
- Accessible (ARIA)

**Why it's asked:** Tests portal usage and event handling.

---

## Learning Path

### Day 1-2: Generic Data Table
- Study TypeScript generics
- Understand table architecture
- Build sorting logic
- Implement pagination

### Day 3-4: Custom Hooks
- Review hooks rules
- Implement debounce/throttle
- Build fetch hook with caching
- Create localStorage hook

### Day 5-6: Modal Component
- Learn React Portal
- Implement keyboard handlers
- Add focus management
- Practice accessibility

### Day 7: Review & Practice
- Code all three without looking
- Time yourself
- Review common mistakes

---

## Key Concepts to Master

### TypeScript Generics
```typescript
// This is ESSENTIAL for senior roles
interface DataTableProps<T> {
  data: T[]
  columns: Column<T>[]
  onRowClick?: (row: T) => void
}

function DataTable<T>({ data, columns }: DataTableProps<T>) {
  // TypeScript infers T from usage
}
```

### Custom Hooks Rules
1. Must start with "use"
2. Can call other hooks
3. Should be pure (same input = same output)
4. Should have cleanup for side effects

### Component Composition
```typescript
// Good: Composition
<Modal>
  <Modal.Header>Title</Modal.Header>
  <Modal.Body>Content</Modal.Body>
</Modal>

// Bad: Props explosion
<Modal title="Title" body="Content" />
```

---

## Common Interview Questions (Week 1)

### Q: Why use generics in React components?
**A:** Generics allow components to work with any data type while maintaining type safety. Without generics, you'd need to use `any` or create separate components for each type.

### Q: What's the difference between useMemo and useCallback?
**A:** 
- `useMemo` memoizes a **value**
- `useCallback` memoizes a **function**
- `useCallback(fn, deps)` is equivalent to `useMemo(() => fn, deps)`

### Q: When should you create a custom hook?
**A:** When you have stateful logic that:
1. Is reused across components
2. Involves React hooks
3. Benefits from encapsulation

### Q: Why use React Portal for modals?
**A:** Portals render children outside the parent DOM hierarchy, avoiding z-index and overflow issues while maintaining React event bubbling.

---

## Real Interview Example (Karat)

**Problem:** Build a generic table component that displays data with sortable columns.

**Time:** 45 minutes

**Requirements:**
- TypeScript generics
- Click column header to sort
- Display loading state
- Handle empty state

**What they're testing:**
- Can you use generics correctly?
- Do you handle edge cases?
- Is your code clean and typed?
- Can you finish in time?

**See [Exercise 1](./exercise-1-data-table/README.md) for full solution.**

---

## Mistakes to Avoid

❌ Using `any` instead of generics  
❌ Not cleaning up side effects in hooks  
❌ Forgetting to memoize callbacks in lists  
❌ Not handling loading/error states  
❌ Poor TypeScript types (too loose or too strict)  
❌ Not considering accessibility  

✅ Use proper TypeScript generics  
✅ Always cleanup useEffect  
✅ Memoize callbacks passed to children  
✅ Always handle loading/error/empty  
✅ Use strict TypeScript  
✅ Add ARIA labels  

---

## Practice Schedule

### Monday
- Read all three exercise READMEs
- Study provided solutions
- Understand the patterns

### Tuesday-Thursday
- Implement each exercise yourself
- Don't look at solutions
- Time yourself

### Friday
- Compare your solutions
- Fix mistakes
- Learn from differences

### Weekend
- Practice all three again from memory
- Aim to complete each in under 1 hour
- Review TypeScript concepts

---

## Success Metrics

By end of Week 1, you should be able to:

✅ Build a generic component in TypeScript  
✅ Create custom hooks from scratch  
✅ Use React Portal correctly  
✅ Handle keyboard events  
✅ Implement proper TypeScript types  
✅ Complete any Week 1 exercise in < 1 hour  

---

## Next Week Preview

**Week 2** covers async patterns and API integration:
- Autocomplete with API calls
- Infinite scroll
- Advanced fetch hooks
- Debouncing in practice

These build on Week 1 foundations.

---

## Resources

- [React TypeScript Cheatsheet](https://react-typescript-cheatsheet.netlify.app/)
- [React Hooks Documentation](https://react.dev/reference/react)
- [TypeScript Handbook - Generics](https://www.typescriptlang.org/docs/handbook/2/generics.html)

---

**Ready?** Start with [Exercise 1: Generic Data Table](./exercise-1-data-table/README.md)
