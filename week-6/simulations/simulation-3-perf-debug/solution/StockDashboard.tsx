import React, { useState, useMemo, useCallback } from 'react';

// ------------------------------------------------------------------
// Types
// ------------------------------------------------------------------

interface Stock {
  id: number;
  symbol: string;
  name: string;
  price: number;
  change: number;
  volume: number;
}

interface StockCardProps {
  stock: Stock;
  onSelect: (stock: Stock) => void;
  isSelected: boolean;
}

// ------------------------------------------------------------------
// Optimized StockCard — wrapped in React.memo
// ------------------------------------------------------------------

const StockCard = React.memo<StockCardProps>(
  ({ stock, onSelect, isSelected }) => {
    // ✅ This log should only fire when this specific card's data changes
    console.log(`Rendering StockCard: ${stock.symbol}`);

    return (
      <div
        role="row"
        className={`stock-card ${isSelected ? 'selected' : ''}`}
        onClick={() => onSelect(stock)}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '12px 16px',
          borderBottom: '1px solid #eee',
          cursor: 'pointer',
          backgroundColor: isSelected ? '#f0f7ff' : 'transparent',
        }}
      >
        <div>
          <strong>{stock.symbol}</strong>
          <span style={{ marginLeft: 8, color: '#666' }}>{stock.name}</span>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span>{formattedPrice(stock.price)}</span>
          <span
            style={{
              marginLeft: 12,
              color: stock.change >= 0 ? '#16a34a' : '#dc2626',
            }}
          >
            {stock.change >= 0 ? '+' : ''}
            {stock.change.toFixed(2)}%
          </span>
        </div>
      </div>
    );
  }
);

StockCard.displayName = 'StockCard';

// ------------------------------------------------------------------
// Memoized price formatter — created once, reused across renders
// ------------------------------------------------------------------

const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
});

function formattedPrice(price: number): string {
  return priceFormatter.format(price);
}

// ------------------------------------------------------------------
// StockDetail — Separated to avoid re-renders from parent filter changes
// ------------------------------------------------------------------

const StockDetail = React.memo<{ stock: Stock | null }>(({ stock }) => {
  if (!stock) {
    return (
      <div style={{ padding: 24, color: '#999' }}>
        Select a stock to view details
      </div>
    );
  }

  return (
    <div
      style={{
        padding: 24,
        borderTop: '2px solid #e5e7eb',
        marginTop: 16,
      }}
    >
      <h2 style={{ margin: 0 }}>
        {stock.symbol} — {stock.name}
      </h2>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 16 }}>
        <div>
          <div style={{ color: '#666', fontSize: 14 }}>Price</div>
          <div style={{ fontSize: 24, fontWeight: 'bold' }}>
            {formattedPrice(stock.price)}
          </div>
        </div>
        <div>
          <div style={{ color: '#666', fontSize: 14 }}>Change</div>
          <div
            style={{
              fontSize: 24,
              fontWeight: 'bold',
              color: stock.change >= 0 ? '#16a34a' : '#dc2626',
            }}
          >
            {stock.change >= 0 ? '+' : ''}
            {stock.change.toFixed(2)}%
          </div>
        </div>
        <div>
          <div style={{ color: '#666', fontSize: 14 }}>Volume</div>
          <div style={{ fontSize: 24, fontWeight: 'bold' }}>
            {stock.volume.toLocaleString()}
          </div>
        </div>
      </div>
    </div>
  );
});

StockDetail.displayName = 'StockDetail';

// ------------------------------------------------------------------
// Main Dashboard — Optimized
// ------------------------------------------------------------------

export default function StockDashboard({ stocks }: { stocks: Stock[] }) {
  const [filter, setFilter] = useState('');
  const [selectedStock, setSelectedStock] = useState<Stock | null>(null);

  // ✅ Fix 1: Memoize filtered list
  const filteredStocks = useMemo(
    () =>
      stocks.filter((s) =>
        s.name.toLowerCase().includes(filter.toLowerCase()) ||
        s.symbol.toLowerCase().includes(filter.toLowerCase())
      ),
    [stocks, filter]
  );

  // ✅ Fix 2: Stable callback reference
  const handleSelectStock = useCallback((stock: Stock) => {
    setSelectedStock(stock);
  }, []);

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 800, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, marginBottom: 16 }}>Stock Dashboard</h1>

      {/* Search Filter */}
      <input
        type="text"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Filter stocks..."
        aria-label="Filter stocks"
        style={{
          width: '100%',
          padding: '10px 14px',
          fontSize: 16,
          border: '1px solid #d1d5db',
          borderRadius: 8,
          marginBottom: 16,
          boxSizing: 'border-box',
        }}
      />

      {/* Results Count */}
      <div style={{ color: '#666', marginBottom: 8, fontSize: 14 }}>
        Showing {filteredStocks.length} of {stocks.length} stocks
      </div>

      {/* Stock List */}
      <div
        role="table"
        style={{
          border: '1px solid #e5e7eb',
          borderRadius: 8,
          overflow: 'hidden',
        }}
      >
        {filteredStocks.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center', color: '#999' }}>
            No stocks match your filter
          </div>
        ) : (
          filteredStocks.map((stock) => (
            <StockCard
              key={stock.id}
              stock={stock}
              onSelect={handleSelectStock}
              isSelected={selectedStock?.id === stock.id}
            />
          ))
        )}
      </div>

      {/* Stock Detail */}
      <StockDetail stock={selectedStock} />
    </div>
  );
}

/*
 * PERFORMANCE FIXES SUMMARY:
 *
 * 1. useMemo for filteredStocks
 *    WHY: Filtering 10K stocks on every keystroke is expensive.
 *    useMemo only re-runs when `stocks` or `filter` changes.
 *
 * 2. useCallback for handleSelectStock
 *    WHY: Without it, a new function is created each render,
 *    causing every StockCard to re-render (even with React.memo)
 *    because their `onSelect` prop changed.
 *
 * 3. Memoized Intl.NumberFormat (module-level)
 *    WHY: Creating a new Intl.NumberFormat per render is expensive.
 *    The formatter never changes, so create it once at module level.
 *
 * 4. React.memo on StockCard
 *    WHY: Each card should only re-render when its props change.
 *    Without memo, ALL cards re-render when parent state changes.
 *
 * 5. React.memo on StockDetail
 *    WHY: Detail only needs to re-render when selectedStock changes,
 *    not when the filter input changes.
 */
