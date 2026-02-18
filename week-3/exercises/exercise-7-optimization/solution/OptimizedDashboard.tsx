import React, { useState, useMemo, useCallback } from 'react';

// ============================================================================
// TYPES
// ============================================================================

interface Trade {
  id: string;
  symbol: string;
  type: 'buy' | 'sell';
  amount: number;
  price: number;
  timestamp: Date;
  status: 'pending' | 'completed' | 'cancelled';
}

interface User {
  name: string;
  role: string;
  avatar: string;
}

// ============================================================================
// CHILD COMPONENTS (to be wrapped with React.memo)
// ============================================================================

/**
 * Header — displays user info. Should NOT re-render when trades/notifications change.
 */
const Header = React.memo(({ user }: { user: User | null }) => {
  console.log('🔄 Header rendered');
  return (
    <header style={{ padding: '1rem', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
      <div style={{ width: 36, height: 36, borderRadius: '50%', backgroundColor: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 600 }}>
        {user?.name?.[0] ?? '?'}
      </div>
      <div>
        <div style={{ fontWeight: 600 }}>{user?.name ?? 'Guest'}</div>
        <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>{user?.role ?? ''}</div>
      </div>
    </header>
  );
});

/**
 * TradeRow — renders a single trade. Wrapped in React.memo to prevent
 * re-rendering when other trades change.
 */
const TradeRow = React.memo(({ trade, onClick }: { trade: Trade; onClick: (id: string) => void }) => {
  console.log(`🔄 TradeRow ${trade.id} rendered`);
  return (
    <tr
      onClick={() => onClick(trade.id)}
      style={{ cursor: 'pointer', borderBottom: '1px solid #f3f4f6' }}
    >
      <td style={{ padding: '0.75rem' }}>{trade.symbol}</td>
      <td style={{ padding: '0.75rem', color: trade.type === 'buy' ? '#16a34a' : '#dc2626' }}>
        {trade.type.toUpperCase()}
      </td>
      <td style={{ padding: '0.75rem' }}>{trade.amount}</td>
      <td style={{ padding: '0.75rem' }}>${trade.price.toLocaleString()}</td>
      <td style={{ padding: '0.75rem' }}>
        <span style={{
          padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem',
          backgroundColor: trade.status === 'completed' ? '#dcfce7' : trade.status === 'pending' ? '#fef9c3' : '#fee2e2',
          color: trade.status === 'completed' ? '#166534' : trade.status === 'pending' ? '#854d0e' : '#991b1b',
        }}>
          {trade.status}
        </span>
      </td>
    </tr>
  );
});

/**
 * TradeList — renders the filtered list of trades.
 * Uses useMemo for filtering/sorting and React.memo for the component itself.
 */
const TradeList = React.memo(({ trades, filter }: { trades: Trade[]; filter: string }) => {
  console.log('🔄 TradeList rendered');

  // ✅ Memoize filtering and sorting — O(n log n) operation
  const displayTrades = useMemo(() => {
    const filtered = filter === 'all'
      ? trades
      : trades.filter(t => t.type === filter);

    return [...filtered].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }, [trades, filter]);

  // ✅ Memoize click handler — prevents TradeRow from re-rendering
  const handleTradeClick = useCallback((id: string) => {
    console.log('Trade clicked:', id);
  }, []);

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ backgroundColor: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
            <th style={{ padding: '0.75rem', textAlign: 'left' }}>Symbol</th>
            <th style={{ padding: '0.75rem', textAlign: 'left' }}>Type</th>
            <th style={{ padding: '0.75rem', textAlign: 'left' }}>Amount</th>
            <th style={{ padding: '0.75rem', textAlign: 'left' }}>Price</th>
            <th style={{ padding: '0.75rem', textAlign: 'left' }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {displayTrades.map(trade => (
            <TradeRow key={trade.id} trade={trade} onClick={handleTradeClick} />
          ))}
        </tbody>
      </table>
      {displayTrades.length === 0 && (
        <p style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>No trades found.</p>
      )}
    </div>
  );
});

/**
 * FilterBar — filter controls. Should NOT re-render when trades update.
 */
const FilterBar = React.memo(({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  console.log('🔄 FilterBar rendered');
  const filters = ['all', 'buy', 'sell'];

  return (
    <div style={{ display: 'flex', gap: '0.5rem', padding: '1rem 0' }}>
      {filters.map(f => (
        <button
          key={f}
          onClick={() => onChange(f)}
          style={{
            padding: '0.5rem 1rem', borderRadius: '6px', border: '1px solid #d1d5db',
            backgroundColor: value === f ? '#3b82f6' : 'white',
            color: value === f ? 'white' : '#374151',
            cursor: 'pointer', fontWeight: 500, textTransform: 'capitalize',
          }}
        >
          {f}
        </button>
      ))}
    </div>
  );
});

// ============================================================================
// OPTIMIZED DASHBOARD
// ============================================================================

/**
 * Dashboard — Demonstrates performance optimization patterns.
 *
 * Optimizations applied:
 * 1. React.memo on child components
 * 2. useMemo for expensive filtering/sorting
 * 3. useCallback for event handlers passed to memoized children
 * 4. Separated notification state from trade state
 *
 * Open browser console to see which components re-render.
 */
function OptimizedDashboard() {
  const [user] = useState<User>({ name: 'John Trader', role: 'Senior Analyst', avatar: '' });
  const [trades] = useState<Trade[]>(() => generateMockTrades(50));
  const [filter, setFilter] = useState('all');
  const [notificationCount, setNotificationCount] = useState(0);

  // Simulate real-time notifications (re-renders dashboard every 2s)
  React.useEffect(() => {
    const interval = setInterval(() => {
      setNotificationCount(prev => prev + 1);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // ✅ Memoize callback so FilterBar doesn't re-render
  const handleFilterChange = useCallback((newFilter: string) => {
    setFilter(newFilter);
  }, []);

  console.log('🔄 Dashboard rendered (notification count changed)');

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '1rem' }}>
      <Header user={user} />

      <div style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>Trade Dashboard</h2>
        <span style={{
          backgroundColor: '#ef4444', color: 'white', borderRadius: '9999px',
          padding: '0.25rem 0.75rem', fontSize: '0.8rem', fontWeight: 600,
        }}>
          🔔 {notificationCount}
        </span>
      </div>

      <FilterBar value={filter} onChange={handleFilterChange} />
      <TradeList trades={trades} filter={filter} />
    </div>
  );
}

// ============================================================================
// MOCK DATA GENERATOR
// ============================================================================

function generateMockTrades(count: number): Trade[] {
  const symbols = ['AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA', 'META', 'NVDA'];
  const statuses: Trade['status'][] = ['pending', 'completed', 'cancelled'];
  const types: Trade['type'][] = ['buy', 'sell'];

  return Array.from({ length: count }, (_, i) => ({
    id: `trade-${i + 1}`,
    symbol: symbols[Math.floor(Math.random() * symbols.length)],
    type: types[Math.floor(Math.random() * types.length)],
    amount: Math.floor(Math.random() * 1000) + 1,
    price: Math.floor(Math.random() * 5000) + 50,
    timestamp: new Date(Date.now() - Math.random() * 86400000 * 30),
    status: statuses[Math.floor(Math.random() * statuses.length)],
  }));
}

export default OptimizedDashboard;
