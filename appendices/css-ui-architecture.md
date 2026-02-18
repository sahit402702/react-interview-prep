# CSS / SCSS / UI Architecture for Senior Frontend Interviews

Senior React roles at finance companies test CSS knowledge more than you'd expect. You'll be asked to build pixel-perfect UIs under time pressure, debug layout issues, and discuss styling architecture decisions.

---

## Table of Contents

1. [CSS Layout Mastery](#1-css-layout-mastery)
2. [Responsive Design Patterns](#2-responsive-design-patterns)
3. [CSS Specificity & Cascade](#3-css-specificity--cascade)
4. [BEM, CSS Modules, CSS-in-JS — When to Use What](#4-styling-approaches-comparison)
5. [SCSS Patterns for Large Codebases](#5-scss-patterns-for-large-codebases)
6. [Animation & Transitions](#6-animation--transitions)
7. [z-index & Stacking Contexts](#7-z-index--stacking-contexts)
8. [Design Tokens & Theming](#8-design-tokens--theming)
9. [Common Interview CSS Challenges](#9-common-interview-css-challenges)
10. [Performance & Critical CSS](#10-performance--critical-css)

---

## 1. CSS Layout Mastery

### Flexbox — The 80% Solution

Most interview layouts can be solved with Flexbox. Know these cold:

```css
/* Centering (both axes) */
.center {
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Sidebar layout */
.layout {
  display: flex;
  min-height: 100vh;
}
.sidebar {
  width: 280px;
  flex-shrink: 0;      /* Don't collapse on small screens */
}
.main {
  flex: 1;             /* Take remaining space */
  min-width: 0;        /* Allow text truncation to work */
}

/* Space between items */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;           /* Modern gap — no margin hacks */
}

/* Wrapping tags / chips */
.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
```

**Interview gotcha:** `min-width: 0` on flex children. Without it, long text won't truncate because flex items default to `min-width: auto`.

### CSS Grid — For 2D Layouts

```css
/* Dashboard grid */
.dashboard {
  display: grid;
  grid-template-columns: 280px 1fr;
  grid-template-rows: 64px 1fr;
  grid-template-areas:
    "sidebar header"
    "sidebar main";
  min-height: 100vh;
}
.header  { grid-area: header; }
.sidebar { grid-area: sidebar; }
.main    { grid-area: main; }

/* Auto-fit card grid */
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 24px;
}

/* Holy grail — header, sidebar, main, aside, footer */
.holy-grail {
  display: grid;
  grid-template:
    "header  header  header" 64px
    "sidebar main   aside"  1fr
    "footer  footer  footer" 48px
    / 200px  1fr     200px;
}
```

### When to Use Which

| Scenario | Use |
|----------|-----|
| Single row/column of items | Flexbox |
| Navigation bar | Flexbox |
| Card grid with auto-wrapping | Grid (`auto-fit`) |
| Full page layout with named areas | Grid (`grid-template-areas`) |
| Centering one item | Either (Flexbox is simpler) |
| Complex 2D alignment | Grid |

---

## 2. Responsive Design Patterns

### Mobile-First Media Queries

```css
/* Base styles = mobile */
.container {
  padding: 16px;
}

/* Tablet */
@media (min-width: 768px) {
  .container {
    padding: 24px;
    max-width: 720px;
    margin: 0 auto;
  }
}

/* Desktop */
@media (min-width: 1024px) {
  .container {
    max-width: 1200px;
    padding: 32px;
  }
}
```

### Container Queries (Modern — Know This Exists)

```css
.card-container {
  container-type: inline-size;
  container-name: card;
}

@container card (min-width: 400px) {
  .card {
    flex-direction: row;  /* Horizontal layout when card is wide enough */
  }
}
```

### Fluid Typography with `clamp()`

```css
/* Font scales from 16px (mobile) to 24px (desktop) */
h1 {
  font-size: clamp(1rem, 2.5vw + 0.5rem, 1.5rem);
}

/* Fluid spacing */
.section {
  padding: clamp(16px, 4vw, 48px);
}
```

### Responsive Table Pattern (Finance-Critical!)

Tables are everywhere in banking UIs. Three common approaches:

```css
/* 1. Horizontal scroll (most common in finance) */
.table-wrapper {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

/* 2. Stack on mobile */
@media (max-width: 768px) {
  table, thead, tbody, tr, th, td {
    display: block;
  }
  thead { display: none; }
  td::before {
    content: attr(data-label);
    font-weight: 700;
    display: inline-block;
    width: 120px;
  }
}

/* 3. Priority columns — hide less important cols on small screens */
.col-secondary { display: table-cell; }
@media (max-width: 768px) {
  .col-secondary { display: none; }
}
```

---

## 3. CSS Specificity & Cascade

### Specificity Scoring

| Selector | Score | Example |
|----------|-------|---------|
| Inline style | 1-0-0-0 | `style="color: red"` |
| ID | 0-1-0-0 | `#header` |
| Class / attribute / pseudo-class | 0-0-1-0 | `.btn`, `[type="text"]`, `:hover` |
| Element / pseudo-element | 0-0-0-1 | `div`, `::before` |

**Interview question:** "Which style wins?"

```css
#sidebar .nav-item a { color: blue; }  /* 0-1-2-1 */
.sidebar .nav .active { color: red; }  /* 0-0-3-0 */
```

**Answer:** Blue wins. `0-1-2-1 > 0-0-3-0` because IDs outweigh any number of classes.

### The Cascade Order (Low → High Priority)

1. User agent styles (browser defaults)
2. Normal styles (your CSS)
3. `!important` styles
4. `!important` user agent styles
5. CSS layers (`@layer`) — new
6. Inline styles
7. `!important` inline styles (rare, avoid)

### `@layer` — Modern Cascade Control

```css
@layer reset, base, components, utilities;

@layer reset {
  * { margin: 0; box-sizing: border-box; }
}

@layer base {
  body { font-family: system-ui; }
}

@layer components {
  .btn { padding: 8px 16px; }
}

@layer utilities {
  .mt-4 { margin-top: 16px; }  /* Always wins over components */
}
```

---

## 4. Styling Approaches Comparison

### The Decision Matrix

| Approach | Scoping | Runtime Cost | TypeScript | Bundle Size | Best For |
|----------|---------|-------------|------------|-------------|----------|
| **CSS Modules** | ✅ Auto-scoped | None | ⚠️ Needs `.d.ts` | Small | Most React projects |
| **SCSS + BEM** | ⚠️ Manual | None | ❌ | Small | Large teams, design systems |
| **Tailwind CSS** | ✅ Utility | None | N/A | Tiny (purged) | Rapid prototyping |
| **styled-components** | ✅ Auto-scoped | ⚠️ Runtime | ✅ | Medium | Dynamic styles |
| **CSS-in-JS (Vanilla Extract)** | ✅ Auto-scoped | None | ✅ Native | Small | Type-safe styling |

### CSS Modules (Recommended for Interviews)

```tsx
// Button.module.css
.button { padding: 8px 16px; border-radius: 6px; }
.primary { background: #2563eb; color: white; }
.disabled { opacity: 0.5; cursor: not-allowed; }

// Button.tsx
import styles from './Button.module.css';

function Button({ variant, disabled, children }: ButtonProps) {
  const className = [
    styles.button,
    variant === 'primary' && styles.primary,
    disabled && styles.disabled,
  ].filter(Boolean).join(' ');

  return <button className={className} disabled={disabled}>{children}</button>;
}
```

**Why finance companies like CSS Modules:**
- Zero runtime overhead (compile-time scoping)
- No new syntax to learn
- Works with existing SCSS tooling
- Clear separation of concerns

### BEM Naming Convention

```css
/* Block */
.card { }

/* Element (part of block) */
.card__header { }
.card__body { }
.card__footer { }

/* Modifier (variation) */
.card--featured { }
.card--compact { }
.card__header--sticky { }
```

```html
<div class="card card--featured">
  <div class="card__header card__header--sticky">...</div>
  <div class="card__body">...</div>
</div>
```

**Interview tip:** Even if the codebase uses CSS Modules, knowing BEM shows you understand naming discipline for large teams.

---

## 5. SCSS Patterns for Large Codebases

### Variables & Design Tokens

```scss
// _tokens.scss
$color-primary: #2563eb;
$color-danger:  #dc2626;
$color-text:    #111827;
$color-muted:   #6b7280;
$color-border:  #e5e7eb;

$spacing-xs: 4px;
$spacing-sm: 8px;
$spacing-md: 16px;
$spacing-lg: 24px;
$spacing-xl: 32px;

$radius-sm: 4px;
$radius-md: 8px;
$radius-lg: 12px;

$font-sans:  system-ui, -apple-system, sans-serif;
$font-mono:  'JetBrains Mono', 'Fira Code', monospace;

$breakpoint-sm: 640px;
$breakpoint-md: 768px;
$breakpoint-lg: 1024px;
$breakpoint-xl: 1280px;
```

### Mixins for Reuse

```scss
// _mixins.scss

@mixin respond-to($breakpoint) {
  @if $breakpoint == 'sm'  { @media (min-width: $breakpoint-sm) { @content; } }
  @if $breakpoint == 'md'  { @media (min-width: $breakpoint-md) { @content; } }
  @if $breakpoint == 'lg'  { @media (min-width: $breakpoint-lg) { @content; } }
  @if $breakpoint == 'xl'  { @media (min-width: $breakpoint-xl) { @content; } }
}

@mixin truncate($lines: 1) {
  @if $lines == 1 {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  } @else {
    display: -webkit-box;
    -webkit-line-clamp: $lines;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
}

@mixin focus-ring($color: $color-primary) {
  &:focus-visible {
    outline: 2px solid $color;
    outline-offset: 2px;
  }
}

@mixin card($padding: $spacing-lg) {
  background: white;
  border: 1px solid $color-border;
  border-radius: $radius-lg;
  padding: $padding;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}
```

### Usage

```scss
// TransactionTable.module.scss
@use 'tokens' as *;
@use 'mixins' as *;

.wrapper {
  @include card;
  overflow-x: auto;
}

.accountName {
  @include truncate;
  max-width: 200px;
}

.amount {
  font-family: $font-mono;
  text-align: right;
  font-variant-numeric: tabular-nums; /* Aligns digits in columns */
}

.negative {
  color: $color-danger;
}

.table {
  width: 100%;
  border-collapse: collapse;

  th, td {
    padding: $spacing-sm $spacing-md;
    border-bottom: 1px solid $color-border;
  }

  th {
    font-weight: 600;
    text-align: left;
    color: $color-muted;
    font-size: 0.875rem;
  }
}

.actions {
  @include respond-to('md') {
    display: flex;
    gap: $spacing-sm;
  }
}
```

### SCSS File Structure

```
styles/
├── _tokens.scss          # Design tokens (colors, spacing, fonts)
├── _mixins.scss          # Reusable mixins
├── _reset.scss           # CSS reset / normalize
├── _typography.scss      # Font faces, type scale
├── _animations.scss      # Shared keyframes
└── global.scss           # @use all partials, global styles

components/
├── Button/
│   ├── Button.tsx
│   └── Button.module.scss
├── DataTable/
│   ├── DataTable.tsx
│   └── DataTable.module.scss
```

---

## 6. Animation & Transitions

### CSS Transitions (Simple State Changes)

```css
.button {
  background: #2563eb;
  transition: background-color 0.15s ease, transform 0.1s ease;
}
.button:hover {
  background: #1d4ed8;
}
.button:active {
  transform: scale(0.97);
}
```

### Keyframe Animations

```css
/* Skeleton loading (finance dashboards love this) */
@keyframes shimmer {
  0%   { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.skeleton {
  background: linear-gradient(
    90deg,
    #f0f0f0 25%,
    #e0e0e0 50%,
    #f0f0f0 75%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: 4px;
}
.skeleton-line { height: 16px; margin-bottom: 8px; }
.skeleton-line:last-child { width: 60%; }

/* Fade in for lazy-loaded content */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: translateY(0); }
}
.fade-in {
  animation: fadeIn 0.3s ease-out forwards;
}

/* Spinner */
@keyframes spin {
  to { transform: rotate(360deg); }
}
.spinner {
  width: 24px;
  height: 24px;
  border: 3px solid #e5e7eb;
  border-top-color: #2563eb;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
```

### `prefers-reduced-motion` (Accessibility!)

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

**Interview tip:** Always mention this. It shows senior-level awareness.

### Animate Height (Accordion / Expandable)

```css
.panel {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.3s ease;
}
.panel.open {
  grid-template-rows: 1fr;
}
.panel-inner {
  overflow: hidden;
}
```

This is the **modern CSS-only** way to animate height — no JS needed. Uses CSS Grid's `0fr → 1fr` trick.

---

## 7. z-index & Stacking Contexts

### The z-index Scale (Use a Token System)

```scss
// _tokens.scss
$z-dropdown:   100;
$z-sticky:     200;
$z-overlay:    300;
$z-modal:      400;
$z-toast:      500;
$z-tooltip:    600;
```

### What Creates a Stacking Context

These properties create a new stacking context (child z-index is relative to it):

| Property | Value |
|----------|-------|
| `position` | `fixed` or `sticky` |
| `opacity` | Less than 1 |
| `transform` | Any value |
| `filter` | Any value |
| `isolation` | `isolate` |
| `z-index` | Set on flex/grid child |

**Classic interview gotcha:**

```css
.parent {
  position: relative;
  z-index: 1;          /* Creates stacking context */
}
.child {
  position: absolute;
  z-index: 9999;       /* TRAPPED inside parent's context */
}
.sibling {
  position: relative;
  z-index: 2;          /* Beats .child because 2 > 1 at parent level */
}
```

### `isolation: isolate` — The Modern Fix

```css
/* Create a stacking context WITHOUT position or z-index */
.card {
  isolation: isolate;
}
```

---

## 8. Design Tokens & Theming

### CSS Custom Properties (CSS Variables)

```css
:root {
  /* Colors */
  --color-bg:       #ffffff;
  --color-surface:  #f9fafb;
  --color-text:     #111827;
  --color-muted:    #6b7280;
  --color-primary:  #2563eb;
  --color-danger:   #dc2626;
  --color-success:  #16a34a;
  --color-border:   #e5e7eb;

  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;

  /* Typography */
  --font-sans: system-ui, -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', monospace;

  /* Borders */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;

  /* Shadows */
  --shadow-sm: 0 1px 2px rgba(0,0,0,0.05);
  --shadow-md: 0 4px 6px rgba(0,0,0,0.07);
}
```

### Dark Mode with CSS Variables

```css
[data-theme="dark"] {
  --color-bg:       #0f172a;
  --color-surface:  #1e293b;
  --color-text:     #f1f5f9;
  --color-muted:    #94a3b8;
  --color-border:   #334155;
  --shadow-sm:      0 1px 2px rgba(0,0,0,0.3);
  --shadow-md:      0 4px 6px rgba(0,0,0,0.4);
}

/* Usage — no changes needed in components! */
.card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  color: var(--color-text);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}
```

### React Theme Toggle

```tsx
function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-theme',
      dark ? 'dark' : 'light'
    );
  }, [dark]);

  return (
    <button onClick={() => setDark(d => !d)}>
      {dark ? '☀️' : '🌙'}
    </button>
  );
}
```

---

## 9. Common Interview CSS Challenges

### Challenge 1: Center a Modal

```css
/* Modern — no extra wrapper */
.modal {
  position: fixed;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.5);
}
```

### Challenge 2: Sticky Header + Scrollable Body

```css
.page {
  height: 100vh;
  display: flex;
  flex-direction: column;
}
.header {
  flex-shrink: 0;
  height: 64px;
  position: sticky;
  top: 0;
  z-index: 200;
}
.body {
  flex: 1;
  overflow-y: auto;
}
```

### Challenge 3: Text Truncation

```css
/* Single line */
.truncate {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Multi-line (3 lines) */
.line-clamp-3 {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
```

### Challenge 4: Equal-Height Cards

```css
.card-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
}
/* Cards automatically equal height! Grid does this by default. */

/* Push footer to bottom of each card */
.card {
  display: flex;
  flex-direction: column;
}
.card-body { flex: 1; }
.card-footer { margin-top: auto; }
```

### Challenge 5: Aspect Ratio Image

```css
.thumbnail {
  aspect-ratio: 16 / 9;
  object-fit: cover;
  width: 100%;
  border-radius: 8px;
}
```

### Challenge 6: Tabular Numbers for Finance

```css
/* Aligns digits in columns — crucial for financial data */
.amount {
  font-variant-numeric: tabular-nums;
  text-align: right;
  font-family: var(--font-mono);
}

/* Negative values in red */
.amount.negative::before {
  content: '-';
}
.amount.negative {
  color: var(--color-danger);
}

/* Positive values in green */
.amount.positive::before {
  content: '+';
}
.amount.positive {
  color: var(--color-success);
}
```

### Challenge 7: Accessible Focus Styles

```css
/* Remove default outline — but REPLACE it */
*:focus { outline: none; }

*:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

/* High contrast mode support */
@media (forced-colors: active) {
  *:focus-visible {
    outline: 2px solid LinkText;
  }
}
```

**Key distinction:** `:focus` fires on click too (bad UX for buttons). `:focus-visible` only fires on keyboard navigation.

---

## 10. Performance & Critical CSS

### Avoid Layout Thrashing

```css
/* ❌ Causes layout recalculation */
.bad { width: calc(100% - 20px); }  /* inside a scroll handler — bad */

/* ✅ Use transform — doesn't trigger layout */
.good { transform: translateX(-20px); }
```

### `will-change` — Use Sparingly

```css
/* Tell browser to optimise ahead of time */
.animated-element {
  will-change: transform, opacity;
}
/* Remove after animation completes to free GPU memory */
```

### `content-visibility` — Virtual CSS

```css
/* Browser skips rendering off-screen sections */
.section {
  content-visibility: auto;
  contain-intrinsic-size: 0 500px;  /* Estimated height */
}
```

### CSS Containment

```css
/* Tell browser this element is independent — enables optimizations */
.widget {
  contain: layout style paint;
}
```

### Critical CSS Strategy

1. Inline above-the-fold CSS in `<head>`
2. Load remaining CSS asynchronously
3. Use `link rel="preload"` for critical fonts

---

## Quick Reference: Interview Cheatsheet

### Layout

| Task | Solution |
|------|----------|
| Center anything | `display: grid; place-items: center` |
| Sidebar + main | `grid-template-columns: 280px 1fr` |
| Equal-height cards | `display: grid; grid-template-columns: repeat(3, 1fr)` |
| Responsive cards | `grid-template-columns: repeat(auto-fit, minmax(300px, 1fr))` |
| Sticky header | `position: sticky; top: 0; z-index: 200` |
| Full-height layout | `height: 100vh; display: flex; flex-direction: column` |

### Typography

| Task | Solution |
|------|----------|
| Truncate text | `white-space: nowrap; overflow: hidden; text-overflow: ellipsis` |
| Fluid font size | `font-size: clamp(1rem, 2.5vw, 1.5rem)` |
| Monospace numbers | `font-variant-numeric: tabular-nums` |

### UX

| Task | Solution |
|------|----------|
| Skeleton loading | Shimmer gradient animation |
| Smooth expand | `grid-template-rows: 0fr → 1fr` |
| Keyboard focus | `:focus-visible` (not `:focus`) |
| Reduced motion | `@media (prefers-reduced-motion: reduce)` |
| Dark mode | CSS custom properties + `data-theme` attribute |

### Things That Create Stacking Contexts

`position: fixed/sticky` · `opacity < 1` · `transform` · `filter` · `isolation: isolate` · `z-index` on flex/grid items

---

## Interview Questions You'll Get

1. **"Explain the difference between `display: none`, `visibility: hidden`, and `opacity: 0`."**
   - `display: none` — removed from layout, not in accessibility tree
   - `visibility: hidden` — takes space, not visible, not clickable, still in layout
   - `opacity: 0` — takes space, invisible, **still clickable**, creates stacking context

2. **"How does `position: sticky` work?"**
   - Behaves like `relative` until scroll threshold, then acts like `fixed`
   - Requires `top`, `bottom`, `left`, or `right` value
   - Sticks within its **containing block** (nearest scrollable ancestor)
   - Won't work if any ancestor has `overflow: hidden`

3. **"What's the difference between `em` and `rem`?"**
   - `em` — relative to **parent's** font-size (compounds!)
   - `rem` — relative to **root** (`<html>`) font-size (predictable)
   - Use `rem` for spacing/sizing, `em` for component-relative sizing

4. **"How would you implement a design system?"**
   - Design tokens (CSS custom properties or SCSS variables)
   - Component library with consistent API
   - Variant system (size, color, state)
   - Theme support (light/dark)
   - Documentation (Storybook)

5. **"Explain CSS specificity."**
   - Inline > ID > Class > Element
   - `!important` overrides all (avoid it)
   - Later rules win at equal specificity
   - `@layer` gives explicit control over cascade order

6. **"How do you handle responsive tables in a banking app?"**
   - Horizontal scroll with sticky first column
   - `font-variant-numeric: tabular-nums` for number alignment
   - Priority columns that hide on mobile
   - `overflow-x: auto` with `-webkit-overflow-scrolling: touch`
