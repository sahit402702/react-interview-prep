import { useEffect, useRef } from 'react';

/**
 * usePrevious Hook
 * 
 * Returns the previous value of a variable from the last render.
 * Useful for comparing current vs previous values in effects.
 * 
 * @param value - The value to track
 * @returns The previous value (undefined on first render)
 * 
 * @example
 * ```tsx
 * const [count, setCount] = useState(0);
 * const previousCount = usePrevious(count);
 * 
 * useEffect(() => {
 *   if (previousCount !== undefined) {
 *     console.log(`Count changed from ${previousCount} to ${count}`);
 *   }
 * }, [count, previousCount]);
 * ```
 * 
 * Use cases:
 * - Animations (animate from previous to current value)
 * - Form validation (compare previous and current form state)
 * - Undo functionality
 * - Detecting specific state changes
 * - Analytics (track what changed)
 * 
 * How it works:
 * 1. On first render, returns undefined (no previous value exists)
 * 2. On subsequent renders, returns the value from previous render
 * 3. Uses useRef to store value without triggering re-renders
 * 4. useEffect runs AFTER render, so ref gets updated after value is returned
 * 
 * Key concept: useRef persists between renders without causing re-renders
 */
function usePrevious<T>(value: T): T | undefined {
  // Create a ref to store the previous value
  // useRef returns an object with a .current property
  const ref = useRef<T>();

  // After every render, update the ref with the current value
  // This effect runs AFTER the component renders, so:
  // 1. First, we return the old ref.current (previous value)
  // 2. Then, this effect updates ref.current for next render
  useEffect(() => {
    ref.current = value;
  }, [value]); // Run effect whenever value changes

  // Return the previous value (from before the effect ran)
  return ref.current;
}

export default usePrevious;
