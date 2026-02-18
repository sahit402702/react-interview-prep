# Exercise 7b: Multi-Step Form with Validation

## Objective
Build a production-ready multi-step registration form — one of the most
commonly asked interview questions for senior frontend roles.

---

## Why This Matters
- **Asked in 60%+ of senior interviews** at finance companies
- Combines: controlled inputs, validation, state management, UX, accessibility
- Demonstrates practical React skills beyond algorithmic components

---

## Requirements

### Core
- [ ] 3-step form: Personal Info → Address → Review & Submit
- [ ] Field validation on blur (not just on submit)
- [ ] Show inline error messages below each field
- [ ] Disable "Next" button until current step is valid
- [ ] "Back" button returns to previous step with data preserved
- [ ] Final step shows summary of all entered data
- [ ] Submit button with loading state

### Fields

**Step 1 — Personal Info:**
- First name (required, 2-50 chars)
- Last name (required, 2-50 chars)
- Email (required, valid format)
- Phone (optional, valid UK format)

**Step 2 — Address:**
- Address line 1 (required)
- Address line 2 (optional)
- City (required)
- Postcode (required, valid UK format)
- Country (required, dropdown)

**Step 3 — Review:**
- Display all entered values
- Checkbox: "I agree to terms" (required)
- Submit button

### Validation Rules
```typescript
const validators = {
  required: (value: string) =>
    value.trim() ? undefined : 'This field is required',

  minLength: (min: number) => (value: string) =>
    value.length >= min ? undefined : `Must be at least ${min} characters`,

  email: (value: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
      ? undefined
      : 'Invalid email address',

  ukPostcode: (value: string) =>
    /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i.test(value)
      ? undefined
      : 'Invalid UK postcode',

  ukPhone: (value: string) =>
    !value || /^(\+44|0)\d{10,11}$/.test(value.replace(/\s/g, ''))
      ? undefined
      : 'Invalid UK phone number',
};
```

---

## Architecture Decisions

### State: useReducer (not useState)
Why? The form has 10+ fields, validation state, step tracking, and
submit state. This is exactly where useReducer shines.

### Validation: Inline + On Blur
Why? Users get immediate feedback without being annoyed during typing.
Validate on blur, clear error on change.

### Step Navigation: Finite State Machine
```
Step 1 → [Next] → Step 2 → [Next] → Step 3 → [Submit]
         [Back] ←          [Back] ←
```

---

## Evaluation Criteria

| Criteria | Weight |
|----------|--------|
| Working multi-step flow | 25% |
| Validation (timing + rules) | 25% |
| TypeScript types | 15% |
| Accessibility (labels, errors, focus) | 15% |
| Code organization | 10% |
| UX (loading, error recovery) | 10% |

---

## Key Interview Points

1. **"Why useReducer?"** — "The form has complex state transitions
   (field changes, validation, step navigation, submit). useReducer
   makes these explicit and testable."

2. **"Why validate on blur?"** — "Validating on every keystroke is
   annoying. Validating only on submit delays feedback too long.
   Blur is the sweet spot — users see errors when they leave a field."

3. **"How do you handle accessibility?"** — "Each input has a label,
   `aria-invalid` when errored, `aria-describedby` pointing to the
   error message, and focus moves to the first error on submit."
