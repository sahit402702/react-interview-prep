import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// ------------------------------------------------------------------
// Types — mirrors DataTable component types
// ------------------------------------------------------------------

interface Column<T> {
  key: keyof T;
  title: string;
  sortable?: boolean;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface TestUser {
  id: number;
  name: string;
  email: string;
  age: number;
  department: string;
}

// ------------------------------------------------------------------
// Test Data
// ------------------------------------------------------------------

const testUsers: TestUser[] = [
  { id: 1, name: 'Alice Johnson', email: 'alice@test.com', age: 30, department: 'Engineering' },
  { id: 2, name: 'Bob Smith', email: 'bob@test.com', age: 25, department: 'Design' },
  { id: 3, name: 'Charlie Brown', email: 'charlie@test.com', age: 35, department: 'Engineering' },
  { id: 4, name: 'Diana Prince', email: 'diana@test.com', age: 28, department: 'Product' },
  { id: 5, name: 'Edward Norton', email: 'edward@test.com', age: 42, department: 'Design' },
];

const columns: Column<TestUser>[] = [
  { key: 'name', title: 'Name', sortable: true },
  { key: 'email', title: 'Email', sortable: true },
  { key: 'age', title: 'Age', sortable: true },
  { key: 'department', title: 'Department', sortable: false },
];

// ------------------------------------------------------------------
// Helper — renders the DataTable with sensible defaults
// ------------------------------------------------------------------

function renderDataTable(overrides = {}) {
  const defaultProps = {
    data: testUsers,
    columns,
    pageSize: 10,
    ...overrides,
  };
  // Replace this import with actual DataTable component
  // return render(<DataTable {...defaultProps} />);
  throw new Error('Replace with actual DataTable import');
}

// ------------------------------------------------------------------
// Tests
// ------------------------------------------------------------------

describe('DataTable', () => {
  // ---- Rendering ----

  describe('Rendering', () => {
    it('renders all column headers', () => {
      renderDataTable();

      columns.forEach((col) => {
        expect(screen.getByText(col.title)).toBeInTheDocument();
      });
    });

    it('renders all data rows', () => {
      renderDataTable();

      testUsers.forEach((user) => {
        expect(screen.getByText(user.name)).toBeInTheDocument();
      });
    });

    it('renders correct number of rows', () => {
      renderDataTable();

      // +1 for the header row
      const rows = screen.getAllByRole('row');
      expect(rows).toHaveLength(testUsers.length + 1);
    });

    it('renders cell values in correct columns', () => {
      renderDataTable();

      const rows = screen.getAllByRole('row');
      const firstDataRow = rows[1]; // Skip header

      expect(within(firstDataRow).getByText('Alice Johnson')).toBeInTheDocument();
      expect(within(firstDataRow).getByText('alice@test.com')).toBeInTheDocument();
      expect(within(firstDataRow).getByText('30')).toBeInTheDocument();
    });
  });

  // ---- Sorting ----

  describe('Sorting', () => {
    it('sorts ascending on first click of sortable column', async () => {
      const user = userEvent.setup();
      renderDataTable();

      await user.click(screen.getByText('Name'));

      const rows = screen.getAllByRole('row');
      const names = rows.slice(1).map(
        (row) => within(row).getAllByRole('cell')[0].textContent
      );

      expect(names).toEqual([
        'Alice Johnson',
        'Bob Smith',
        'Charlie Brown',
        'Diana Prince',
        'Edward Norton',
      ]);
    });

    it('sorts descending on second click', async () => {
      const user = userEvent.setup();
      renderDataTable();

      await user.click(screen.getByText('Name'));
      await user.click(screen.getByText('Name'));

      const rows = screen.getAllByRole('row');
      const names = rows.slice(1).map(
        (row) => within(row).getAllByRole('cell')[0].textContent
      );

      expect(names).toEqual([
        'Edward Norton',
        'Diana Prince',
        'Charlie Brown',
        'Bob Smith',
        'Alice Johnson',
      ]);
    });

    it('sorts numbers correctly', async () => {
      const user = userEvent.setup();
      renderDataTable();

      await user.click(screen.getByText('Age'));

      const rows = screen.getAllByRole('row');
      const ages = rows.slice(1).map(
        (row) => within(row).getAllByRole('cell')[2].textContent
      );

      expect(ages).toEqual(['25', '28', '30', '35', '42']);
    });

    it('shows sort indicator on sorted column', async () => {
      const user = userEvent.setup();
      renderDataTable();

      const nameHeader = screen.getByText('Name');
      await user.click(nameHeader);

      // Look for aria-sort attribute or a sort indicator
      expect(nameHeader.closest('th')).toHaveAttribute('aria-sort', 'ascending');
    });

    it('does not sort non-sortable columns', async () => {
      const user = userEvent.setup();
      renderDataTable();

      const departmentHeader = screen.getByText('Department');
      await user.click(departmentHeader);

      expect(departmentHeader.closest('th')).not.toHaveAttribute('aria-sort');
    });
  });

  // ---- Pagination ----

  describe('Pagination', () => {
    const manyUsers: TestUser[] = Array.from({ length: 23 }, (_, i) => ({
      id: i + 1,
      name: `User ${String(i + 1).padStart(2, '0')}`,
      email: `user${i + 1}@test.com`,
      age: 20 + i,
      department: 'Eng',
    }));

    it('shows only pageSize rows', () => {
      renderDataTable({ data: manyUsers, pageSize: 10 });

      const rows = screen.getAllByRole('row');
      // 10 data rows + 1 header
      expect(rows).toHaveLength(11);
    });

    it('navigates to next page', async () => {
      const user = userEvent.setup();
      renderDataTable({ data: manyUsers, pageSize: 10 });

      // Page 1 shows first 10
      expect(screen.getByText('User 01')).toBeInTheDocument();
      expect(screen.queryByText('User 11')).not.toBeInTheDocument();

      // Go to page 2
      await user.click(screen.getByRole('button', { name: /next/i }));

      expect(screen.queryByText('User 01')).not.toBeInTheDocument();
      expect(screen.getByText('User 11')).toBeInTheDocument();
    });

    it('shows correct page count', () => {
      renderDataTable({ data: manyUsers, pageSize: 10 });

      // 23 items / 10 per page = 3 pages
      expect(screen.getByText(/page 1 of 3/i)).toBeInTheDocument();
    });

    it('disables previous on first page', () => {
      renderDataTable({ data: manyUsers, pageSize: 10 });

      const prevButton = screen.getByRole('button', { name: /previous/i });
      expect(prevButton).toBeDisabled();
    });

    it('disables next on last page', async () => {
      const user = userEvent.setup();
      renderDataTable({ data: manyUsers, pageSize: 10 });

      // Navigate to last page
      await user.click(screen.getByRole('button', { name: /next/i }));
      await user.click(screen.getByRole('button', { name: /next/i }));

      const nextButton = screen.getByRole('button', { name: /next/i });
      expect(nextButton).toBeDisabled();
    });
  });

  // ---- User Interactions ----

  describe('User Interactions', () => {
    it('calls onRowClick with row data', async () => {
      const user = userEvent.setup();
      const handleClick = jest.fn();
      renderDataTable({ onRowClick: handleClick });

      await user.click(screen.getByText('Alice Johnson'));

      expect(handleClick).toHaveBeenCalledTimes(1);
      expect(handleClick).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Alice Johnson',
          email: 'alice@test.com',
        })
      );
    });

    it('does not call onRowClick when clicking header', async () => {
      const user = userEvent.setup();
      const handleClick = jest.fn();
      renderDataTable({ onRowClick: handleClick });

      await user.click(screen.getByText('Name'));

      expect(handleClick).not.toHaveBeenCalled();
    });
  });

  // ---- Edge Cases ----

  describe('Edge Cases', () => {
    it('renders loading state', () => {
      renderDataTable({ loading: true });

      expect(screen.getByText(/loading/i)).toBeInTheDocument();
    });

    it('renders empty state', () => {
      renderDataTable({ data: [] });

      expect(screen.getByText(/no data/i)).toBeInTheDocument();
    });

    it('handles custom render function', () => {
      const columnsWithRender: Column<TestUser>[] = [
        ...columns,
        {
          key: 'age',
          title: 'Age Display',
          render: (value) => `${value} years`,
        },
      ];

      renderDataTable({ columns: columnsWithRender });

      expect(screen.getByText('30 years')).toBeInTheDocument();
    });
  });
});
