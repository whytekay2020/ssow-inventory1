const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'No response body');
      let errorMessage = response.statusText;
      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.error || errorJson.message || response.statusText;
      } catch (e) {
        errorMessage = errorText || response.statusText;
      }

      console.error(`🔴 API Error [${response.status}]: ${endpoint}`, {
        status: response.status,
        statusText: response.statusText,
        body: errorText
      });

      throw new ApiError(response.status, errorMessage);
    }

    if (response.status === 204) {
      return null as T;
    }

    return response.json();
  } catch (error: any) {
    console.error('fetchApi Error:', {
      endpoint,
      message: error.message,
      stack: error.stack,
      errorObj: error
    });
    if (error.name === 'AbortError') {
      throw new ApiError(408, 'Request timeout - backend server may be slow or unavailable');
    }
    if (error instanceof ApiError) {
      throw error;
    }
    // Network errors (CORS, connection refused, etc.)
    if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')) {
      throw new ApiError(0, 'Cannot connect to backend server. Make sure it is running.');
    }
    throw new ApiError(500, error.message || 'Network error occurred');
  }
}

export const inventoryApi = {
  getAll: () => fetchApi<any[]>('/inventory'),
  getById: (id: string) => fetchApi<any>(`/inventory/${id}`),
  create: (item: any) => fetchApi<any>('/inventory', {
    method: 'POST',
    body: JSON.stringify(item),
  }),
  update: (id: string, item: any) => fetchApi<any>(`/inventory/${id}`, {
    method: 'PUT',
    body: JSON.stringify(item),
  }),
  updateStock: (id: string, data: { totalStock: number; totalRevenue: number; totalCost: number }) =>
    fetchApi<any>(`/inventory/${id}/stock`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (id: string) => fetchApi<void>(`/inventory/${id}`, { method: 'DELETE' }),
};

export const suppliersApi = {
  getAll: () => fetchApi<any[]>('/suppliers'),
  getById: (id: string) => fetchApi<any>(`/suppliers/${id}`),
  create: (supplier: any) => fetchApi<any>('/suppliers', {
    method: 'POST',
    body: JSON.stringify(supplier),
  }),
  update: (id: string, supplier: any) => fetchApi<any>(`/suppliers/${id}`, {
    method: 'PUT',
    body: JSON.stringify(supplier),
  }),
  delete: (id: string) => fetchApi<void>(`/suppliers/${id}`, { method: 'DELETE' }),
};

export const transactionsApi = {
  getAll: (params?: { productId?: string; type?: string; startDate?: string; endDate?: string }) => {
    const query = new URLSearchParams();
    if (params?.productId) query.append('productId', params.productId);
    if (params?.type) query.append('type', params.type);
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    const queryString = query.toString();
    return fetchApi<any[]>(`/transactions${queryString ? `?${queryString}` : ''}`);
  },
  getById: (id: string) => fetchApi<any>(`/transactions/${id}`),
  create: (transaction: any) => fetchApi<any>('/transactions', {
    method: 'POST',
    body: JSON.stringify(transaction),
  }),
  delete: (id: string) => fetchApi<void>(`/transactions/${id}`, { method: 'DELETE' }),
};

export const reportsApi = {
  getAll: () => fetchApi<any[]>('/reports'),
  getById: (id: string) => fetchApi<any>(`/reports/${id}`),
  create: (report: any) => fetchApi<any>('/reports', {
    method: 'POST',
    body: JSON.stringify(report),
  }),
  delete: (id: string) => fetchApi<void>(`/reports/${id}`, { method: 'DELETE' }),
};

export const settingsApi = {
  get: () => fetchApi<any>('/settings'),
  update: (settings: any) => fetchApi<any>('/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  }),
};
