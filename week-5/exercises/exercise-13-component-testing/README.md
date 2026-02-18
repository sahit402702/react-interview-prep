# Exercise 13: Component Testing with React Testing Library

## Objective
Write a comprehensive test suite for the DataTable component from Week 1.
This exercise demonstrates senior-level testing practices that interviewers look for.

---

## What You'll Test

1. **Rendering** — Headers, rows, cells
2. **Sorting** — Click column header → asc → desc → none
3. **Pagination** — Page navigation, page size
4. **User Interaction** — Row clicks, hover states
5. **Edge Cases** — Empty data, loading, error states
6. **Accessibility** — ARIA attributes, keyboard navigation

---

## Getting Started

```bash
npm install --save-dev @testing-library/react @testing-library/jest-dom @testing-library/user-event jest @types/jest ts-jest
```

Create `jest.config.js`:
```javascript
module.exports = {
  testEnvironment: 'jsdom',
  transform: { '^.+\\.tsx?$': 'ts-jest' },
  setupFilesAfterSetup: ['@testing-library/jest-dom'],
};
```

---

## Requirements

Write tests that cover:

### Tier 1: Basic Rendering
- [ ] Renders all column headers
- [ ] Renders all data rows
- [ ] Renders correct cell values

### Tier 2: Sorting
- [ ] Clicking sortable column sorts ascending
- [ ] Clicking again sorts descending
- [ ] Third click resets sort
- [ ] Non-sortable columns don't sort

### Tier 3: Pagination
- [ ] Shows correct number of rows per page
- [ ] Page navigation works
- [ ] Displays correct page info ("1 of 3")

### Tier 4: User Interactions
- [ ] Row click fires onRowClick callback
- [ ] Callback receives correct row data

### Tier 5: States
- [ ] Loading state shows skeleton/spinner
- [ ] Empty state shows "no data" message
- [ ] Error state shows error message

---

## Interview Tips

- Use `getByRole` over `getByTestId` — shows you understand accessibility
- Use `userEvent` over `fireEvent` — closer to real user behavior
- Use `within()` to scope queries — shows precision
- Test behavior, not implementation — never test internal state

---

## Evaluation Criteria

| Criteria | Weight |
|----------|--------|
| Test coverage | 30% |
| Testing best practices | 25% |
| Edge case handling | 20% |
| Clean, readable tests | 15% |
| ARIA / a11y awareness | 10% |
