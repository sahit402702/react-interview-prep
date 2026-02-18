import { useState, useEffect } from 'react';

/**
 * useDebounce Hook
 * 
 * Delays updating a value until after a specified time has passed since the last change.
 * Useful for search inputs, resize handlers, and any rapid value changes.
 * 
 * @param value - The value to debounce
 * @param delay - The delay in milliseconds
 * @returns The debounced value
 * 
 * @example
 * ```tsx
 * const [search, setSearch] = useState('');
 * const debouncedSearch = useDebounce(search, 500);
 * 
 * useEffect(() => {
 *   // Only makes API call 500ms after user stops typing
 *   fetchResults(debouncedSearch);
 * }, [debouncedSearch]);
 * ```
 * 
 * How it works:
 * 1. User types "hello" quickly
 * 2. Each keystroke resets the timer
 * 3. Only after 500ms of no typing, the debounced value updates
 * 4. This prevents unnecessary API calls on every keystroke
 * 
 * Key features:
 * - Generic type support
 * - Automatic cleanup of timers
 * - Prevents memory leaks
 * - Type-safe
 */
function useDebounce<T>(value: T, delay: number): T {
  // State to store the debounced value
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    // Set up a timer to update the debounced value after the delay
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Cleanup function: Clear the timer if value changes before delay expires
    // This is CRITICAL - without it, you'll have memory leaks and incorrect behavior
    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]); // Re-run effect when value or delay changes

  return debouncedValue;
}

export default useDebounce;
