import React, { useState, useMemo } from 'react';
import './DataTable.css';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

/**
 * Column configuration for the data table
 * Uses keyof T to ensure type-safe column keys
 */
interface Column<T> {
  key: keyof T;
  title: string;
  sortable?: boolean;
  render?: (value: any, row: T) => React.ReactNode;
}

/**
 * Sort configuration state
 */
interface SortConfig<T> {
  key: keyof T | null;
  direction: 'asc' | 'desc';
}

/**
 * Main DataTable component props
 * Generic type T represents the shape of data objects
 */
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  pageSize?: number;
  onRowClick?: (row: T) => void;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

/**
 * Generic DataTable component with sorting and pagination
 * 
 * Features:
 * - TypeScript generics for type safety
 * - Sortable columns (ascending/descending)
 * - Client-side pagination
 * - Loading and empty states
 * - Custom cell rendering
 * - Row click handlers
 * 
 * @example
 * ```tsx
 * <DataTable
 *   data={users}
 *   columns={[
 *     { key: 'name', title: 'Name', sortable: true },
 *     { key: 'email', title: 'Email' }
 *   ]}
 *   pageSize={10}
 * />
 * ```
 */
function DataTable<T extends Record<string, any>>({
  data,
  columns,
  loading = false,
  pageSize = 10,
  onRowClick,
}: DataTableProps<T>) {
  // ==========================================================================
  // STATE MANAGEMENT
  // ==========================================================================
  
  const [sortConfig, setSortConfig] = useState<SortConfig<T>>({
    key: null,
    direction: 'asc',
  });
  
  const [currentPage, setCurrentPage] = useState(1);

  // ==========================================================================
  // SORTING LOGIC
  // ==========================================================================
  
  /**
   * Handle column header click for sorting
   * Toggles between ascending, descending, and no sort
   */
  const handleSort = (key: keyof T) => {
    setSortConfig((prevConfig) => {
      // If clicking the same column, cycle through: asc -> desc -> no sort
      if (prevConfig.key === key) {
        if (prevConfig.direction === 'asc') {
          return { key, direction: 'desc' };
        } else {
          return { key: null, direction: 'asc' }; // Reset sorting
        }
      }
      // If clicking a new column, start with ascending
      return { key, direction: 'asc' };
    });
    
    // Reset to first page when sorting changes
    setCurrentPage(1);
  };

  /**
   * Memoized sorted data
   * Only recalculates when data or sortConfig changes
   */
  const sortedData = useMemo(() => {
    if (!sortConfig.key) return data;

    // Create a copy to avoid mutating original array
    return [...data].sort((a, b) => {
      const aValue = a[sortConfig.key!];
      const bValue = b[sortConfig.key!];

      // Handle null/undefined values
      if (aValue == null) return 1;
      if (bValue == null) return -1;

      // Compare values based on type
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        const comparison = aValue.localeCompare(bValue);
        return sortConfig.direction === 'asc' ? comparison : -comparison;
      }

      // Numeric or date comparison
      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }, [data, sortConfig]);

  // ==========================================================================
  // PAGINATION LOGIC
  // ==========================================================================
  
  /**
   * Calculate total pages
   */
  const totalPages = Math.ceil(sortedData.length / pageSize);

  /**
   * Memoized paginated data
   * Only recalculates when sortedData, currentPage, or pageSize changes
   */
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return sortedData.slice(startIndex, endIndex);
  }, [sortedData, currentPage, pageSize]);

  /**
   * Handle page change
   */
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  /**
   * Handle previous page
   */
  const handlePrevPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  /**
   * Handle next page
   */
  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  };

  // ==========================================================================
  // RENDER HELPERS
  // ==========================================================================
  
  /**
   * Render sort indicator icon
   */
  const renderSortIcon = (columnKey: keyof T) => {
    if (sortConfig.key !== columnKey) {
      return <span className="sort-icon">⇅</span>;
    }
    return sortConfig.direction === 'asc' ? (
      <span className="sort-icon active">↑</span>
    ) : (
      <span className="sort-icon active">↓</span>
    );
  };

  /**
   * Render cell content
   * Uses custom render function if provided, otherwise displays value directly
   */
  const renderCell = (row: T, column: Column<T>) => {
    const value = row[column.key];
    
    if (column.render) {
      return column.render(value, row);
    }
    
    // Default rendering
    if (value == null) return '-';
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    return String(value);
  };

  // ==========================================================================
  // CONDITIONAL RENDERING
  // ==========================================================================
  
  // Loading state
  if (loading) {
    return (
      <div className="data-table-container">
        <div className="data-table-loading">
          <div className="spinner" />
          <p>Loading data...</p>
        </div>
      </div>
    );
  }

  // Empty state
  if (data.length === 0) {
    return (
      <div className="data-table-container">
        <div className="data-table-empty">
          <p>No data available</p>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // MAIN RENDER
  // ==========================================================================
  
  return (
    <div className="data-table-container">
      {/* Table */}
      <div className="data-table-wrapper">
        <table className="data-table">
          {/* Table Header */}
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={String(column.key)}
                  className={column.sortable ? 'sortable' : ''}
                  onClick={() => column.sortable && handleSort(column.key)}
                >
                  <div className="th-content">
                    <span>{column.title}</span>
                    {column.sortable && renderSortIcon(column.key)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          {/* Table Body */}
          <tbody>
            {paginatedData.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                onClick={() => onRowClick?.(row)}
                className={onRowClick ? 'clickable' : ''}
              >
                {columns.map((column) => (
                  <td key={String(column.key)}>
                    {renderCell(row, column)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="data-table-pagination">
          <div className="pagination-info">
            Showing {(currentPage - 1) * pageSize + 1} to{' '}
            {Math.min(currentPage * pageSize, sortedData.length)} of{' '}
            {sortedData.length} entries
          </div>

          <div className="pagination-controls">
            <button
              onClick={handlePrevPage}
              disabled={currentPage === 1}
              className="pagination-button"
            >
              Previous
            </button>

            {/* Page numbers */}
            <div className="pagination-numbers">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  className={`pagination-number ${
                    page === currentPage ? 'active' : ''
                  }`}
                >
                  {page}
                </button>
              ))}
            </div>

            <button
              onClick={handleNextPage}
              disabled={currentPage === totalPages}
              className="pagination-button"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DataTable;
export type { Column, DataTableProps };
