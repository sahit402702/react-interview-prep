import { useState, useEffect, useRef, useMemo } from 'react';

// ============================================================================
// TYPES
// ============================================================================

interface VirtualListProps<T> {
  /** All items (can be thousands) */
  items: T[];
  /** Fixed height of each item in pixels */
  itemHeight: number;
  /** Height of the scrollable container in pixels */
  containerHeight: number;
  /** Number of extra items to render above/below viewport (default: 5) */
  overscan?: number;
  /** Render function for each item */
  renderItem: (item: T, index: number) => React.ReactNode;
}

// ============================================================================
// HOOK: useVirtualList
// ============================================================================

/**
 * Custom hook that calculates which items should be rendered
 * based on the current scroll position.
 *
 * How it works:
 * 1. Listen to scroll events on the container
 * 2. Calculate the visible range based on scrollTop and containerHeight
 * 3. Add overscan items above and below for smooth scrolling
 * 4. Return only the visible slice + positioning info
 */
function useVirtualList<T>(
  items: T[],
  containerHeight: number,
  itemHeight: number,
  overscan: number = 5
) {
  const [scrollTop, setScrollTop] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Calculate visible range
  const { visibleItems, totalHeight, offsetY, startIndex } = useMemo(() => {
    const start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const visibleCount = Math.ceil(containerHeight / itemHeight);
    const end = Math.min(items.length, start + visibleCount + 2 * overscan);

    return {
      visibleItems: items.slice(start, end),
      totalHeight: items.length * itemHeight,
      offsetY: start * itemHeight,
      startIndex: start,
    };
  }, [items, scrollTop, containerHeight, itemHeight, overscan]);

  // Scroll handler
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      setScrollTop(container.scrollTop);
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  return { containerRef, visibleItems, totalHeight, offsetY, startIndex };
}

// ============================================================================
// COMPONENT: VirtualList
// ============================================================================

/**
 * VirtualList — Renders only the items visible in the viewport.
 *
 * Performance: For 10,000 items with itemHeight=50 and containerHeight=500,
 * only ~10-20 DOM nodes are rendered at any time.
 *
 * Architecture:
 * ┌─── Container (overflow: auto, fixed height) ──────┐
 * │ ┌─── Inner (height: totalHeight) ────────────────┐ │  ← Creates scrollbar
 * │ │                                                 │ │
 * │ │ ┌─── Offset Wrapper (transform: translateY) ──┐│ │  ← Positions visible items
 * │ │ │  Visible Item 1                              ││ │
 * │ │ │  Visible Item 2                              ││ │
 * │ │ │  Visible Item 3                              ││ │
 * │ │ │  ...                                         ││ │
 * │ │ └──────────────────────────────────────────────┘│ │
 * │ │                                                 │ │
 * │ └─────────────────────────────────────────────────┘ │
 * └─────────────────────────────────────────────────────┘
 */
function VirtualList<T>({
  items,
  itemHeight,
  containerHeight,
  overscan = 5,
  renderItem,
}: VirtualListProps<T>) {
  const { containerRef, visibleItems, totalHeight, offsetY, startIndex } =
    useVirtualList(items, containerHeight, itemHeight, overscan);

  return (
    <div
      ref={containerRef}
      style={{
        height: containerHeight,
        overflow: 'auto',
        position: 'relative',
        border: '1px solid #e5e7eb',
        borderRadius: '8px',
      }}
    >
      {/* Inner container — sets total scrollable height */}
      <div style={{ height: totalHeight, position: 'relative' }}>
        {/* Offset wrapper — positions visible items */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            transform: `translateY(${offsetY}px)`,
          }}
        >
          {visibleItems.map((item, index) => (
            <div
              key={startIndex + index}
              style={{ height: itemHeight, boxSizing: 'border-box' }}
            >
              {renderItem(item, startIndex + index)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export { useVirtualList };
export default VirtualList;
