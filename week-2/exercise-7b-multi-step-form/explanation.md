# Exercise 7b — Multi-Step Form: Explanation

## Why This Exercise Matters

Form handling is arguably the most **practically tested** skill in frontend interviews, especially at finance companies. Registration flows, KYC (Know Your Customer) forms, and onboarding wizards are bread-and-butter features in banking applications. This exercise tests:

- **State management** at scale (10+ fields across multiple steps)
- **Validation patterns** — synchronous, per-field, and per-step
- **Accessibility** — properly linked labels, errors, and ARIA attributes
- **TypeScript** — discriminated unions for actions, generics for field errors

---

## Key Design Decisions

### 1. `useReducer` Over `useState`

With 10+ related state values (field data, errors, touched flags, step, submission status), `useState` would result in scattered `setState` calls and inconsistent state transitions.

`useReducer` gives us:
- **Explicit actions** — every transition is named (e.g., `NEXT_STEP`, `SET_PERSONAL_FIELD`)
- **Single source of truth** — all state lives in one object
- **Easy testing** — the reducer is a pure function: `reducer(state, action) → newState`
- **Better debugging** — log actions to see exactly what happened

```typescript
type FormAction =
  | { type: 'SET_PERSONAL_FIELD'; field: keyof PersonalInfo; value: string }
  | { type: 'NEXT_STEP' }
  | { type: 'SUBMIT_START' }
  | { type: 'SUBMIT_SUCCESS' }
  | { type: 'SUBMIT_FAILURE'; error: string }
  | { type: 'RESET' };
```

This is a **discriminated union** — TypeScript can narrow the type inside `switch` cases, making the reducer fully type-safe.

### 2. Validation Architecture

We use a **three-tier validation strategy**:

| Tier | When | Purpose |
|------|------|---------|
| **On change** | Each keystroke | Clear the error immediately (positive feedback) |
| **On blur** | When user leaves a field | Show error for that specific field |
| **On "Next"** | When user attempts to advance | Validate all fields in the current step |

This gives the best UX balance:
- Users aren't yelled at while typing
- Errors appear when they leave a field
- They can't skip past invalid steps

```typescript
// Composable validators
const validators = {
  required: (value: string) => value.trim() ? undefined : 'Required',
  email: (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? undefined : 'Invalid',
  ukPostcode: (value: string) => /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i.test(value) ? undefined : 'Invalid UK postcode',
};
```

Validators return `undefined` for valid, or an error string. This makes them composable with `??` (nullish coalescing):

```typescript
errors.email = validators.required(data.email) ?? validators.email(data.email);
```

### 3. Field-Level Error Clearing

When the user types in a field, we immediately clear its error:

```typescript
case 'SET_PERSONAL_FIELD':
  return {
    ...state,
    data: { ...state.data, personalInfo: { ...state.data.personalInfo, [action.field]: action.value } },
    errors: { ...state.errors, personalInfo: { ...state.errors.personalInfo, [action.field]: undefined } },
  };
```

This is crucial — showing a "required" error while the user is actively typing is hostile UX.

### 4. Touched State Tracking

We only show errors for fields the user has interacted with. The `touched` map tracks which fields have been blurred:

```typescript
touched: {
  personalInfo: Partial<Record<keyof PersonalInfo, boolean>>;
  address: Partial<Record<keyof Address, boolean>>;
};
```

The `FormField` component checks `touched && error` before rendering the error:

```typescript
const showError = touched && error;
```

When the user clicks "Next" and validation fails, we mark ALL fields as touched to reveal any they skipped.

---

## Accessibility Deep Dive

### Label Association

Every input has a `<label>` with `htmlFor` matching the input's `id`:

```tsx
<label htmlFor="firstName">First Name</label>
<input id="firstName" ... />
```

This means clicking the label focuses the input, and screen readers announce the label when the input receives focus.

### Error Linking

When a field has an error, we connect the error message using `aria-describedby`:

```tsx
<input
  aria-invalid={showError ? 'true' : undefined}
  aria-describedby={showError ? `${name}-error` : undefined}
/>
<p id={`${name}-error`} role="alert">
  {error}
</p>
```

- `aria-invalid="true"` — screen readers announce "invalid entry"
- `aria-describedby` — screen readers read the error message after the label
- `role="alert"` — screen readers announce the error immediately when it appears (live region)

### Step Progress

The active step indicator uses `aria-current="step"`:

```tsx
<div aria-current={isActive ? 'step' : undefined}>
```

---

## TypeScript Patterns Used

### 1. Discriminated Union for Actions

```typescript
type FormAction =
  | { type: 'SET_PERSONAL_FIELD'; field: keyof PersonalInfo; value: string }
  | { type: 'NEXT_STEP' }
  // ...
```

Inside the `switch`, TypeScript knows exactly which properties exist on each branch.

### 2. `Partial<Record<K, V>>` for Sparse Maps

```typescript
type FieldErrors<T> = Partial<Record<keyof T, string>>;
```

This says: "an object whose keys are a subset of T's keys, and whose values are strings." Perfect for error objects where only invalid fields have entries.

### 3. `keyof` for Field Names

```typescript
function handleChange(field: keyof PersonalInfo) { ... }
```

TypeScript ensures you can only pass `'firstName' | 'lastName' | 'email' | 'phone'` — typos are caught at compile time.

---

## Interview Talking Points

1. **"Why not a form library like React Hook Form?"**
   - In an interview, building from scratch demonstrates you understand the underlying patterns
   - In production, RHF or Formik is often the right choice for complex forms
   - Knowing both lets you make informed decisions

2. **"How would you persist form state across page refreshes?"**
   - `useEffect` to save state to `sessionStorage` on every change
   - Hydrate `initialState` from `sessionStorage` if available
   - Clear on successful submit

3. **"How would you add async validation?"**
   - e.g., checking if an email is already registered
   - Debounce the check (300ms) using `useDebounce` from Exercise 2
   - Show a loading spinner on the field
   - Use `AbortController` to cancel stale requests

4. **"What about focus management?"**
   - On validation failure, move focus to the first invalid field using `ref`
   - On step change, move focus to the step heading
   - Trap focus within a modal if the form is in a dialog

5. **"How would you test this?"**
   - Unit test the reducer: `expect(formReducer(state, action)).toEqual(expected)`
   - Unit test validators: `expect(validators.ukPostcode('SW1A 1AA')).toBeUndefined()`
   - Integration test with React Testing Library: fill fields, click Next, assert step change
   - Accessibility test with `axe-core`: check for missing labels, invalid ARIA

---

## Common Interview Mistakes

| Mistake | Why It's Wrong |
|---------|---------------|
| Using `onChange` validation only | User sees errors while typing — hostile UX |
| Not clearing errors on change | User fixes an error but still sees red — confusing |
| Missing `htmlFor` / `id` pairing | Fails accessibility audit |
| Using `e.target.name` instead of typed keys | Loses TypeScript type safety |
| Not disabling submit while submitting | Can cause double submissions |
| Storing step as a string `'step1'` | Numeric makes comparison easier (`step < 3`) |

---

## Extension Ideas

If you want more practice, try adding:

1. **Animated transitions** between steps (CSS transitions or Framer Motion)
2. **Dynamic field arrays** — e.g., "Add another phone number"
3. **Conditional steps** — skip address step if "Same as billing" is checked
4. **File upload** — profile photo with preview and size validation
5. **Server-side validation** — handle 422 responses and map errors back to fields
