import { useState, useCallback } from 'react';

/**
 * useToggle Hook
 * 
 * Simplifies boolean state toggling with a clean API.
 * Common pattern extracted into a reusable hook.
 * 
 * @param initialValue - Initial boolean value (default: false)
 * @returns Tuple of [value, toggle function]
 * 
 * @example
 * ```tsx
 * const [isOpen, toggleOpen] = useToggle(false);
 * 
 * return (
 *   <>
 *     <button onClick={toggleOpen}>
 *       {isOpen ? 'Close' : 'Open'}
 *     </button>
 *     {isOpen && <Modal />}
 *   </>
 * );
 * ```
 * 
 * Use cases:
 * - Modals (open/close)
 * - Dropdowns (show/hide)
 * - Dark mode toggle
 * - Sidebar visibility
 * - Any on/off state
 * 
 * Why use this instead of useState?
 * - Cleaner API (no need to write setIsOpen(!isOpen))
 * - Prevents mistakes (using outdated state in callbacks)
 * - Self-documenting code (toggle is more semantic than setState)
 * - Memoized toggle function (won't cause unnecessary re-renders)
 */
function useToggle(initialValue: boolean = false): [boolean, () => void] {
  const [value, setValue] = useState(initialValue);

  /**
   * Toggle function using useCallback for memoization
   * Uses functional update to ensure we always toggle the current state
   */
  const toggle = useCallback(() => {
    setValue((prev) => !prev);
  }, []); // Empty deps: toggle function never changes

  return [value, toggle];
}

export default useToggle;
