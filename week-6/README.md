# Week 6 — Interview Simulations

## Goal
Practice under **timed, interview-like conditions**. This week turns everything
from Weeks 1-5 into muscle memory.

---

## How to Use This Week

1. **Set a timer** before starting each simulation
2. **No reference material** — rely on what you've learned
3. **Talk out loud** — practice explaining your decisions
4. **Record yourself** if possible — review for filler words and clarity
5. **Grade yourself** using the rubrics provided

---

## Simulations

### Simulation 1: Sortable Data Table ⏱ 45 minutes
**Type:** Live Coding
**Difficulty:** ⭐⭐⭐

Build a sortable, paginated data table from scratch.

**Requirements:**
1. Display a table of employee data (name, department, salary, start date)
2. Click column headers to sort (ascending/descending)
3. Show 10 rows per page with pagination controls
4. Highlight the sorted column
5. Show a loading skeleton while data loads

**Starter code:**
```typescript
interface Employee {
  id: number;
  name: string;
  department: string;
  salary: number;
  startDate: string;
}

// You receive this data from an API
const employees: Employee[] = [
  { id: 1, name: "Alice Chen", department: "Engineering", salary: 145000, startDate: "2021-03-15" },
  { id: 2, name: "Bob Martinez", department: "Design", salary: 125000, startDate: "2020-07-22" },
  // ... 50 more entries
];
```

**Grading Rubric:**

| Criteria | Points | Description |
|----------|--------|-------------|
| Working table | 20 | Data renders correctly |
| Sorting | 25 | Asc/desc toggle works |
| Pagination | 20 | Navigation works correctly |
| TypeScript | 15 | Proper generics, no `any` |
| Code quality | 10 | Clean, readable code |
| Bonus: a11y | 10 | ARIA attributes, keyboard nav |

**Target:** 70+ points in 45 minutes = interview pass

---

### Simulation 2: Autocomplete Search ⏱ 45 minutes
**Type:** Live Coding
**Difficulty:** ⭐⭐⭐⭐

Build a search autocomplete component.

**Requirements:**
1. Text input that fetches suggestions as user types
2. Debounce API calls (300ms)
3. Display results in a dropdown below input
4. Keyboard navigation (arrow keys + Enter)
5. Click to select a result
6. Show loading indicator
7. Handle no-results state

**API to use:**
```typescript
async function searchCities(query: string): Promise<City[]> {
  const response = await fetch(`/api/cities?q=${query}`);
  return response.json();
}
```

**Grading Rubric:**

| Criteria | Points | Description |
|----------|--------|-------------|
| Working search | 20 | Input triggers API call |
| Debounce | 15 | Properly debounced |
| Results display | 15 | Dropdown shows results |
| Keyboard nav | 20 | Arrow keys + Enter |
| Edge cases | 15 | Loading, empty, error |
| TypeScript | 10 | Generic, well-typed |
| Bonus: highlight | 5 | Highlight matching text |

**Target:** 70+ points in 45 minutes = interview pass

---

### Simulation 3: Performance Debugging ⏱ 30 minutes
**Type:** Code Review / Debug
**Difficulty:** ⭐⭐⭐

You're given a slow React component. Identify and fix performance issues.

**The buggy code:**

```typescript
function StockDashboard({ stocks }: { stocks: Stock[] }) {
  const [filter, setFilter] = useState('');
  const [selectedStock, setSelectedStock] = useState<Stock | null>(null);

  // 🐛 Bug 1: Filtering on every render
  const filteredStocks = stocks.filter(s =>
    s.name.toLowerCase().includes(filter.toLowerCase())
  );

  // 🐛 Bug 2: New function reference every render
  const handleSelectStock = (stock: Stock) => {
    setSelectedStock(stock);
  };

  // 🐛 Bug 3: Formatting on every render
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  return (
    <div>
      <input value={filter} onChange={e => setFilter(e.target.value)} />
      <div>
        {filteredStocks.map(stock => (
          // 🐛 Bug 4: No memo on list items
          <StockCard
            key={stock.id}
            stock={stock}
            onSelect={handleSelectStock}
            formatPrice={formatPrice}
          />
        ))}
      </div>
      {/* 🐛 Bug 5: Re-renders when unrelated state changes */}
      <StockDetail stock={selectedStock} />
    </div>
  );
}

function StockCard({ stock, onSelect, formatPrice }: StockCardProps) {
  console.log(`Rendering StockCard: ${stock.name}`); // Shows on every keystroke!
  return (
    <div onClick={() => onSelect(stock)}>
      <h3>{stock.name}</h3>
      <p>{formatPrice(stock.price)}</p>
    </div>
  );
}
```

**Your task:**
1. List ALL performance bugs (5 minutes)
2. Fix each bug with the correct optimization (15 minutes)
3. Explain WHY each fix works (10 minutes)

**Expected fixes:**
1. Wrap `filteredStocks` in `useMemo`
2. Wrap `handleSelectStock` in `useCallback`
3. Memoize the `Intl.NumberFormat` instance
4. Wrap `StockCard` in `React.memo`
5. Split `StockDetail` into its own context or memoize

**Grading Rubric:**

| Criteria | Points | Description |
|----------|--------|-------------|
| Identify all bugs | 30 | Found all 5 issues |
| Correct fixes | 40 | Applied right optimization |
| Explanation | 20 | Clear "why" for each |
| No over-optimization | 10 | Didn't add unnecessary memos |

---

### Simulation 4: System Design — Chat Application ⏱ 45 minutes
**Type:** Whiteboard / System Design
**Difficulty:** ⭐⭐⭐⭐

Design the frontend architecture for a real-time chat application.

**Requirements:**
- Multiple chat rooms
- Real-time message delivery (WebSocket)
- Message history with infinite scroll
- Typing indicators
- Online/offline status
- File/image uploads
- Message search

**What interviewers expect you to cover:**

#### 1. Component Architecture (10 min)
```
App
├── Sidebar
│   ├── UserProfile
│   ├── RoomList
│   │   └── RoomItem (active indicator, unread count)
│   └── SearchBar
├── ChatArea
│   ├── ChatHeader (room name, participants)
│   ├── MessageList (virtualized, infinite scroll)
│   │   ├── Message (text, image, file)
│   │   └── DateSeparator
│   ├── TypingIndicator
│   └── MessageInput
│       ├── TextArea (auto-resize)
│       ├── EmojiPicker
│       └── FileUpload
└── UserPresence (online/offline overlay)
```

#### 2. State Management (10 min)
- **Server State:** Messages, rooms, users → React Query / SWR
- **Real-time State:** WebSocket events → Custom hook + Context
- **UI State:** Selected room, draft messages → useState / useReducer
- **Optimistic Updates:** Show sent message before server confirms

#### 3. Real-Time Architecture (10 min)
```
useWebSocket hook:
  - Connect on mount, reconnect on disconnect
  - Message queue for offline messages
  - Heartbeat to detect dropped connections
  - Event-based API: onMessage, onTyping, onPresence
```

#### 4. Performance Considerations (5 min)
- Virtualized message list (only render visible messages)
- Lazy load images and files
- Debounce typing indicators
- Batch DOM updates for rapid messages
- Code-split emoji picker (large dependency)

#### 5. Data Flow (5 min)
```
Sending:
  User types → Input state → Send button → WebSocket.send()
  → Optimistic update → Server confirms → Update message status

Receiving:
  WebSocket.onmessage → Parse → Update message store
  → React re-renders → Scroll to bottom (if at bottom)
```

#### 6. Error Handling (5 min)
- Network disconnect → Queue messages, show banner
- Send failure → Retry with exponential backoff
- WebSocket reconnect → Fetch missed messages via REST

**Grading Rubric:**

| Criteria | Points | Description |
|----------|--------|-------------|
| Component tree | 20 | Logical, well-organized |
| State management | 20 | Right tool for each state type |
| Real-time design | 25 | WebSocket handling, reconnect |
| Performance | 15 | Virtualization, lazy loading |
| Error handling | 10 | Offline, retry, reconnect |
| Communication | 10 | Clear, structured explanation |

---

## Simulation 5: Behavioral Questions

Practice answering these common questions with the **STAR method**
(Situation, Task, Action, Result):

### Technical Leadership
1. "Tell me about a time you improved the performance of a React application."
2. "Describe a technical decision you made that was controversial."
3. "How do you approach code reviews?"

### Problem Solving
4. "Tell me about the hardest bug you've debugged."
5. "Describe a time you had to learn a new technology quickly."
6. "How do you handle technical debt?"

### Collaboration
7. "Tell me about a time you disagreed with a team decision."
8. "How do you mentor junior developers?"
9. "Describe a project where requirements changed significantly."

### Template Answer (STAR)

**Q: "Tell me about a time you improved performance."**

**Situation:** "At [Company], our dashboard loaded stock data for 10,000+
instruments. Page load was 8 seconds, and scrolling was janky."

**Task:** "I was responsible for reducing load time to under 2 seconds and
achieving 60fps scrolling."

**Action:** "I profiled with React DevTools and Chrome Performance tab.
I found three issues:
1. All 10K rows rendered at once → I implemented virtual scrolling
2. Each row re-rendered on any state change → I added React.memo with custom comparator
3. Price formatting ran on every render → I memoized the formatter
I also added lazy loading for the chart components using React.lazy."

**Result:** "Page load dropped from 8s to 1.2s. Scroll FPS went from 15 to 60.
The team adopted these patterns as standard practices, and we included
performance budgets in our CI pipeline."

---

## Weekly Schedule

| Day | Simulation | Time |
|-----|-----------|------|
| Mon | Simulation 1: Data Table | 45 min + 30 min review |
| Tue | Simulation 2: Autocomplete | 45 min + 30 min review |
| Wed | Simulation 3: Performance Debug | 30 min + 20 min review |
| Thu | Simulation 4: System Design | 45 min + 30 min review |
| Fri | Simulation 5: Behavioral | 60 min practice |
| Sat | Redo weakest simulation | 45 min |
| Sun | Full mock interview (all types) | 2-3 hours |

---

## Final Checklist

Before your interview, you should be able to:

### Live Coding (< 45 min each)
- [ ] Build a sortable data table from scratch
- [ ] Build an autocomplete with debounce + keyboard nav
- [ ] Build a modal with focus trap and portal
- [ ] Build an infinite scroll list
- [ ] Write tests for any of the above

### System Design (whiteboard)
- [ ] Design a chat app frontend
- [ ] Design a dashboard with real-time data
- [ ] Design a form builder
- [ ] Explain state management tradeoffs

### Performance
- [ ] Identify and fix common React performance issues
- [ ] Explain virtual DOM reconciliation
- [ ] Know when to use memo/useMemo/useCallback
- [ ] Understand code splitting and lazy loading

### Behavioral
- [ ] 3 prepared STAR stories about technical leadership
- [ ] 3 prepared STAR stories about problem solving
- [ ] 3 prepared STAR stories about collaboration
- [ ] Practice speaking for 2-3 minutes per answer (not too long)
