# DataTable Component - Detailed Explanation

## Architecture Overview

The `DataTable` component is built with these core principles:

### 1. **Type Safety with Generics**

```typescript
function DataTable<T extends Record<string, any>>({...})
```

The generic `<T>` allows the component to work with ANY data type while maintaining full TypeScript type checking.

**Why `extends Record<string, any>`?**
- Ensures T is an object type (not primitive)
- Allows accessing properties with `row[column.key]`
- Provides IntelliSense for column keys

---

### 2. **State Management Strategy**

The component manages two pieces of state:

#### Sort State
```typescript
const [sortConfig, setSortConfig] = useState<SortConfig<T>>({
  key: null,        // Which column to sort by
  direction: 'asc', // Sort direction
});
```

#### Pagination State
```typescript
const [currentPage, setCurrentPage] = useState(1);
```

**Why separate states?**
- Sorting and pagination are independent concerns
- Makes it easier to reset one without affecting the other
- Better testability

---

### 3. **Performance Optimization**

#### useMemo for Sorting
```typescript
const sortedData = useMemo(() => {
  // Expensive sorting operation
}, [data, sortConfig]);
```

**Why useMemo?**
- Sorting is expensive O(n log n)
- Only re-sort when data or sortConfig changes
- Prevents unnecessary re-renders

#### useMemo for Pagination
```typescript
const paginatedData = useMemo(() => {
  // Slice operation
}, [sortedData, currentPage, pageSize]);
```

**Why separate memo?**
- Pagination depends on sorted data
- Creates a clear dependency chain
- Optimizes slice operation

---

## Key Implementation Details

### Sorting Algorithm

```typescript
return [...data].sort((a, b) => {
  const aValue = a[sortConfig.key!];
  const bValue = b[sortConfig.key!];

  // 1. Handle null/undefined
  if (aValue == null) return 1;
  if (bValue == null) return -1;

  // 2. String comparison (locale-aware)
  if (typeof aValue === 'string' && typeof bValue === 'string') {
    const comparison = aValue.localeCompare(bValue);
    return sortConfig.direction === 'asc' ? comparison : -comparison;
  }

  // 3. Numeric/Date comparison
  if (aValue < bValue) {
    return sortConfig.direction === 'asc' ? -1 : 1;
  }
  if (aValue > bValue) {
    return sortConfig.direction === 'asc' ? 1 : -1;
  }
  return 0;
});
```

**Important Details:**

1. **`[...data]` creates a copy** - Never mutate the original array!
2. **`localeCompare`** - Handles international characters correctly
3. **Null handling** - Pushes null values to the end
4. **Generic comparison** - Works with strings, numbers, dates

---

### Sort Toggle Logic

```typescript
const handleSort = (key: keyof T) => {
  setSortConfig((prevConfig) => {
    if (prevConfig.key === key) {
      // Same column clicked
      if (prevConfig.direction === 'asc') {
        return { key, direction: 'desc' }; // asc -> desc
      } else {
        return { key: null, direction: 'asc' }; // desc -> no sort
      }
    }
    // New column clicked
    return { key, direction: 'asc' };
  });
  
  setCurrentPage(1); // Reset to page 1 when sorting changes
};
```

**Behavior:**
- First click: Sort ascending
- Second click: Sort descending
- Third click: Remove sorting
- Click different column: Reset to ascending

---

### Pagination Calculations

```typescript
// Total pages
const totalPages = Math.ceil(sortedData.length / pageSize);

// Current page data
const startIndex = (currentPage - 1) * pageSize;
const endIndex = startIndex + pageSize;
const paginatedData = sortedData.slice(startIndex, endIndex);

// Display text
const showing = `${startIndex + 1} to ${Math.min(endIndex, sortedData.length)}`;
```

**Math breakdown:**
- Page 1: indices 0-9 (if pageSize=10)
- Page 2: indices 10-19
- Last page: might have fewer items

---

### Custom Render Functions

```typescript
const renderCell = (row: T, column: Column<T>) => {
  const value = row[column.key];
  
  if (column.render) {
    return column.render(value, row); // Custom renderer
  }
  
  // Default rendering
  if (value == null) return '-';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
};
```

**Why pass both `value` and `row`?**
- Some renders need access to other fields
- Example: `render: (_, row) => \`${row.firstName} ${row.lastName}\``

---

## TypeScript Deep Dive

### Column Interface

```typescript
interface Column<T> {
  key: keyof T;  // ← This is the magic!
  title: string;
  sortable?: boolean;
  render?: (value: any, row: T) => React.ReactNode;
}
```

**`keyof T` explained:**

For this type:
```typescript
interface User {
  id: number;
  name: string;
  email: string;
}
```

`keyof User` equals `"id" | "name" | "email"`

This means:
```typescript
// ✅ Valid - 'name' is a key of User
const col: Column<User> = { key: 'name', title: 'Name' };

// ❌ Error - 'invalid' is not a key of User
const col: Column<User> = { key: 'invalid', title: 'Invalid' };
```

**Result: Compile-time safety!**

---

### Generic Constraint

```typescript
function DataTable<T extends Record<string, any>>({...})
```

**Why the constraint?**

Without it:
```typescript
// ❌ Error: Can't index into primitive
function DataTable<T>({ data }: { data: T[] }) {
  data[0]['someKey']; // Error if T is number or string
}
```

With it:
```typescript
// ✅ Works: T must be an object
function DataTable<T extends Record<string, any>>({ data }: { data: T[] }) {
  data[0]['someKey']; // OK, T is guaranteed to be object-like
}
```

---

## Performance Characteristics

### Time Complexity

| Operation | Complexity | Notes |
|-----------|------------|-------|
| Sorting | O(n log n) | Standard JS sort |
| Pagination | O(1) | Memoized slice |
| Rendering | O(pageSize) | Only renders visible rows |
| Column click | O(1) | State update |

### Space Complexity

| Structure | Space | Notes |
|-----------|-------|-------|
| sortedData | O(n) | Copy of original data |
| paginatedData | O(pageSize) | Slice of sorted data |
| State | O(1) | Fixed size |

---

## Common Edge Cases Handled

### 1. Empty Data
```typescript
if (data.length === 0) {
  return <EmptyState />;
}
```

### 2. Loading State
```typescript
if (loading) {
  return <LoadingSpinner />;
}
```

### 3. Null Values in Sorting
```typescript
if (aValue == null) return 1; // Push nulls to end
if (bValue == null) return -1;
```

### 4. Last Page with Fewer Items
```typescript
Math.min(currentPage * pageSize, sortedData.length)
```

### 5. No Sortable Columns
```typescript
{column.sortable && renderSortIcon(column.key)}
```

---

## Potential Improvements

### For Production Use:

1. **Server-Side Pagination**
   ```typescript
   interface DataTableProps<T> {
     // ... existing props
     serverSide?: boolean;
     totalCount?: number;
     onPageChange?: (page: number) => void;
     onSort?: (key: keyof T, direction: 'asc' | 'desc') => void;
   }
   ```

2. **Column Filtering**
   ```typescript
   interface Column<T> {
     // ... existing props
     filterable?: boolean;
     filterFn?: (value: any, filterValue: string) => boolean;
   }
   ```

3. **Row Selection**
   ```typescript
   const [selectedRows, setSelectedRows] = useState<Set<T>>(new Set());
   ```

4. **Resizable Columns**
   ```typescript
   const [columnWidths, setColumnWidths] = useState<Record<keyof T, number>>({});
   ```

5. **Virtual Scrolling** (for 10,000+ rows)
   ```typescript
   import { FixedSizeList } from 'react-window';
   ```

---

## Testing Strategy

### Unit Tests
```typescript
describe('DataTable', () => {
  it('sorts ascending on first click', () => {});
  it('sorts descending on second click', () => {});
  it('removes sort on third click', () => {});
  it('paginates correctly', () => {});
  it('shows loading state', () => {});
  it('shows empty state', () => {});
});
```

### Integration Tests
```typescript
it('sorts and paginates together correctly', () => {});
it('custom render functions work', () => {});
it('row click handlers fire', () => {});
```

---

## Interview Discussion Points

When presenting this solution, mention:

1. **Type Safety** - "I used generics to ensure type-safe column keys"
2. **Performance** - "I memoized expensive operations"
3. **Immutability** - "I always create copies, never mutate"
4. **Edge Cases** - "I handled null values, empty data, and loading states"
5. **Extensibility** - "This can easily support filtering, row selection, etc."
6. **Accessibility** - "With more time, I'd add ARIA labels and keyboard navigation"

---

## Real Interview Example

**Interviewer:** "How would you optimize this for 100,000 rows?"

**Good Answer:**
> "For that scale, I'd implement virtual scrolling using react-window. Instead of rendering all rows, we'd only render visible ones plus a small buffer. I'd also move to server-side pagination and sorting, sending page/sort parameters to the API. The component would manage less state and handle more API interactions."

---

## Conclusion

This DataTable demonstrates:
- ✅ Production-ready code quality
- ✅ TypeScript expertise with generics
- ✅ React performance best practices
- ✅ Clean, maintainable architecture
- ✅ Handling of edge cases
- ✅ Extensible design

**Time to implement in interview:** 35-45 minutes for experienced developers.
