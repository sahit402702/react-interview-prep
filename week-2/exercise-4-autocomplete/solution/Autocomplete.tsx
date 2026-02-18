import React, { useState, useEffect, useRef, useCallback } from 'react';
import './Autocomplete.css';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface AutocompleteProps<T> {
  /** Function that fetches suggestions based on query string */
  fetchSuggestions: (query: string, signal: AbortSignal) => Promise<T[]>;
  /** Callback when user selects an item */
  onSelect: (item: T) => void;
  /** Extract display label from item */
  getLabel: (item: T) => string;
  /** Custom render function for dropdown items */
  renderItem?: (item: T, query: string) => React.ReactNode;
  /** Input placeholder text */
  placeholder?: string;
  /** Debounce delay in milliseconds */
  debounceMs?: number;
  /** Minimum characters before fetching */
  minChars?: number;
}

// ============================================================================
// DEBOUNCE HOOK (inline for self-contained solution)
// ============================================================================

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

// ============================================================================
// HIGHLIGHT HELPER
// ============================================================================

/**
 * Highlights matching text within a string
 * Returns React elements with <mark> tags around matches
 */
function highlightMatch(text: string, query: string): React.ReactNode {
  if (!query.trim()) return text;

  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, index) =>
    regex.test(part) ? (
      <mark key={index} className="highlight">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

// ============================================================================
// MAIN AUTOCOMPLETE COMPONENT
// ============================================================================

/**
 * Production-ready Autocomplete component
 *
 * Features:
 * - Debounced API calls (configurable delay)
 * - Keyboard navigation (↑ ↓ Enter Escape)
 * - Request cancellation (AbortController)
 * - Click outside to close
 * - Loading, error, and empty states
 * - Text highlighting in results
 * - TypeScript generics for any data shape
 * - ARIA accessibility attributes
 *
 * @example
 * ```tsx
 * <Autocomplete
 *   fetchSuggestions={(q, signal) => fetch(`/api?q=${q}`, { signal }).then(r => r.json())}
 *   onSelect={(item) => console.log(item)}
 *   getLabel={(item) => item.name}
 *   placeholder="Search..."
 * />
 * ```
 */
function Autocomplete<T>({
  fetchSuggestions,
  onSelect,
  getLabel,
  renderItem,
  placeholder = 'Search...',
  debounceMs = 300,
  minChars = 1,
}: AutocompleteProps<T>) {
  // ==========================================================================
  // STATE
  // ==========================================================================

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<T[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  // ==========================================================================
  // REFS
  // ==========================================================================

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // ==========================================================================
  // DEBOUNCED QUERY
  // ==========================================================================

  const debouncedQuery = useDebounce(query, debounceMs);

  // ==========================================================================
  // FETCH RESULTS
  // ==========================================================================

  useEffect(() => {
    // Don't fetch if query is too short
    if (!debouncedQuery || debouncedQuery.length < minChars) {
      setResults([]);
      setIsOpen(false);
      setError(null);
      return;
    }

    // Create AbortController for request cancellation
    const controller = new AbortController();

    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        const data = await fetchSuggestions(debouncedQuery, controller.signal);

        // Only update if request wasn't aborted
        if (!controller.signal.aborted) {
          setResults(data);
          setIsOpen(data.length > 0);
          setSelectedIndex(-1);
          setLoading(false);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          if (err instanceof Error && err.name !== 'AbortError') {
            setError('Failed to fetch results. Please try again.');
            setResults([]);
            setLoading(false);
          }
        }
      }
    };

    fetchData();

    // Cleanup: Abort request when query changes or component unmounts
    return () => controller.abort();
  }, [debouncedQuery, minChars, fetchSuggestions]);

  // ==========================================================================
  // CLICK OUTSIDE HANDLER
  // ==========================================================================

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ==========================================================================
  // KEYBOARD NAVIGATION
  // ==========================================================================

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (!isOpen && e.key !== 'ArrowDown') return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev < results.length - 1 ? prev + 1 : 0
          );
          break;

        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev > 0 ? prev - 1 : results.length - 1
          );
          break;

        case 'Enter':
          e.preventDefault();
          if (selectedIndex >= 0 && selectedIndex < results.length) {
            handleSelect(results[selectedIndex]);
          }
          break;

        case 'Escape':
          e.preventDefault();
          setIsOpen(false);
          setSelectedIndex(-1);
          inputRef.current?.blur();
          break;
      }
    },
    [isOpen, results, selectedIndex]
  );

  // ==========================================================================
  // SCROLL SELECTED ITEM INTO VIEW
  // ==========================================================================

  useEffect(() => {
    if (selectedIndex >= 0 && listRef.current) {
      const selectedElement = listRef.current.children[
        selectedIndex
      ] as HTMLElement;
      if (selectedElement) {
        selectedElement.scrollIntoView({
          block: 'nearest',
          behavior: 'smooth',
        });
      }
    }
  }, [selectedIndex]);

  // ==========================================================================
  // HANDLERS
  // ==========================================================================

  const handleSelect = useCallback(
    (item: T) => {
      setQuery(getLabel(item));
      setIsOpen(false);
      setSelectedIndex(-1);
      onSelect(item);
    },
    [getLabel, onSelect]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    if (e.target.value.length >= minChars) {
      setIsOpen(true);
    }
  };

  const handleInputFocus = () => {
    if (results.length > 0 && query.length >= minChars) {
      setIsOpen(true);
    }
  };

  // ==========================================================================
  // RENDER
  // ==========================================================================

  return (
    <div ref={containerRef} className="autocomplete-container" role="combobox" aria-expanded={isOpen}>
      {/* Search Input */}
      <div className="autocomplete-input-wrapper">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={handleInputFocus}
          placeholder={placeholder}
          className="autocomplete-input"
          role="searchbox"
          aria-autocomplete="list"
          aria-controls="autocomplete-list"
          aria-activedescendant={
            selectedIndex >= 0 ? `autocomplete-item-${selectedIndex}` : undefined
          }
        />
        {loading && <span className="autocomplete-spinner" aria-label="Loading" />}
      </div>

      {/* Dropdown Results */}
      {isOpen && (
        <ul
          ref={listRef}
          id="autocomplete-list"
          className="autocomplete-dropdown"
          role="listbox"
        >
          {error ? (
            <li className="autocomplete-error">{error}</li>
          ) : results.length === 0 && !loading ? (
            <li className="autocomplete-empty">No results found</li>
          ) : (
            results.map((item, index) => (
              <li
                key={index}
                id={`autocomplete-item-${index}`}
                className={`autocomplete-item ${
                  index === selectedIndex ? 'selected' : ''
                }`}
                role="option"
                aria-selected={index === selectedIndex}
                onClick={() => handleSelect(item)}
                onMouseEnter={() => setSelectedIndex(index)}
              >
                {renderItem
                  ? renderItem(item, query)
                  : highlightMatch(getLabel(item), query)}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

export default Autocomplete;
