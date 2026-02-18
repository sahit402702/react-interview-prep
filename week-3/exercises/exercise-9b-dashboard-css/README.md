# Exercise: Responsive Banking Dashboard UI

## Problem Statement

Build a **responsive banking dashboard layout** using CSS Grid, Flexbox, and modern CSS.
This exercise tests the CSS skills most commonly asked about in senior frontend interviews
at finance companies.

**Time:** 45–60 minutes  
**Difficulty:** Medium-Hard  
**Importance:** ⭐⭐⭐ Asked in 60%+ of onsite interviews (whiteboard or take-home)

---

## Requirements

### Layout Structure

```
┌──────────────────────────────────────────┐
│  Header (sticky, 64px)                   │
├──────────┬───────────────────────────────┤
│          │  Welcome, John        [Dark]  │
│  Sidebar │                               │
│  (280px) │  ┌─────┐ ┌─────┐ ┌─────┐    │
│          │  │Card │ │Card │ │Card │    │
│  • Home  │  │£12K │ │£8.5K│ │£3.2K│    │
│  • Txns  │  └─────┘ └─────┘ └─────┘    │
│  • Cards │                               │
│  • Accts │  ┌───────────────────────────┐│
│          │  │  Transaction Table        ││
│          │  │  Date | Desc | Amount     ││
│          │  │  ...                      ││
│          │  └───────────────────────────┘│
│          │                               │
│          │  ┌────────────┐ ┌────────────┐│
│          │  │ Chart      │ │ Activity   ││
│          │  │            │ │            ││
│          │  └────────────┘ └────────────┘│
├──────────┴───────────────────────────────┤
│  Footer                                  │
└──────────────────────────────────────────┘
```

### Specific Requirements

1. **Header**: Sticky, stays on top during scroll, contains logo + navigation + user avatar
2. **Sidebar**: Fixed 280px on desktop, collapsible drawer on mobile (< 768px)
3. **Summary Cards**: 3 cards in a row on desktop, stack on mobile, equal height
4. **Transaction Table**: Horizontal scroll on small screens, `tabular-nums` for amounts, sticky first column
5. **Bottom Widgets**: 2-column grid on desktop, stack on mobile
6. **Dark Mode**: Toggle via CSS custom properties (no page reload)
7. **Skeleton Loading**: Shimmer animation placeholders while data loads
8. **Focus Styles**: Visible keyboard focus using `:focus-visible`
9. **Reduced Motion**: Respect `prefers-reduced-motion`

---

## Evaluation Criteria

| Criteria | Weight | What We Look For |
|----------|--------|-----------------|
| Layout correctness | 25% | Grid/Flexbox usage, responsive breakpoints |
| CSS architecture | 20% | Variables, naming, file organisation |
| Responsiveness | 20% | Mobile-first, breakpoints, table handling |
| Accessibility | 15% | Focus styles, reduced motion, contrast |
| Theming | 10% | CSS custom properties, dark mode |
| Polish | 10% | Animations, skeleton loading, typography |

---

## Starter HTML Structure

```html
<div class="dashboard" data-theme="light">
  <header class="header">
    <div class="header__logo">BankDash</div>
    <nav class="header__nav">
      <button class="nav-toggle" aria-label="Toggle navigation">☰</button>
    </nav>
    <div class="header__actions">
      <button class="theme-toggle" aria-label="Toggle dark mode">🌙</button>
      <div class="avatar">JD</div>
    </div>
  </header>

  <aside class="sidebar" aria-label="Main navigation">
    <nav>
      <a href="#" class="sidebar__link sidebar__link--active">🏠 Home</a>
      <a href="#" class="sidebar__link">💳 Transactions</a>
      <a href="#" class="sidebar__link">💰 Accounts</a>
      <a href="#" class="sidebar__link">📊 Analytics</a>
      <a href="#" class="sidebar__link">⚙️ Settings</a>
    </nav>
  </aside>

  <main class="main">
    <h1 class="greeting">Welcome back, John</h1>

    <section class="cards" aria-label="Account summary">
      <div class="card">
        <span class="card__label">Current Account</span>
        <span class="card__amount card__amount--positive">£12,450.00</span>
      </div>
      <div class="card">
        <span class="card__label">Savings</span>
        <span class="card__amount card__amount--positive">£8,500.00</span>
      </div>
      <div class="card">
        <span class="card__label">Credit Card</span>
        <span class="card__amount card__amount--negative">-£3,200.00</span>
      </div>
    </section>

    <section class="transactions" aria-label="Recent transactions">
      <h2>Recent Transactions</h2>
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th class="col-sticky">Date</th>
              <th>Description</th>
              <th>Category</th>
              <th class="col-amount">Amount</th>
              <th class="col-secondary">Balance</th>
            </tr>
          </thead>
          <tbody>
            <!-- rows -->
          </tbody>
        </table>
      </div>
    </section>

    <section class="widgets">
      <div class="widget">
        <h2>Spending by Category</h2>
        <div class="chart-placeholder"></div>
      </div>
      <div class="widget">
        <h2>Recent Activity</h2>
        <ul class="activity-list">
          <li class="activity-item">
            <span class="activity-item__icon">💸</span>
            <div>
              <p class="activity-item__title">Transfer to Savings</p>
              <p class="activity-item__time">2 hours ago</p>
            </div>
          </li>
        </ul>
      </div>
    </section>
  </main>

  <footer class="footer">
    <p>© 2026 BankDash · Authorised by the FCA</p>
  </footer>
</div>
```

---

## Hints

1. Use `grid-template-areas` for the overall page layout
2. Use `auto-fit` with `minmax` for the summary cards
3. Use `position: sticky` with `left: 0` for the table's first column
4. Use `@media (prefers-reduced-motion: reduce)` to disable animations
5. Store all colours in CSS custom properties on `:root` and override in `[data-theme="dark"]`
6. Use the `font-variant-numeric: tabular-nums` property on monetary amounts

---

## What Interviewers Look For

- **"Do they reach for Grid or Flexbox appropriately?"** — Grid for 2D layout, Flexbox for 1D
- **"Do they use CSS custom properties?"** — Shows modern CSS knowledge
- **"Do they handle the table responsively?"** — Tables are the hardest responsive element
- **"Do they add focus styles?"** — Accessibility awareness = senior signal
- **"Can they explain the stacking context for the sticky header?"** — Deep CSS understanding
