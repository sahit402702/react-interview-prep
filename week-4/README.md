# Week 4 — Architecture + System Design

## Goal
Learn to design **scalable, maintainable frontend architectures** — a critical skill for senior roles. This goes beyond components into how you structure an entire application.

---

## Overview

This week focuses on:
1. **Folder Structure** — Feature-based vs layer-based organization
2. **API Layer Design** — Clean separation of concerns
3. **State Management** — When to use Context, Redux, Zustand, or URL state
4. **Error Handling** — Error boundaries, global error strategy
5. **System Design Interviews** — How to discuss frontend architecture

---

## Exercises

### Exercise 10: Banking Dashboard Architecture ⭐⭐⭐
**Difficulty:** Hard
**Time:** 2-3 hours

Design a complete banking dashboard:
- Account overview, transactions, transfers
- Authentication flow
- Real-time data updates
- Error handling strategy
- Folder structure

### Exercise 11: API Layer Architecture ⭐⭐
**Difficulty:** Medium
**Time:** 1-2 hours

Build a clean, typed API layer:
- API client with interceptors
- Service modules per domain
- Error handling and retry
- Type-safe request/response

### Exercise 12: Error Handling Strategy ⭐⭐
**Difficulty:** Medium
**Time:** 1 hour

Implement a comprehensive error handling strategy:
- React Error Boundaries
- API error handling
- Form validation errors
- Global error notification
- Error logging/reporting

---

## Key Concepts

### Feature-Based Folder Structure

```
src/
├── features/
│   ├── auth/
│   │   ├── components/
│   │   │   ├── LoginForm.tsx
│   │   │   └── ProtectedRoute.tsx
│   │   ├── hooks/
│   │   │   └── useAuth.ts
│   │   ├── services/
│   │   │   └── authService.ts
│   │   ├── types/
│   │   │   └── auth.types.ts
│   │   └── index.ts          # Public API of this feature
│   │
│   ├── accounts/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types/
│   │
│   └── transactions/
│       ├── components/
│       ├── hooks/
│       ├── services/
│       └── types/
│
├── shared/
│   ├── components/            # Button, Input, Modal, etc.
│   ├── hooks/                 # useDebounce, useFetch, etc.
│   ├── services/              # API client, logger
│   ├── types/                 # Shared TypeScript types
│   └── utils/                 # Helper functions
│
├── app/
│   ├── App.tsx
│   ├── routes.tsx
│   └── providers.tsx
│
└── config/
    ├── api.config.ts
    └── env.ts
```

**Why feature-based?**
- Related code lives together (high cohesion)
- Easy to find files
- Features can be developed independently
- Clean imports between features through index.ts

---

### API Layer Design

```typescript
// shared/services/apiClient.ts
class ApiClient {
  private baseURL: string;
  private defaultHeaders: Record<string, string>;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
    this.defaultHeaders = {
      'Content-Type': 'application/json',
    };
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;

    const response = await fetch(url, {
      ...options,
      headers: {
        ...this.defaultHeaders,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new ApiError(response.status, error.message || response.statusText);
    }

    return response.json();
  }

  get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  post<T>(endpoint: string, data: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  put<T>(endpoint: string, data: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  setAuthToken(token: string) {
    this.defaultHeaders['Authorization'] = `Bearer ${token}`;
  }
}

export const apiClient = new ApiClient(process.env.REACT_APP_API_URL || '');
```

```typescript
// features/accounts/services/accountService.ts
import { apiClient } from '@/shared/services/apiClient';
import type { Account, Transaction } from '../types/account.types';

export const accountService = {
  getAccounts: () =>
    apiClient.get<Account[]>('/accounts'),

  getAccount: (id: string) =>
    apiClient.get<Account>(`/accounts/${id}`),

  getTransactions: (accountId: string, page: number) =>
    apiClient.get<{ data: Transaction[]; hasMore: boolean }>(
      `/accounts/${accountId}/transactions?page=${page}`
    ),

  transfer: (from: string, to: string, amount: number) =>
    apiClient.post<{ transactionId: string }>('/transfers', { from, to, amount }),
};
```

---

### Error Boundary Pattern

```tsx
import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode | ((error: Error, reset: () => void) => ReactNode);
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.props.onError?.(error, errorInfo);
    // Log to error reporting service (Sentry, DataDog, etc.)
    console.error('Error caught by boundary:', error, errorInfo);
  }

  resetError = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      if (typeof this.props.fallback === 'function') {
        return this.props.fallback(this.state.error, this.resetError);
      }
      return this.props.fallback || <DefaultErrorUI error={this.state.error} onRetry={this.resetError} />;
    }
    return this.props.children;
  }
}
```

---

### State Management Decision Tree

```
Do you need this state?
├─ Only in this component? → useState
├─ In parent and children? → Lift state up (useState in parent)
├─ In distant components?
│  ├─ Changes rarely? → Context API
│  ├─ Complex logic? → useReducer + Context
│  └─ High frequency updates? → Zustand / Redux Toolkit
├─ Derived from URL? → URL search params
├─ Derived from server? → React Query / SWR
└─ Form state? → React Hook Form / Formik
```

---

## Common System Design Interview Questions

### Q: Design a banking dashboard frontend
**A: Structure your answer:**

1. **Requirements** (5 min)
   - Accounts overview, transaction history, transfers
   - Real-time balance updates
   - Authentication, authorization
   - Mobile responsive

2. **Component Architecture** (10 min)
   - Page-level components (Dashboard, Transactions, Transfer)
   - Shared components (Header, Sidebar, DataTable)
   - Feature-specific components

3. **Data Flow** (10 min)
   - API layer (services)
   - State management (React Query for server state, Context for auth)
   - Real-time updates (WebSocket or polling)

4. **Error Handling** (5 min)
   - Error boundaries per feature
   - API error handling with retry
   - User-friendly error messages

5. **Performance** (5 min)
   - Code splitting by route
   - Virtualized transaction list
   - Memoized computations

---

## Practice Schedule

| Day | Activity |
|-----|----------|
| Mon | Study folder structure patterns, plan a feature-based architecture |
| Tue | Exercise 10: Design banking dashboard (whiteboard/diagram first) |
| Wed | Exercise 11: Build typed API layer |
| Thu | Exercise 12: Implement error boundaries and error handling |
| Fri | Practice system design interview: explain your architecture |
| Sat | Build a mini banking app combining all patterns |
| Sun | Review, practice articulating decisions |

---

## Success Metrics

By end of Week 4:
- ✅ Design a feature-based folder structure
- ✅ Build a typed API client with services
- ✅ Implement Error Boundaries correctly
- ✅ Explain state management tradeoffs
- ✅ Walk through a system design interview
- ✅ Discuss architecture decisions confidently
