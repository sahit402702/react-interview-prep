import React, { createContext, useContext, useReducer, useCallback } from 'react';

// ------------------------------------------------------------------
// Exercise 10: Feature-Based Architecture — Banking Dashboard
//
// This demonstrates how to structure a complex React application
// using feature-based folder organization, context-based state
// management, and clean separation of concerns.
// ------------------------------------------------------------------

// ==================================================================
// TYPES
// ==================================================================

interface Account {
  id: string;
  name: string;
  type: 'checking' | 'savings' | 'investment';
  balance: number;
  currency: string;
}

interface Transaction {
  id: string;
  accountId: string;
  type: 'credit' | 'debit';
  amount: number;
  description: string;
  date: string;
  category: string;
}

// ==================================================================
// STATE MANAGEMENT — useReducer + Context
// ==================================================================

interface DashboardState {
  accounts: Account[];
  transactions: Transaction[];
  selectedAccountId: string | null;
  filter: {
    dateRange: { start: string; end: string } | null;
    category: string | null;
    type: 'credit' | 'debit' | null;
  };
  loading: boolean;
  error: string | null;
}

type DashboardAction =
  | { type: 'SET_ACCOUNTS'; payload: Account[] }
  | { type: 'SET_TRANSACTIONS'; payload: Transaction[] }
  | { type: 'SELECT_ACCOUNT'; payload: string | null }
  | { type: 'SET_FILTER_CATEGORY'; payload: string | null }
  | { type: 'SET_FILTER_TYPE'; payload: 'credit' | 'debit' | null }
  | { type: 'SET_FILTER_DATE_RANGE'; payload: { start: string; end: string } | null }
  | { type: 'RESET_FILTERS' }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null };

const initialState: DashboardState = {
  accounts: [],
  transactions: [],
  selectedAccountId: null,
  filter: {
    dateRange: null,
    category: null,
    type: null,
  },
  loading: false,
  error: null,
};

function dashboardReducer(
  state: DashboardState,
  action: DashboardAction
): DashboardState {
  switch (action.type) {
    case 'SET_ACCOUNTS':
      return { ...state, accounts: action.payload, loading: false };

    case 'SET_TRANSACTIONS':
      return { ...state, transactions: action.payload, loading: false };

    case 'SELECT_ACCOUNT':
      return { ...state, selectedAccountId: action.payload };

    case 'SET_FILTER_CATEGORY':
      return {
        ...state,
        filter: { ...state.filter, category: action.payload },
      };

    case 'SET_FILTER_TYPE':
      return {
        ...state,
        filter: { ...state.filter, type: action.payload },
      };

    case 'SET_FILTER_DATE_RANGE':
      return {
        ...state,
        filter: { ...state.filter, dateRange: action.payload },
      };

    case 'RESET_FILTERS':
      return {
        ...state,
        filter: { dateRange: null, category: null, type: null },
      };

    case 'SET_LOADING':
      return { ...state, loading: action.payload };

    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false };

    default:
      return state;
  }
}

// ==================================================================
// CONTEXT
// ==================================================================

interface DashboardContextValue {
  state: DashboardState;
  dispatch: React.Dispatch<DashboardAction>;
  // Derived data
  selectedAccount: Account | null;
  filteredTransactions: Transaction[];
  totalBalance: number;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

function useDashboard(): DashboardContextValue {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error('useDashboard must be used within DashboardProvider');
  }
  return context;
}

// ==================================================================
// PROVIDER
// ==================================================================

function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(dashboardReducer, initialState);

  const selectedAccount = React.useMemo(
    () => state.accounts.find((a) => a.id === state.selectedAccountId) ?? null,
    [state.accounts, state.selectedAccountId]
  );

  const filteredTransactions = React.useMemo(() => {
    let txns = state.transactions;

    if (state.selectedAccountId) {
      txns = txns.filter((t) => t.accountId === state.selectedAccountId);
    }

    if (state.filter.category) {
      txns = txns.filter((t) => t.category === state.filter.category);
    }

    if (state.filter.type) {
      txns = txns.filter((t) => t.type === state.filter.type);
    }

    if (state.filter.dateRange) {
      const { start, end } = state.filter.dateRange;
      txns = txns.filter((t) => t.date >= start && t.date <= end);
    }

    return txns;
  }, [state.transactions, state.selectedAccountId, state.filter]);

  const totalBalance = React.useMemo(
    () => state.accounts.reduce((sum, a) => sum + a.balance, 0),
    [state.accounts]
  );

  const value = React.useMemo(
    () => ({
      state,
      dispatch,
      selectedAccount,
      filteredTransactions,
      totalBalance,
    }),
    [state, dispatch, selectedAccount, filteredTransactions, totalBalance]
  );

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}

// ==================================================================
// COMPONENTS
// ==================================================================

// ---- Account Summary Card ----

const AccountCard = React.memo<{
  account: Account;
  isSelected: boolean;
  onSelect: (id: string) => void;
}>(({ account, isSelected, onSelect }) => {
  const formatCurrency = useCallback(
    (amount: number) =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: account.currency,
      }).format(amount),
    [account.currency]
  );

  return (
    <button
      onClick={() => onSelect(account.id)}
      aria-pressed={isSelected}
      style={{
        display: 'block',
        width: '100%',
        padding: 16,
        border: isSelected ? '2px solid #2563eb' : '1px solid #e5e7eb',
        borderRadius: 12,
        backgroundColor: isSelected ? '#eff6ff' : 'white',
        cursor: 'pointer',
        textAlign: 'left',
        marginBottom: 8,
      }}
    >
      <div style={{ fontSize: 14, color: '#6b7280', textTransform: 'uppercase' }}>
        {account.type}
      </div>
      <div style={{ fontSize: 16, fontWeight: 600 }}>{account.name}</div>
      <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>
        {formatCurrency(account.balance)}
      </div>
    </button>
  );
});

AccountCard.displayName = 'AccountCard';

// ---- Account List ----

function AccountList() {
  const { state, dispatch } = useDashboard();

  const handleSelect = useCallback(
    (id: string) => {
      dispatch({
        type: 'SELECT_ACCOUNT',
        payload: state.selectedAccountId === id ? null : id,
      });
    },
    [dispatch, state.selectedAccountId]
  );

  return (
    <div>
      <h2 style={{ fontSize: 18, marginBottom: 12 }}>Accounts</h2>
      {state.accounts.map((account) => (
        <AccountCard
          key={account.id}
          account={account}
          isSelected={account.id === state.selectedAccountId}
          onSelect={handleSelect}
        />
      ))}
    </div>
  );
}

// ---- Transaction Row ----

const TransactionRow = React.memo<{ transaction: Transaction }>(
  ({ transaction }) => (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 0',
        borderBottom: '1px solid #f3f4f6',
      }}
    >
      <div>
        <div style={{ fontWeight: 500 }}>{transaction.description}</div>
        <div style={{ fontSize: 12, color: '#9ca3af' }}>
          {transaction.category} · {transaction.date}
        </div>
      </div>
      <div
        style={{
          fontWeight: 600,
          color: transaction.type === 'credit' ? '#16a34a' : '#dc2626',
        }}
      >
        {transaction.type === 'credit' ? '+' : '-'}$
        {transaction.amount.toFixed(2)}
      </div>
    </div>
  )
);

TransactionRow.displayName = 'TransactionRow';

// ---- Transaction List with Filters ----

function TransactionList() {
  const { filteredTransactions, state, dispatch } = useDashboard();

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <h2 style={{ fontSize: 18 }}>
          Transactions ({filteredTransactions.length})
        </h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <select
            value={state.filter.type ?? ''}
            onChange={(e) =>
              dispatch({
                type: 'SET_FILTER_TYPE',
                payload: (e.target.value as 'credit' | 'debit') || null,
              })
            }
            style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #d1d5db' }}
          >
            <option value="">All Types</option>
            <option value="credit">Credit</option>
            <option value="debit">Debit</option>
          </select>

          <button
            onClick={() => dispatch({ type: 'RESET_FILTERS' })}
            style={{
              padding: '6px 12px',
              border: '1px solid #d1d5db',
              borderRadius: 6,
              cursor: 'pointer',
              backgroundColor: 'white',
            }}
          >
            Reset
          </button>
        </div>
      </div>

      {filteredTransactions.length === 0 ? (
        <div style={{ textAlign: 'center', color: '#9ca3af', padding: 32 }}>
          No transactions found
        </div>
      ) : (
        filteredTransactions.map((txn) => (
          <TransactionRow key={txn.id} transaction={txn} />
        ))
      )}
    </div>
  );
}

// ---- Balance Overview ----

function BalanceOverview() {
  const { totalBalance, state } = useDashboard();

  const formatter = React.useMemo(
    () =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
      }),
    []
  );

  return (
    <div
      style={{
        padding: 24,
        background: 'linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)',
        borderRadius: 12,
        color: 'white',
        marginBottom: 24,
      }}
    >
      <div style={{ fontSize: 14, opacity: 0.8 }}>Total Balance</div>
      <div style={{ fontSize: 36, fontWeight: 700 }}>
        {formatter.format(totalBalance)}
      </div>
      <div style={{ fontSize: 14, opacity: 0.8, marginTop: 4 }}>
        Across {state.accounts.length} accounts
      </div>
    </div>
  );
}

// ==================================================================
// MAIN APP
// ==================================================================

export default function BankingDashboard() {
  return (
    <DashboardProvider>
      <div
        style={{
          fontFamily: 'system-ui, sans-serif',
          maxWidth: 1000,
          margin: '0 auto',
          padding: 24,
        }}
      >
        <h1 style={{ fontSize: 28, marginBottom: 24 }}>Banking Dashboard</h1>
        <BalanceOverview />
        <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 24 }}>
          <AccountList />
          <TransactionList />
        </div>
      </div>
    </DashboardProvider>
  );
}

/*
 * ARCHITECTURE CONCEPTS:
 *
 * 1. Feature-Based Organization
 *    In a real project, this would be organized as:
 *    src/features/banking/
 *      ├── components/
 *      │   ├── AccountCard.tsx
 *      │   ├── AccountList.tsx
 *      │   ├── TransactionRow.tsx
 *      │   └── TransactionList.tsx
 *      ├── context/
 *      │   └── DashboardContext.tsx
 *      ├── hooks/
 *      │   └── useDashboard.ts
 *      ├── types/
 *      │   └── index.ts
 *      └── index.tsx
 *
 * 2. State Management Decision
 *    - useReducer + Context for complex local state
 *    - Actions are typed discriminated unions
 *    - Derived state (filtered, totals) lives in useMemo
 *
 * 3. Performance
 *    - React.memo on list items (AccountCard, TransactionRow)
 *    - useCallback on event handlers passed to memoized children
 *    - useMemo on derived data (filteredTransactions, totalBalance)
 *    - Context value is memoized to prevent unnecessary re-renders
 *
 * 4. When to Use This vs. Redux/Zustand
 *    - Context + useReducer: Feature-scoped state, < 10 state values
 *    - Redux/Zustand: Shared across many features, frequent updates
 *    - React Query/SWR: Server-state (API data with caching)
 */
