import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// ------------------------------------------------------------------
// Replace with actual import:
// import Autocomplete from '../../week-2/exercise-4-autocomplete/solution/Autocomplete';
// ------------------------------------------------------------------

// ------------------------------------------------------------------
// Test Setup
// ------------------------------------------------------------------

interface City {
  id: number;
  name: string;
  country: string;
}

const mockCities: City[] = [
  { id: 1, name: 'London', country: 'UK' },
  { id: 2, name: 'Liverpool', country: 'UK' },
  { id: 3, name: 'Los Angeles', country: 'US' },
  { id: 4, name: 'Paris', country: 'FR' },
  { id: 5, name: 'Berlin', country: 'DE' },
];

const mockFetchSuggestions = jest.fn();
const mockOnSelect = jest.fn();

const defaultProps = {
  fetchSuggestions: mockFetchSuggestions,
  onSelect: mockOnSelect,
  getLabel: (city: City) => city.name,
  placeholder: 'Search cities...',
  debounceMs: 0, // Disable debounce in tests for simplicity
  minChars: 1,
};

function renderAutocomplete(overrides = {}) {
  return render(<Autocomplete {...defaultProps} {...overrides} />);
}

// ------------------------------------------------------------------
// Tests
// ------------------------------------------------------------------

describe('Autocomplete', () => {
  beforeEach(() => {
    mockFetchSuggestions.mockReset();
    mockOnSelect.mockReset();
  });

  // ==================================================================
  // TIER 1: Basic Rendering
  // ==================================================================

  describe('Rendering', () => {
    it('renders input with placeholder', () => {
      renderAutocomplete();
      expect(screen.getByPlaceholderText('Search cities...')).toBeInTheDocument();
    });

    it('no dropdown visible initially', () => {
      renderAutocomplete();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('input has correct ARIA attributes', () => {
      renderAutocomplete();
      const input = screen.getByPlaceholderText('Search cities...');

      expect(input).toHaveAttribute('role', 'combobox');
      expect(input).toHaveAttribute('aria-autocomplete', 'list');
      expect(input).toHaveAttribute('aria-expanded', 'false');
    });
  });

  // ==================================================================
  // TIER 2: API Integration
  // ==================================================================

  describe('API Integration', () => {
    it('calls fetchSuggestions when user types', async () => {
      const user = userEvent.setup();
      mockFetchSuggestions.mockResolvedValue(
        mockCities.filter((c) => c.name.startsWith('L'))
      );

      renderAutocomplete();
      await user.type(screen.getByPlaceholderText('Search cities...'), 'L');

      expect(mockFetchSuggestions).toHaveBeenCalledWith('L');
    });

    it('displays results from API', async () => {
      const user = userEvent.setup();
      mockFetchSuggestions.mockResolvedValue([
        { id: 1, name: 'London', country: 'UK' },
        { id: 2, name: 'Liverpool', country: 'UK' },
      ]);

      renderAutocomplete();
      await user.type(screen.getByPlaceholderText('Search cities...'), 'L');

      expect(await screen.findByText('London')).toBeInTheDocument();
      expect(screen.getByText('Liverpool')).toBeInTheDocument();
    });

    it('shows "no results" when API returns empty', async () => {
      const user = userEvent.setup();
      mockFetchSuggestions.mockResolvedValue([]);

      renderAutocomplete();
      await user.type(screen.getByPlaceholderText('Search cities...'), 'xyz');

      expect(await screen.findByText(/no results/i)).toBeInTheDocument();
    });

    it('shows error state on API failure', async () => {
      const user = userEvent.setup();
      mockFetchSuggestions.mockRejectedValue(new Error('Network error'));

      renderAutocomplete();
      await user.type(screen.getByPlaceholderText('Search cities...'), 'L');

      await waitFor(() => {
        expect(screen.getByText(/error/i)).toBeInTheDocument();
      });
    });

    it('does not fetch when input is below minChars', async () => {
      const user = userEvent.setup();
      renderAutocomplete({ minChars: 3 });

      await user.type(screen.getByPlaceholderText('Search cities...'), 'Lo');

      expect(mockFetchSuggestions).not.toHaveBeenCalled();
    });
  });

  // ==================================================================
  // TIER 3: Debounce Behavior
  // ==================================================================

  describe('Debounce', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('debounces API calls', async () => {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      mockFetchSuggestions.mockResolvedValue([]);

      renderAutocomplete({ debounceMs: 300 });

      const input = screen.getByPlaceholderText('Search cities...');
      await user.type(input, 'Lon');

      // Should not call API immediately for each keystroke
      // (may be called once for 'L' after debounce, but not 3 times instantly)
      const callCount = mockFetchSuggestions.mock.calls.length;

      act(() => jest.advanceTimersByTime(300));

      await waitFor(() => {
        // After debounce, should have called with final value
        expect(mockFetchSuggestions).toHaveBeenLastCalledWith('Lon');
      });
    });

    it('cancels pending debounce on new input', async () => {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      mockFetchSuggestions.mockResolvedValue([]);

      renderAutocomplete({ debounceMs: 300 });

      await user.type(screen.getByPlaceholderText('Search cities...'), 'L');
      act(() => jest.advanceTimersByTime(100));

      await user.type(screen.getByPlaceholderText('Search cities...'), 'o');
      act(() => jest.advanceTimersByTime(100));

      await user.type(screen.getByPlaceholderText('Search cities...'), 'n');
      act(() => jest.advanceTimersByTime(300));

      await waitFor(() => {
        // Should only call with the final concatenated value
        const lastCall =
          mockFetchSuggestions.mock.calls[
            mockFetchSuggestions.mock.calls.length - 1
          ];
        expect(lastCall[0]).toContain('Lon');
      });
    });
  });

  // ==================================================================
  // TIER 4: User Interactions
  // ==================================================================

  describe('Selection', () => {
    it('calls onSelect when clicking a result', async () => {
      const user = userEvent.setup();
      const london = { id: 1, name: 'London', country: 'UK' };
      mockFetchSuggestions.mockResolvedValue([london]);

      renderAutocomplete();
      await user.type(screen.getByPlaceholderText('Search cities...'), 'L');

      await screen.findByText('London');
      await user.click(screen.getByText('London'));

      expect(mockOnSelect).toHaveBeenCalledWith(london);
    });

    it('closes dropdown after selection', async () => {
      const user = userEvent.setup();
      mockFetchSuggestions.mockResolvedValue([
        { id: 1, name: 'London', country: 'UK' },
      ]);

      renderAutocomplete();
      await user.type(screen.getByPlaceholderText('Search cities...'), 'L');
      await screen.findByText('London');
      await user.click(screen.getByText('London'));

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('fills input with selected value', async () => {
      const user = userEvent.setup();
      mockFetchSuggestions.mockResolvedValue([
        { id: 1, name: 'London', country: 'UK' },
      ]);

      renderAutocomplete();
      const input = screen.getByPlaceholderText('Search cities...');
      await user.type(input, 'L');
      await screen.findByText('London');
      await user.click(screen.getByText('London'));

      expect(input).toHaveValue('London');
    });

    it('closes dropdown on Escape', async () => {
      const user = userEvent.setup();
      mockFetchSuggestions.mockResolvedValue([
        { id: 1, name: 'London', country: 'UK' },
      ]);

      renderAutocomplete();
      await user.type(screen.getByPlaceholderText('Search cities...'), 'L');
      await screen.findByText('London');

      await user.keyboard('{Escape}');

      expect(screen.queryByText('London')).not.toBeInTheDocument();
    });

    it('closes dropdown when clicking outside', async () => {
      const user = userEvent.setup();
      mockFetchSuggestions.mockResolvedValue([
        { id: 1, name: 'London', country: 'UK' },
      ]);

      renderAutocomplete();
      await user.type(screen.getByPlaceholderText('Search cities...'), 'L');
      await screen.findByText('London');

      await user.click(document.body);

      await waitFor(() => {
        expect(screen.queryByText('London')).not.toBeInTheDocument();
      });
    });
  });

  // ==================================================================
  // TIER 5: Keyboard Navigation
  // ==================================================================

  describe('Keyboard Navigation', () => {
    beforeEach(() => {
      mockFetchSuggestions.mockResolvedValue([
        { id: 1, name: 'London', country: 'UK' },
        { id: 2, name: 'Liverpool', country: 'UK' },
        { id: 3, name: 'Los Angeles', country: 'US' },
      ]);
    });

    it('ArrowDown highlights first item', async () => {
      const user = userEvent.setup();
      renderAutocomplete();

      await user.type(screen.getByPlaceholderText('Search cities...'), 'L');
      await screen.findByText('London');

      await user.keyboard('{ArrowDown}');

      const firstItem = screen.getByText('London').closest('li');
      expect(firstItem).toHaveClass('highlighted');
    });

    it('ArrowDown moves highlight down', async () => {
      const user = userEvent.setup();
      renderAutocomplete();

      await user.type(screen.getByPlaceholderText('Search cities...'), 'L');
      await screen.findByText('London');

      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');

      const secondItem = screen.getByText('Liverpool').closest('li');
      expect(secondItem).toHaveClass('highlighted');
    });

    it('ArrowUp moves highlight up', async () => {
      const user = userEvent.setup();
      renderAutocomplete();

      await user.type(screen.getByPlaceholderText('Search cities...'), 'L');
      await screen.findByText('London');

      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowUp}');

      const firstItem = screen.getByText('London').closest('li');
      expect(firstItem).toHaveClass('highlighted');
    });

    it('Enter selects highlighted item', async () => {
      const user = userEvent.setup();
      renderAutocomplete();

      await user.type(screen.getByPlaceholderText('Search cities...'), 'L');
      await screen.findByText('London');

      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      expect(mockOnSelect).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Liverpool' })
      );
    });

    it('highlight wraps from bottom to top', async () => {
      const user = userEvent.setup();
      renderAutocomplete();

      await user.type(screen.getByPlaceholderText('Search cities...'), 'L');
      await screen.findByText('London');

      // Move past all 3 items
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}'); // Should wrap to first

      const firstItem = screen.getByText('London').closest('li');
      expect(firstItem).toHaveClass('highlighted');
    });

    it('updates aria-activedescendant on navigation', async () => {
      const user = userEvent.setup();
      renderAutocomplete();

      const input = screen.getByPlaceholderText('Search cities...');
      await user.type(input, 'L');
      await screen.findByText('London');

      await user.keyboard('{ArrowDown}');

      expect(input).toHaveAttribute('aria-activedescendant');
    });
  });

  // ==================================================================
  // TIER 6: Edge Cases
  // ==================================================================

  describe('Edge Cases', () => {
    it('handles rapid type then clear', async () => {
      const user = userEvent.setup();
      mockFetchSuggestions.mockResolvedValue([]);

      renderAutocomplete();
      const input = screen.getByPlaceholderText('Search cities...');

      await user.type(input, 'London');
      await user.clear(input);

      // Dropdown should be closed
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('handles API returning while typing continues', async () => {
      const user = userEvent.setup();

      // First call returns slowly
      mockFetchSuggestions
        .mockImplementationOnce(
          () =>
            new Promise((resolve) =>
              setTimeout(() => resolve([{ id: 1, name: 'London', country: 'UK' }]), 500)
            )
        )
        // Second call returns fast
        .mockResolvedValueOnce([{ id: 4, name: 'Paris', country: 'FR' }]);

      renderAutocomplete();
      await user.type(screen.getByPlaceholderText('Search cities...'), 'L');

      // Clear and type new query before first resolves
      await user.clear(screen.getByPlaceholderText('Search cities...'));
      await user.type(screen.getByPlaceholderText('Search cities...'), 'P');

      // Should show Paris, not London (stale result)
      await waitFor(() => {
        expect(screen.queryByText('London')).not.toBeInTheDocument();
      });
    });

    it('input updates aria-expanded based on dropdown visibility', async () => {
      const user = userEvent.setup();
      mockFetchSuggestions.mockResolvedValue([
        { id: 1, name: 'London', country: 'UK' },
      ]);

      renderAutocomplete();
      const input = screen.getByPlaceholderText('Search cities...');

      expect(input).toHaveAttribute('aria-expanded', 'false');

      await user.type(input, 'L');
      await screen.findByText('London');

      expect(input).toHaveAttribute('aria-expanded', 'true');
    });
  });
});
