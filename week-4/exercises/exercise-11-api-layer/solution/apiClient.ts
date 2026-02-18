/**
 * Production-grade API Client
 *
 * Features:
 * - Type-safe request/response
 * - Automatic JSON serialization
 * - Auth token management
 * - Request/response interceptors
 * - Custom error class with status codes
 * - Timeout support
 */

// ============================================================================
// CUSTOM ERROR CLASS
// ============================================================================

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isServerError(): boolean {
    return this.status >= 500;
  }
}

// ============================================================================
// INTERCEPTOR TYPES
// ============================================================================

type RequestInterceptor = (config: RequestInit) => RequestInit | Promise<RequestInit>;
type ResponseInterceptor = (response: Response) => Response | Promise<Response>;
type ErrorInterceptor = (error: ApiError) => void;

// ============================================================================
// API CLIENT
// ============================================================================

class ApiClient {
  private baseURL: string;
  private defaultHeaders: Record<string, string>;
  private requestInterceptors: RequestInterceptor[] = [];
  private responseInterceptors: ResponseInterceptor[] = [];
  private errorInterceptors: ErrorInterceptor[] = [];
  private timeoutMs: number;

  constructor(baseURL: string, timeoutMs: number = 10000) {
    this.baseURL = baseURL;
    this.timeoutMs = timeoutMs;
    this.defaultHeaders = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
  }

  // --------------------------------------------------------------------------
  // INTERCEPTORS
  // --------------------------------------------------------------------------

  onRequest(interceptor: RequestInterceptor): void {
    this.requestInterceptors.push(interceptor);
  }

  onResponse(interceptor: ResponseInterceptor): void {
    this.responseInterceptors.push(interceptor);
  }

  onError(interceptor: ErrorInterceptor): void {
    this.errorInterceptors.push(interceptor);
  }

  // --------------------------------------------------------------------------
  // AUTH
  // --------------------------------------------------------------------------

  setAuthToken(token: string): void {
    this.defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  clearAuthToken(): void {
    delete this.defaultHeaders['Authorization'];
  }

  // --------------------------------------------------------------------------
  // CORE REQUEST
  // --------------------------------------------------------------------------

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;

    // Build initial config
    let config: RequestInit = {
      ...options,
      headers: {
        ...this.defaultHeaders,
        ...(options.headers as Record<string, string>),
      },
    };

    // Apply request interceptors
    for (const interceptor of this.requestInterceptors) {
      config = await interceptor(config);
    }

    // Add timeout via AbortController
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      let response = await fetch(url, {
        ...config,
        signal: config.signal || controller.signal,
      });

      clearTimeout(timeoutId);

      // Apply response interceptors
      for (const interceptor of this.responseInterceptors) {
        response = await interceptor(response);
      }

      // Handle error responses
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const apiError = new ApiError(
          response.status,
          errorData.message || response.statusText,
          errorData
        );

        // Notify error interceptors
        this.errorInterceptors.forEach((handler) => handler(apiError));

        throw apiError;
      }

      // Handle empty responses (204 No Content)
      if (response.status === 204) {
        return undefined as T;
      }

      return response.json();
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof ApiError) {
        throw error;
      }

      if (error instanceof Error && error.name === 'AbortError') {
        throw new ApiError(0, 'Request timeout');
      }

      throw new ApiError(0, error instanceof Error ? error.message : 'Network error');
    }
  }

  // --------------------------------------------------------------------------
  // HTTP METHODS
  // --------------------------------------------------------------------------

  get<T>(endpoint: string, signal?: AbortSignal): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET', signal });
  }

  post<T>(endpoint: string, data?: unknown, signal?: AbortSignal): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
      signal,
    });
  }

  put<T>(endpoint: string, data: unknown, signal?: AbortSignal): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
      signal,
    });
  }

  patch<T>(endpoint: string, data: unknown, signal?: AbortSignal): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data),
      signal,
    });
  }

  delete<T>(endpoint: string, signal?: AbortSignal): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE', signal });
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

export const apiClient = new ApiClient(
  process.env.REACT_APP_API_URL || 'https://api.example.com'
);

// Set up global interceptors
apiClient.onError((error) => {
  if (error.isUnauthorized) {
    // Redirect to login
    window.location.href = '/login';
  }
  // Log to monitoring service
  console.error('[API Error]', error.status, error.message);
});

export default ApiClient;
