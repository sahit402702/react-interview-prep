import { apiClient } from './apiClient';

// ============================================================================
// TYPES
// ============================================================================

export interface Account {
  id: string;
  name: string;
  type: 'current' | 'savings' | 'credit';
  balance: number;
  currency: string;
  sortCode: string;
  accountNumber: string;
}

export interface Transaction {
  id: string;
  accountId: string;
  description: string;
  amount: number;
  type: 'credit' | 'debit';
  category: string;
  date: string;
  status: 'completed' | 'pending' | 'failed';
  reference: string;
}

export interface TransferRequest {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  reference: string;
}

export interface TransferResponse {
  transactionId: string;
  status: 'completed' | 'pending';
  timestamp: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// ============================================================================
// SERVICE
// ============================================================================

/**
 * Account Service — Domain-specific API methods
 *
 * Each method is a thin wrapper around apiClient with:
 * - Correct TypeScript types for request and response
 * - Clean, readable method names
 * - Proper endpoint construction
 *
 * Usage:
 *   const accounts = await accountService.getAll();
 *   const txns = await accountService.getTransactions('acc-1', 1, 20);
 */
export const accountService = {
  /** Fetch all accounts for the authenticated user */
  getAll: () =>
    apiClient.get<Account[]>('/accounts'),

  /** Fetch a single account by ID */
  getById: (id: string) =>
    apiClient.get<Account>(`/accounts/${id}`),

  /** Fetch paginated transactions for an account */
  getTransactions: (accountId: string, page: number = 1, pageSize: number = 20) =>
    apiClient.get<PaginatedResponse<Transaction>>(
      `/accounts/${accountId}/transactions?page=${page}&pageSize=${pageSize}`
    ),

  /** Search transactions across all accounts */
  searchTransactions: (query: string, page: number = 1) =>
    apiClient.get<PaginatedResponse<Transaction>>(
      `/transactions/search?q=${encodeURIComponent(query)}&page=${page}`
    ),

  /** Create a new transfer between accounts */
  transfer: (request: TransferRequest) =>
    apiClient.post<TransferResponse>('/transfers', request),

  /** Get transaction categories for budgeting */
  getCategories: () =>
    apiClient.get<string[]>('/transactions/categories'),
};
