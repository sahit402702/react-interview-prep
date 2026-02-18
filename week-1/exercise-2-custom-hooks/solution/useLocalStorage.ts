import { useState, useEffect } from 'react';

/**
 * useLocalStorage Hook
 * 
 * Syncs React state with localStorage. Automatically persists state changes
 * and retrieves initial value from localStorage if available.
 * 
 * @param key - The localStorage key
 * @param initialValue - The initial value if key doesn't exist in localStorage
 * @returns Tuple of [value, setValue] similar to useState
 * 
 * @example
 * ```tsx
 * const [theme, setTheme] = useLocalStorage('theme', 'light');
 * 
 * // Automatically persists to localStorage
 * setTheme('dark');
 * 
 * // Value persists across page refreshes
 * ```
 * 
 * Features:
 * - Automatic JSON serialization/deserialization
 * - Type-safe with generics
 * - Error handling for private browsing mode
 * - Syncs with localStorage across tabs/windows
 * - SSR-safe (won't break in Node.js environment)
 * 
 * Use cases:
 * - User preferences (theme, language)
 * - Form draft saving
 * - Shopping cart persistence
 * - Authentication tokens (use secure httpOnly cookies in production!)
 * - UI state (sidebar open/closed)
 */
function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void] {
  /**
   * Initialize state with value from localStorage or initialValue
   * Wrapped in function to only run once on mount
   */
  const [storedValue, setStoredValue] = useState<T>(() => {
    // SSR safety: Check if window exists
    if (typeof window === 'undefined') {
      return initialValue;
    }

    try {
      // Get from localStorage by key
      const item = window.localStorage.getItem(key);
      
      // Parse stored json or return initialValue
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      // If error (e.g., private browsing mode), return initialValue
      console.error(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  /**
   * Return a wrapped version of useState's setter function that
   * persists the new value to localStorage.
   */
  const setValue = (value: T | ((prev: T) => T)) => {
    try {
      // Allow value to be a function (same API as useState)
      const valueToStore =
        value instanceof Function ? value(storedValue) : value;
      
      // Save state
      setStoredValue(valueToStore);
      
      // Save to localStorage
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }
    } catch (error) {
      // Handle write errors (e.g., quota exceeded)
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  };

  /**
   * Optional: Sync state when localStorage changes in another tab/window
   * This enables cross-tab communication
   */
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === key && e.newValue) {
        try {
          setStoredValue(JSON.parse(e.newValue));
        } catch (error) {
          console.error(`Error parsing localStorage change for "${key}":`, error);
        }
      }
    };

    // Listen for changes in other tabs
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [key]);

  return [storedValue, setValue];
}

export default useLocalStorage;
