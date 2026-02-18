# Interview Tips & Strategies

A tactical guide for every stage of the React/frontend interview process.

---

## The Interview Pipeline

```
Application → Recruiter Screen → Technical Screen → Onsite → Offer
                 (30 min)          (60 min)        (4-5 hours)
```

---

## Stage 1: Recruiter Screen (30 min)

### What They Assess
- Communication skills
- Career motivation
- Salary expectations alignment
- Basic technical background

### Preparation
- **30-second pitch:** "I'm a frontend engineer with X years of experience,
  most recently at [Company] where I [key achievement]. I'm interested in
  [Target Company] because [specific reason]."
- Research the company's tech stack, recent blog posts, open source
- Know your salary range (use levels.fyi for data)
- Prepare 2-3 questions about the team and role

### Questions You'll Get
1. "Tell me about yourself"
2. "Why are you interested in this role?"
3. "What are you looking for in your next role?"
4. "What's your timeline?"

---

## Stage 2: Technical Screen (60 min)

### Format
Usually one of:
- **Live coding** — Build a component in CodeSandbox/CoderPad
- **Karat interview** — Standardized coding problems
- **Take-home** — Build something in 2-4 hours

### Live Coding Strategy

#### First 5 Minutes: Understand
```
✅ Read the entire prompt
✅ Ask clarifying questions
✅ Restate the problem
✅ Identify edge cases
✅ Outline your approach
```

#### Next 30 Minutes: Build
```
✅ Start with the component skeleton
✅ Add types/interfaces first
✅ Build the happy path
✅ Talk while you code
✅ Test as you go (render, check output)
```

#### Last 10 Minutes: Polish
```
✅ Handle edge cases
✅ Add error handling
✅ Check accessibility (aria attributes)
✅ Discuss what you'd do with more time
```

### Common Live Coding Tasks
1. Data table with sorting and filtering
2. Autocomplete/typeahead search
3. Modal/dialog component
4. Todo list with CRUD operations
5. Form with validation
6. Timer/countdown component
7. Tabs component
8. Infinite scroll list

### What They're Looking For

| Criteria | Weight | How to Show It |
|----------|--------|----------------|
| Working solution | 30% | Get something rendered quickly |
| Code quality | 20% | Clean naming, small functions |
| React knowledge | 20% | Hooks, lifecycle, patterns |
| TypeScript | 15% | Proper types, no `any` |
| Communication | 15% | Narrate decisions, ask questions |

---

## Stage 3: Onsite (4-5 hours)

### Typical Schedule
1. **Coding Round 1** (60 min) — Component building
2. **Coding Round 2** (60 min) — Algorithms or system design
3. **System Design** (60 min) — Architecture discussion
4. **Behavioral** (60 min) — Past experience, leadership
5. **Hiring Manager** (30-45 min) — Culture fit, growth

### System Design Interview

#### Framework: RADIO
1. **R**equirements — Functional and non-functional
2. **A**rchitecture — Component tree, data flow
3. **D**ata Model — State shape, API contracts
4. **I**nterface — Component props, hook APIs
5. **O**ptimizations — Performance, accessibility, error handling

#### Example: "Design a Real-Time Dashboard"

**Requirements (3 min):**
- Display 100+ metrics with real-time updates
- Configurable layout (drag-and-drop widgets)
- Support different chart types
- Historical data with time range selector
- Mobile responsive

**Architecture (10 min):**
```
App
├── DashboardProvider (context)
├── Header
│   ├── TimeRangeSelector
│   └── LayoutSelector
├── WidgetGrid (drag-and-drop)
│   ├── Widget (wrapper)
│   │   ├── WidgetHeader
│   │   ├── ChartWidget | TableWidget | KPIWidget
│   │   └── WidgetFooter
│   └── AddWidgetButton
└── ConnectionStatus (WebSocket indicator)
```

**Data Model (5 min):**
```typescript
interface DashboardState {
  layout: WidgetLayout[];
  timeRange: TimeRange;
  widgets: Record<string, WidgetConfig>;
  data: Record<string, MetricData[]>;
  connectionStatus: 'connected' | 'reconnecting' | 'disconnected';
}
```

**Interface (5 min):**
```typescript
// Custom hook for real-time data
function useMetricStream(metricId: string): {
  data: MetricData[];
  status: 'live' | 'stale' | 'error';
}

// Widget component API
interface WidgetProps {
  config: WidgetConfig;
  data: MetricData[];
  onConfigChange: (config: WidgetConfig) => void;
  onRemove: () => void;
}
```

**Optimizations (5 min):**
- Virtual scrolling for large data sets
- Throttle WebSocket updates (16ms = 60fps)
- Web Workers for data transformation
- Code-split chart library (Recharts/D3)
- Service Worker for offline mode

### Behavioral Interview

#### The STAR Method
- **S**ituation — Set the scene (1-2 sentences)
- **T**ask — What was your responsibility
- **A**ction — What you specifically did (most detail here)
- **R**esult — Quantified outcome

#### Must-Have Stories (Prepare 5-6)

1. **Technical Challenge**
   "Tell me about a hard technical problem you solved."

2. **Leadership**
   "Tell me about a time you led a technical initiative."

3. **Conflict**
   "Tell me about a disagreement with a colleague."

4. **Failure**
   "Tell me about a time something went wrong."

5. **Impact**
   "What's the most impactful project you've worked on?"

6. **Learning**
   "Tell me about a time you had to learn something quickly."

#### Sample Answer

**Q: "Tell me about a time you improved performance."**

**S:** "At FinCorp, our trading dashboard showed real-time prices for 5,000
instruments. During market hours, the page became unresponsive — users
reported 3-5 second delays in seeing price updates."

**T:** "As the senior frontend engineer, I was tasked with getting the
dashboard to handle updates in real-time with no perceivable lag."

**A:** "I took a three-pronged approach:

First, I profiled with React DevTools and found that every price update
was causing all 5,000 rows to re-render. I implemented virtualization
using react-window, so only ~50 visible rows render at any time.

Second, I added React.memo with a custom comparator to the row component,
so each row only re-renders when its specific instrument's price changes.

Third, I moved the WebSocket data processing to a Web Worker. The worker
batches incoming updates and sends them to the main thread every 100ms
using requestAnimationFrame, preventing the main thread from being
overwhelmed."

**R:** "Render time dropped from 800ms to 12ms per update cycle. User-
reported lag complaints went to zero. The patterns I established became
our team's standard for building data-heavy UIs, and we documented them
in our engineering playbook."

---

## General Tips

### Communication
- **Think out loud** — Silence is your enemy in interviews
- **Ask questions** — Shows you think before coding
- **Admit gaps** — "I haven't used X, but my approach would be..."
- **Be concise** — 2-3 minute answers for behavioral questions

### Technical
- **Start simple** — Get something working, then iterate
- **Types first** — Define interfaces before writing logic
- **Test mentally** — Walk through your code with an example
- **Know trade-offs** — Every decision has pros and cons

### Mindset
- **It's a conversation** — Not an exam
- **You're interviewing them too** — Ask thoughtful questions
- **One bad round ≠ rejection** — They look at the whole picture
- **Practice makes comfortable** — Mock interview with friends

---

## Questions to Ask the Interviewer

### About the Team
- "What does a typical sprint look like?"
- "How do you handle technical debt?"
- "What's the ratio of new features vs. maintenance?"

### About the Tech
- "What's your testing strategy?"
- "How do you handle state management at scale?"
- "What monitoring/observability do you use for frontend?"

### About Growth
- "What does the career ladder look like for this role?"
- "How does the team share knowledge?"
- "What's an example of a recent technical decision the team made?"

### Red Flag Questions (Ask Diplomatically)
- "What's the on-call rotation like?"
- "How often do deployments happen?"
- "What's the team's turnover been like?"

---

## 1-Week Interview Prep Plan

| Day | Focus | Hours |
|-----|-------|-------|
| Mon | Review React fundamentals, TypeScript | 2-3h |
| Tue | Practice: Build DataTable from scratch | 2-3h |
| Wed | Practice: Build Autocomplete from scratch | 2-3h |
| Thu | System design: Practice with RADIO framework | 2h |
| Fri | Behavioral: Write and rehearse STAR stories | 1-2h |
| Sat | Mock interview with a friend | 2h |
| Sun | Review weak areas, rest | 1-2h |

---

## Day-Of Checklist

- [ ] Test your camera, mic, and internet
- [ ] Have water and snacks nearby
- [ ] Close unnecessary tabs and notifications
- [ ] Open a blank editor/IDE ready to go
- [ ] Have the company's career page open (in case you need to reference the role)
- [ ] Deep breaths — you've prepared, you're ready
