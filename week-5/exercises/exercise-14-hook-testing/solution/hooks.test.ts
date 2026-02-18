import { renderHook, act, waitFor } from '@testing-library/react';

// ------------------------------------------------------------------
// NOTE: Replace these imports with your actual hook paths
// import useDebounce from '../../week-1/exercise-2-custom-hooks/solution/useDebounce';
// import useToggle from '../../week-1/exercise-2-custom-hooks/solution/useToggle';
// import useFetch from '../../week-1/exercise-2-custom-hooks/solution/useFetch';
// import useLocalStorage from '../../week-1/exercise-2-custom-hooks/solution/useLocalStorage';
// import usePrevious from '../../week-1/exercise-2-custom-hooks/solution/usePrevious';
// ------------------------------------------------------------------

// ==================================================================
// useDebounce Tests
// ==================================================================

describe('useDebounce', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('returns initial value immediately', () => {
    const { result } = renderHook(() => useDebounce('hello', 500));
    expect(result.current).toBe('hello');
  });

  it('does not update value before delay', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'hello', delay: 500 } }
    );

    rerender({ value: 'world', delay: 500 });

    // Only 200ms passed — value should NOT update
    act(() => jest.advanceTimersByTime(200));
    expect(result.current).toBe('hello');
  });

  it('updates value after delay', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'hello', delay: 500 } }
    );

    rerender({ value: 'world', delay: 500 });
    act(() => jest.advanceTimersByTime(500));

    expect(result.current).toBe('world');
  });

  it('resets timer on rapid changes — only last value wins', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, 300),
      { initialProps: { value: 'a' } }
    );

    // Type rapidly: a → ab → abc
    rerender({ value: 'ab' });
    act(() => jest.advanceTimersByTime(100));

    rerender({ value: 'abc' });
    act(() => jest.advanceTimersByTime(100));

    rerender({ value: 'abcd' });
    act(() => jest.advanceTimersByTime(100));

    // 300ms haven't passed since last change
    expect(result.current).toBe('a');

    // Now wait for full delay after last change
    act(() => jest.advanceTimersByTime(300));
    expect(result.current).toBe('abcd');
  });

  it('cleans up timer on unmount', () => {
    const { result, unmount, rerender } = renderHook(
      ({ value }) => useDebounce(value, 300),
      { initialProps: { value: 'hello' } }
    );

    rerender({ value: 'world' });
    unmount();

    // Advancing time after unmount should not cause errors
    act(() => jest.advanceTimersByTime(300));
    // No assertion needed — just verifying no error is thrown
  });

  it('handles delay change', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'hello', delay: 500 } }
    );

    rerender({ value: 'world', delay: 1000 });
    act(() => jest.advanceTimersByTime(500));

    // Should still be 'hello' because delay is now 1000ms
    expect(result.current).toBe('hello');

    act(() => jest.advanceTimersByTime(500));
    expect(result.current).toBe('world');
  });
});

// ==================================================================
// useToggle Tests
// ==================================================================

describe('useToggle', () => {
  it('defaults to false', () => {
    const { result } = renderHook(() => useToggle());
    expect(result.current[0]).toBe(false);
  });

  it('accepts initial value', () => {
    const { result } = renderHook(() => useToggle(true));
    expect(result.current[0]).toBe(true);
  });

  it('toggles from false to true', () => {
    const { result } = renderHook(() => useToggle(false));

    act(() => result.current[1]());
    expect(result.current[0]).toBe(true);
  });

  it('toggles from true to false', () => {
    const { result } = renderHook(() => useToggle(true));

    act(() => result.current[1]());
    expect(result.current[0]).toBe(false);
  });

  it('toggles multiple times', () => {
    const { result } = renderHook(() => useToggle(false));

    act(() => result.current[1]());
    expect(result.current[0]).toBe(true);

    act(() => result.current[1]());
    expect(result.current[0]).toBe(false);

    act(() => result.current[1]());
    expect(result.current[0]).toBe(true);
  });

  it('toggle function is referentially stable', () => {
    const { result, rerender } = renderHook(() => useToggle());
    const firstToggleFn = result.current[1];

    rerender();
    expect(result.current[1]).toBe(firstToggleFn);

    act(() => result.current[1]());
    expect(result.current[1]).toBe(firstToggleFn);
  });
});

// ==================================================================
// useFetch Tests
// ==================================================================

describe('useFetch', () => {
  const mockData = { id: 1, name: 'Test User', balance: 1500 };

  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('starts in loading state', () => {
    (global.fetch as jest.Mock).mockImplementation(() => new Promise(() => {}));

    const { result } = renderHook(() => useFetch<typeof mockData>('/api/user'));
    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('returns data on successful fetch', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockData),
    });

    const { result } = renderHook(() => useFetch<typeof mockData>('/api/user'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toEqual(mockData);
    expect(result.current.error).toBeNull();
  });

  it('returns error on HTTP error', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 404,
      statusText: 'Not Found',
    });

    const { result } = renderHook(() => useFetch('/api/missing'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBeTruthy();
    expect(result.current.data).toBeNull();
  });

  it('returns error on network failure', async () => {
    (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useFetch('/api/down'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBeTruthy();
    expect(result.current.data).toBeNull();
  });

  it('refetches when URL changes', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockData),
    });

    const { result, rerender } = renderHook(
      ({ url }) => useFetch(url),
      { initialProps: { url: '/api/user/1' } }
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Change URL
    rerender({ url: '/api/user/2' });

    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(global.fetch).toHaveBeenLastCalledWith(
      '/api/user/2',
      expect.any(Object)
    );
  });

  it('aborts request on unmount', async () => {
    const abortSpy = jest.fn();
    global.AbortController = jest.fn().mockImplementation(() => ({
      signal: { aborted: false },
      abort: abortSpy,
    }));

    (global.fetch as jest.Mock).mockImplementation(() => new Promise(() => {}));

    const { unmount } = renderHook(() => useFetch('/api/slow'));

    unmount();
    expect(abortSpy).toHaveBeenCalled();
  });
});

// ==================================================================
// useLocalStorage Tests
// ==================================================================

describe('useLocalStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns initial value when key does not exist', () => {
    const { result } = renderHook(() =>
      useLocalStorage('theme', 'light')
    );

    expect(result.current[0]).toBe('light');
  });

  it('returns stored value when key exists', () => {
    localStorage.setItem('theme', JSON.stringify('dark'));

    const { result } = renderHook(() =>
      useLocalStorage('theme', 'light')
    );

    expect(result.current[0]).toBe('dark');
  });

  it('updates localStorage when setter is called', () => {
    const { result } = renderHook(() =>
      useLocalStorage('count', 0)
    );

    act(() => result.current[1](42));

    expect(result.current[0]).toBe(42);
    expect(JSON.parse(localStorage.getItem('count')!)).toBe(42);
  });

  it('supports functional updates', () => {
    const { result } = renderHook(() =>
      useLocalStorage('count', 10)
    );

    act(() => result.current[1]((prev: number) => prev + 5));

    expect(result.current[0]).toBe(15);
  });

  it('handles complex objects', () => {
    const initialSettings = { theme: 'dark', fontSize: 14 };

    const { result } = renderHook(() =>
      useLocalStorage('settings', initialSettings)
    );

    act(() =>
      result.current[1]({ ...result.current[0], fontSize: 16 })
    );

    expect(result.current[0]).toEqual({ theme: 'dark', fontSize: 16 });
    expect(JSON.parse(localStorage.getItem('settings')!)).toEqual({
      theme: 'dark',
      fontSize: 16,
    });
  });

  it('handles corrupted localStorage gracefully', () => {
    localStorage.setItem('broken', 'not valid json{{{');

    const { result } = renderHook(() =>
      useLocalStorage('broken', 'default')
    );

    // Should fall back to initial value
    expect(result.current[0]).toBe('default');
  });
});

// ==================================================================
// usePrevious Tests
// ==================================================================

describe('usePrevious', () => {
  it('returns undefined on first render', () => {
    const { result } = renderHook(() => usePrevious(1));
    expect(result.current).toBeUndefined();
  });

  it('returns previous value after update', () => {
    const { result, rerender } = renderHook(
      ({ value }) => usePrevious(value),
      { initialProps: { value: 1 } }
    );

    rerender({ value: 2 });
    expect(result.current).toBe(1);

    rerender({ value: 3 });
    expect(result.current).toBe(2);
  });

  it('tracks reference types', () => {
    const obj1 = { a: 1 };
    const obj2 = { a: 2 };

    const { result, rerender } = renderHook(
      ({ value }) => usePrevious(value),
      { initialProps: { value: obj1 } }
    );

    rerender({ value: obj2 });
    expect(result.current).toBe(obj1);
  });
});
