# Exercise 1: Generic Data Table Component

## Problem Statement

Build a **production-ready, fully generic data table component** using React and TypeScript.

This is one of the **most common senior React interview questions**. It tests:
- TypeScript generics
- Component design
- State management
- Performance optimization
- Edge case handling

---

## Requirements

### Must Have (MVP)
1. Display data in a table format
2. Generic TypeScript types (works with any data shape)
3. Sortable columns (ascending/descending)
4. Pagination
5. Loading state
6. Empty state

### Should Have
7. Column customization (custom render functions)
8. Filter functionality
9. Rows per page selector
10. Type-safe props

### Nice to Have
11. Row selection
12. Keyboard navigation
13. Responsive design

---

## Time Limit

**Interview Setting:** 45-60 minutes  
**Practice:** 2-3 hours for complete implementation

---

## Interface Design

```typescript
interface Column<T> {
  key: keyof T;
  title: string;
  sortable?: boolean;
  render?: (value: any, row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  pageSize?: number;
  onRowClick?: (row: T) => void;
}
```

---

## Example Usage

```typescript
interface User {
  id: number;
  name: string;
  email: string;
  age: number;
  status: 'active' | 'inactive';
}

function App() {
  const users: User[] = [
    { id: 1, name: 'John Doe', email: 'john@example.com', age: 30, status: 'active' },
    { id: 2, name: 'Jane Smith', email: 'jane@example.com', age: 25, status: 'active' },
    // ... more users
  ];

  const columns: Column<User>[] = [
    { key: 'id', title: 'ID', sortable: true },
    { key: 'name', title: 'Name', sortable: true },
    { key: 'email', title: 'Email', sortable: true },
    { key: 'age', title: 'Age', sortable: true },
    {
      key: 'status',
      title: 'Status',
      render: (value) => (
        <span className={value === 'active' ? 'badge-success' : 'badge-danger'}>
          {value}
        </span>
      ),
    },
  ];

  return <DataTable data={users} columns={columns} pageSize={10} />;
}
```

---

## What Interviewers Look For

### 1. TypeScript Generics (CRITICAL)
- Proper use of generic type parameter `<T>`
- Type-safe column keys using `keyof T`
- Correct inference of types

### 2. State Management
- Sorting state (column, direction)
- Pagination state (current page)
- Loading state handling

### 3. Sorting Logic
- Click column header to sort
- Toggle ascending/descending
- Handle different data types (string, number, date)

### 4. Edge Cases
- Empty data
- Loading state
- No sortable columns
- Custom render functions

### 5. Code Quality
- Clean, readable code
- Proper TypeScript types (no `any`)
- Reusable logic
- Performance considerations

---

## Implementation Approach

### Step 1: Component Structure (10 mins)
```typescript
function DataTable<T>({ data, columns, loading, pageSize = 10 }: DataTableProps<T>) {
  // State management
  // Sorting logic
  // Pagination logic
  // Render table
}
```

### Step 2: State Management (10 mins)
```typescript
const [sortConfig, setSortConfig] = useState<{
  key: keyof T | null;
  direction: 'asc' | 'desc';
}>({ key: null, direction: 'asc' });

const [currentPage, setCurrentPage] = useState(1);
```

### Step 3: Sorting Logic (15 mins)
```typescript
const sortedData = useMemo(() => {
  if (!sortConfig.key) return data;
  
  return [...data].sort((a, b) => {
    const aValue = a[sortConfig.key!];
    const bValue = b[sortConfig.key!];
    
    if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });
}, [data, sortConfig]);
```

### Step 4: Pagination Logic (10 mins)
```typescript
const paginatedData = useMemo(() => {
  const startIndex = (currentPage - 1) * pageSize;
  return sortedData.slice(startIndex, startIndex + pageSize);
}, [sortedData, currentPage, pageSize]);

const totalPages = Math.ceil(sortedData.length / pageSize);
```

### Step 5: Render (10 mins)
```typescript
return (
  <div>
    <table>
      <thead>{/* Column headers with sort */}</thead>
      <tbody>{/* Data rows */}</tbody>
    </table>
    <Pagination />
  </div>
);
```

---

## Common Mistakes

### ❌ Mistake 1: Using `any`
```typescript
// Bad
function DataTable({ data }: { data: any[] }) { }
```

### ✅ Correct
```typescript
// Good
function DataTable<T>({ data }: { data: T[] }) { }
```

---

### ❌ Mistake 2: Not memoizing sorted data
```typescript
// Bad - Sorts on every render
const sortedData = data.sort(...);
```

### ✅ Correct
```typescript
// Good - Memoized
const sortedData = useMemo(() => [...data].sort(...), [data, sortConfig]);
```

---

### ❌ Mistake 3: Mutating original array
```typescript
// Bad - Mutates original
data.sort(...);
```

### ✅ Correct
```typescript
// Good - Creates copy
[...data].sort(...);
```

---

### ❌ Mistake 4: Not handling edge cases
```typescript
// Bad - Doesn't handle empty state
return <table>{/* ... */}</table>;
```

### ✅ Correct
```typescript
// Good
if (loading) return <LoadingSpinner />;
if (data.length === 0) return <EmptyState />;
return <table>{/* ... */}</table>;
```

---

## Testing Checklist

Before submitting, verify:

- ✅ Sorts ascending when clicking column header
- ✅ Sorts descending when clicking again
- ✅ Pagination works correctly
- ✅ Shows loading state
- ✅ Shows empty state when no data
- ✅ Custom render functions work
- ✅ TypeScript has no errors
- ✅ Works with different data types

---

## Interview Tips

### Time Management (45 mins)
- **0-5 mins:** Clarify requirements, discuss approach
- **5-10 mins:** Setup types and interfaces
- **10-25 mins:** Core implementation (sorting, pagination)
- **25-35 mins:** Edge cases and polish
- **35-45 mins:** Testing and discussion

### Communication
- Explain your thought process
- Mention tradeoffs (e.g., "I'm using useMemo here for performance")
- Ask clarifying questions
- Discuss what you'd add with more time

### If Running Out of Time
Focus on:
1. Working TypeScript generics
2. Basic sorting
3. Displaying data
Skip:
1. Styling
2. Advanced features
3. Edge cases

---

## Complete Solution

See [solution/DataTable.tsx](./solution/DataTable.tsx) for the complete, production-ready implementation.

See [solution/DataTable.test.tsx](./solution/DataTable.test.tsx) for comprehensive tests.

See [explanation.md](./explanation.md) for detailed walkthrough of the solution.

---

## Variations Asked in Real Interviews

### Variation 1: Add Column Filtering
Add a filter input above each column.

### Variation 2: Add Row Selection
Add checkboxes to select rows, with "select all" functionality.

### Variation 3: Server-Side Pagination
Modify to fetch data from API instead of client-side pagination.

### Variation 4: Virtual Scrolling
Handle 10,000+ rows with virtualization.

---

## Follow-Up Questions

Interviewers often ask:

**Q: How would you optimize this for large datasets?**  
A: Virtual scrolling, server-side pagination, debounced filtering, memoization.

**Q: How would you test this component?**  
A: Test sorting, pagination, edge cases, custom renders. Use React Testing Library.

**Q: How would you make this accessible?**  
A: ARIA labels, keyboard navigation, screen reader support, focus management.

**Q: What if columns need to be resizable?**  
A: Track column widths in state, add drag handlers, use CSS flexbox or grid.

---

## Next Steps

1. Implement the solution yourself (don't peek!)
2. Time yourself
3. Compare with provided solution
4. Practice again until you can complete in 45 mins
5. Try the variations

---

**Ready to code?** Open [solution/DataTable.tsx](./solution/DataTable.tsx) after you've attempted it yourself.
