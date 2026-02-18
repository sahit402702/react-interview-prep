import { useState, useEffect, useRef } from 'react';

/**
 * useThrottle Hook
 * 
 * Limits how often a value can update. Unlike debounce which waits for silence,
 * throttle ensures updates happen at a maximum frequency.
 * 
 * @param value - The value to throttle
 * @param interval - The minimum time between updates in milliseconds
 * @returns The throttled value
 * 
 * @example
 * ```tsx
 * const [scrollY, setScrollY] = useState(0);
 * const throttledScrollY = useThrottle(scrollY, 200);
 * 
 * // Updates at most every 200ms, even if scroll events fire every 16ms
 * useEffect(() => {
 *   updateScrollIndicator(throttledScrollY);
 * }, [throttledScrollY]);
 * ```
 * 
 * Difference from debounce:
 * - Debounce: "Wait for user to stop, then update"
 * - Throttle: "Update at most every X milliseconds"
 * 
 * Use throttle for:
 * - Scroll handlers
 * - Window resize handlers
 * - Mouse move trackers
 * - Any high-frequency events where you want regular updates
 * 
 * Use debounce for:
 * - Search inputs
 * - Form auto-save
 * - Any event where you only care about the final value
 */
function useThrottle<T>(value: T, interval: number): T {
  const [throttledValue, setThrottledValue] = useState<T>(value);
  const lastExecuted = useRef<number>(Date.now());

  useEffect(() => {
    // Check if enough time has passed since last update
    const now = Date.now();
    const timeSinceLastExecution = now - lastExecuted.current;

    if (timeSinceLastExecution >= interval) {
      // Enough time has passed, update immediately
      setThrottledValue(value);
      lastExecuted.current = now;
    } else {
      // Not enough time, schedule update for later
      const timer = setTimeout(() => {
        setThrottledValue(value);
        lastExecuted.current = Date.now();
      }, interval - timeSinceLastExecution);

      return () => {
        clearTimeout(timer);
      };
    }
  }, [value, interval]);

  return throttledValue;
}

export default useThrottle;
