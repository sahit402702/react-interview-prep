# Modal Component - Detailed Explanation

## Architecture Overview

The Modal component demonstrates several advanced React patterns that interviewers love to test.

---

## Why React Portal?

### The Problem Without Portals

```tsx
// Without portal - modal is nested inside parent
<div className="page" style={{ overflow: 'hidden' }}>
  <div className="sidebar">
    <div className="modal">  {/* ❌ Clipped by overflow: hidden! */}
      Modal content...
    </div>
  </div>
</div>
```

**Issues:**
- Parent `overflow: hidden` clips the modal
- Parent `z-index` context traps the modal
- Parent `transform` creates a new stacking context

### The Solution With Portals

```tsx
// With portal - modal renders at document.body level
<body>
  <div id="root">
    <div className="page" style={{ overflow: 'hidden' }}>
      <div className="sidebar">
        {/* Portal renders OUTSIDE this hierarchy */}
      </div>
    </div>
  </div>
  
  {/* Modal renders HERE, at body level */}
  <div className="modal-backdrop">
    <div className="modal">Modal content...</div>
  </div>
</body>
```

**Key Insight:** Even though the modal renders outside the DOM hierarchy, React's event bubbling still works through the portal. Events bubble through the React tree, not the DOM tree.

---

## Focus Management Deep Dive

### Why Focus Matters

1. **Accessibility** — Screen reader users need focus context
2. **Keyboard users** — Can't Tab outside the modal
3. **UX** — Focus should be on the modal, not hidden content

### Focus Trap Implementation

```typescript
const handleKeyDown = (e: React.KeyboardEvent) => {
  if (e.key !== 'Tab') return;

  const focusableElements = modalRef.current
    .querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);

  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];

  if (e.shiftKey) {
    // Shift+Tab on first element → jump to last
    if (document.activeElement === firstElement) {
      e.preventDefault();
      lastElement.focus();
    }
  } else {
    // Tab on last element → jump to first
    if (document.activeElement === lastElement) {
      e.preventDefault();
      firstElement.focus();
    }
  }
};
```

**Cycle visualization:**
```
[Close Button] → [Input 1] → [Input 2] → [Cancel] → [Submit]
       ↑                                                    |
       └────────────────── Tab wraps around ────────────────┘
```

### Return Focus on Close

```typescript
useEffect(() => {
  if (!isOpen) return;

  // Remember what was focused before the modal opened
  previousActiveElement.current = document.activeElement as HTMLElement;

  return () => {
    // When modal closes, return focus to the trigger
    previousActiveElement.current?.focus();
  };
}, [isOpen]);
```

**Why?** Without this, focus jumps to `<body>` after closing the modal, which is disorienting for keyboard users.

---

## Event Handling Patterns

### Backdrop Click — The `e.target === e.currentTarget` Pattern

```tsx
const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
  // Only close if the backdrop ITSELF was clicked
  if (e.target === e.currentTarget) {
    onClose();
  }
};
```

**Why this works:**
- `e.target` = the actual element that was clicked
- `e.currentTarget` = the element the handler is attached to (backdrop)
- If they're the same, the user clicked the backdrop, not the modal content
- If different, the click came from inside the modal (bubbled up)

**Alternative approach (stopping propagation):**
```tsx
// ❌ Less clean — requires handler on modal content too
<div className="backdrop" onClick={onClose}>
  <div className="modal" onClick={e => e.stopPropagation()}>
    {children}
  </div>
</div>
```

### Escape Key Handler

```typescript
useEffect(() => {
  if (!isOpen || !closeOnEscape) return;

  const handleEscape = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  document.addEventListener('keydown', handleEscape);
  return () => document.removeEventListener('keydown', handleEscape);
}, [isOpen, onClose, closeOnEscape]);
```

**Key points:**
- Only add listener when modal is open
- Remove listener on close/unmount (cleanup)
- `e.preventDefault()` prevents browser default behavior
- Dependency array includes `onClose` to avoid stale closures

---

## Body Scroll Lock

### The Problem
When a modal is open, scrolling should be disabled on the background content.

### Implementation

```typescript
useEffect(() => {
  if (!isOpen) return;

  const originalOverflow = document.body.style.overflow;
  const originalPaddingRight = document.body.style.paddingRight;

  // Calculate scrollbar width to prevent layout shift
  const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

  document.body.style.overflow = 'hidden';
  document.body.style.paddingRight = `${scrollbarWidth}px`;

  return () => {
    document.body.style.overflow = originalOverflow;
    document.body.style.paddingRight = originalPaddingRight;
  };
}, [isOpen]);
```

**Why `paddingRight`?**
When you set `overflow: hidden`, the scrollbar disappears. This causes the content to shift right by the scrollbar width (~15px). Adding padding compensates for this, preventing visual jank.

---

## Compound Component Pattern

### What It Is

Instead of passing everything through props:
```tsx
// ❌ Props explosion
<Modal
  title="..."
  body={<div>...</div>}
  footer={<div>...</div>}
  headerClassName="..."
  bodyClassName="..."
/>
```

Use composition:
```tsx
// ✅ Compound components
<Modal isOpen={isOpen} onClose={onClose} title="Confirm">
  <Modal.Body>
    <p>Content goes here</p>
  </Modal.Body>
  <Modal.Footer>
    <button>Cancel</button>
    <button>Confirm</button>
  </Modal.Footer>
</Modal>
```

### How It's Implemented

```typescript
// Define sub-components
function ModalHeader({ children }: { children: React.ReactNode }) {
  return <div className="modal-header">{children}</div>;
}

function ModalBody({ children }: { children: React.ReactNode }) {
  return <div className="modal-body">{children}</div>;
}

function ModalFooter({ children }: { children: React.ReactNode }) {
  return <div className="modal-footer">{children}</div>;
}

// Attach to parent component
Modal.Header = ModalHeader;
Modal.Body = ModalBody;
Modal.Footer = ModalFooter;
```

**Why this pattern?**
- Maximum flexibility — consumers control content structure
- Clean API — semantically clear
- TypeScript-friendly — each sub-component has typed props
- Used by popular libraries (Radix, Headless UI, Chakra)

---

## ARIA Accessibility Attributes

```tsx
<div
  role="dialog"           // Tells screen readers this is a dialog
  aria-modal="true"       // Tells screen readers other content is inert
  aria-labelledby={titleId}  // Links to the title for screen readers
>
```

| Attribute | Purpose |
|-----------|---------|
| `role="dialog"` | Identifies the element as a dialog |
| `aria-modal="true"` | Indicates background content is inert |
| `aria-labelledby` | References the title element for labeling |
| `aria-label` | Alternative if there's no visible title |

---

## Common Interview Questions

### Q: Why use Portal instead of just z-index?
**A:** z-index only works within the same stacking context. A parent with `position: relative` or `transform` creates a new stacking context, trapping the modal's z-index. Portals escape the DOM hierarchy entirely.

### Q: How does event bubbling work with Portals?
**A:** React synthetic events bubble through the React component tree, not the DOM tree. So a click inside a portal still bubbles to the React parent component, even though it's in a different DOM location.

### Q: What about stacked modals?
**A:** For stacked modals, each modal gets its own portal. You'd need a modal manager (context/store) that tracks the stack and only applies the focus trap to the topmost modal. Only the Escape key should close the topmost modal.

### Q: How would you animate the close?
**A:** Use a `closing` state and CSS transition:
```typescript
const [closing, setClosing] = useState(false);

const handleClose = () => {
  setClosing(true);
  setTimeout(() => {
    setClosing(false);
    onClose();
  }, 200); // Match CSS animation duration
};
```

---

## Performance Considerations

| Aspect | Impact | Solution |
|--------|--------|----------|
| Event listeners | Re-attached each render | Cleanup in useEffect |
| DOM queries | querySelectorAll on each Tab | Only runs on keypress |
| Body style changes | Layout recalc | Minimal — only overflow |
| Portal rendering | Additional DOM node | Negligible overhead |

---

## Summary

The Modal component tests these critical skills:
1. **React Portal** — DOM rendering outside component hierarchy
2. **Event handling** — Keyboard events, click outside detection
3. **Accessibility** — ARIA, focus management, screen readers
4. **Composition** — Compound component pattern
5. **Cleanup** — Proper useEffect cleanup (listeners, scroll lock, focus)
6. **TypeScript** — Props interface, event types, generics

Master this, and you'll handle any component design question in an interview.
