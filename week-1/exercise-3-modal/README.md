# Exercise 3: Modal Component with React Portal

## Problem Statement

Build a **production-ready, accessible modal component** using React Portal, TypeScript, and proper keyboard/focus management.

This tests:
- React Portal API
- Event handling (keyboard, mouse)
- Accessibility (ARIA, focus trap)
- Component composition patterns
- TypeScript discriminated unions

---

## Requirements

### Must Have (MVP)
1. Render modal using `ReactDOM.createPortal`
2. Close on Escape key press
3. Close on clicking outside the modal (backdrop click)
4. Prevent body scroll when modal is open
5. TypeScript props with proper typing

### Should Have
6. Focus trap (Tab key stays within modal)
7. ARIA attributes (role, aria-modal, aria-labelledby)
8. Smooth open/close animations
9. Compound component pattern (`Modal.Header`, `Modal.Body`, `Modal.Footer`)
10. Return focus to trigger element on close

### Nice to Have
11. Multiple modal sizes (sm, md, lg)
12. Custom close button
13. Stacked modals support

---

## Time Limit

**Interview Setting:** 30-45 minutes
**Practice:** 1-2 hours for complete implementation

---

## Interface Design

```typescript
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  size?: 'sm' | 'md' | 'lg';
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  children: React.ReactNode;
}
```

---

## Example Usage

```tsx
function App() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button onClick={() => setIsOpen(true)}>Open Modal</button>

      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Confirm Action">
        <Modal.Body>
          <p>Are you sure you want to proceed?</p>
        </Modal.Body>
        <Modal.Footer>
          <button onClick={() => setIsOpen(false)}>Cancel</button>
          <button onClick={handleConfirm}>Confirm</button>
        </Modal.Footer>
      </Modal>
    </>
  );
}
```

---

## What Interviewers Look For

### 1. Portal Usage (CRITICAL)
- Why use a portal? (Avoids z-index/overflow issues)
- Where to mount? (`document.body` or dedicated div)
- Event bubbling still works through portals

### 2. Keyboard Handling
- Escape key to close
- Tab trapping within modal
- Focus management (focus first focusable element on open)

### 3. Accessibility
- `role="dialog"` or `role="alertdialog"`
- `aria-modal="true"`
- `aria-labelledby` linking to title
- Screen reader announcements

### 4. Body Scroll Lock
- Prevent background scrolling when modal is open
- Restore scroll on close
- Handle iOS scroll quirks

### 5. Clean Event Handling
- Proper cleanup of event listeners
- Preventing event propagation where needed
- Handling click outside correctly

---

## Implementation Approach

### Step 1: Basic Portal (5 mins)
```tsx
if (!isOpen) return null;

return ReactDOM.createPortal(
  <div className="modal-backdrop">
    <div className="modal-content">
      {children}
    </div>
  </div>,
  document.body
);
```

### Step 2: Escape Key Handler (5 mins)
```tsx
useEffect(() => {
  const handleEscape = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
  };
  document.addEventListener('keydown', handleEscape);
  return () => document.removeEventListener('keydown', handleEscape);
}, [onClose]);
```

### Step 3: Click Outside (5 mins)
```tsx
const handleBackdropClick = (e: React.MouseEvent) => {
  if (e.target === e.currentTarget) {
    onClose();
  }
};
```

### Step 4: Body Scroll Lock (5 mins)
```tsx
useEffect(() => {
  document.body.style.overflow = 'hidden';
  return () => { document.body.style.overflow = 'unset'; };
}, []);
```

### Step 5: Focus Trap (10 mins)
```tsx
// Find all focusable elements within modal
// On Tab, cycle through them
// On Shift+Tab, cycle backwards
```

### Step 6: Accessibility & Polish (10 mins)
```tsx
<div role="dialog" aria-modal="true" aria-labelledby={titleId}>
```

---

## Hints

1. `ReactDOM.createPortal(child, container)` renders child into container
2. Check `e.target === e.currentTarget` for backdrop click detection
3. Use `useRef` to store the previously focused element
4. Query focusable elements: `'a, button, input, select, textarea, [tabindex]'`
5. Use `useId()` for generating unique ARIA IDs

---

## Common Mistakes

❌ Forgetting to cleanup event listeners
❌ Not handling Escape key
❌ Modal content click closing the modal (event propagation)
❌ Not preventing body scroll
❌ Missing ARIA attributes
❌ Not returning focus to trigger element
❌ Using `onClick` on backdrop without checking target

---

## Solution

See the `solution/` folder for:
- `Modal.tsx` — Complete modal implementation
- `Modal.css` — Styling with animations
- `App.tsx` — Example usage with different configurations
