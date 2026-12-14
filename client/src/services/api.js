/**
 * TechMart — Centralized API Client Service
 * 
 * Demonstrates:
 * - Fetch API abstraction
 * - Automatic JSON parsing and serialization
 * - HttpOnly Cookie support via credentials: 'include'
 * - Consistent HTTP error handling with status codes and backend messages
 * - Graceful network exception recovery
 * 
 * Strict Security Guard:
 * - JWT tokens are NEVER stored in localStorage or sessionStorage (protects against XSS).
 * - Authentication state is held securely in HttpOnly cookies managed by the browser.
 */

const API_BASE_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

function resolveUrl(endpoint) {
  if (!endpoint) return API_BASE_URL || '/';
  if (/^https?:\/\//i.test(endpoint)) return endpoint;
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  if (!API_BASE_URL) return normalizedEndpoint;
  if (API_BASE_URL.endsWith('/api') && normalizedEndpoint.startsWith('/api/')) {
    return `${API_BASE_URL}${normalizedEndpoint.slice(4)}`;
  }
  return `${API_BASE_URL}${normalizedEndpoint}`;
}

class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

/**
 * Core HTTP request handler
 * @param {string} endpoint e.g. '/api/products'
 * @param {object} options fetch options
 * @returns {Promise<any>}
 */
async function request(endpoint, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    ...customConfig
  } = options;

  const defaultHeaders = {
    Accept: 'application/json'
  };

  // Automatically attach Content-Type: application/json for JSON bodies
  if (body && typeof body === 'object' && !(body instanceof FormData)) {
    defaultHeaders['Content-Type'] = 'application/json';
  }

  const config = {
    method,
    headers: {
      ...defaultHeaders,
      ...headers
    },
    // CRITICAL: 'include' ensures HttpOnly session cookies are transmitted cross-origin or via proxy
    credentials: 'include',
    ...customConfig
  };

  if (body) {
    config.body = (body instanceof FormData || typeof body === 'string') 
      ? body 
      : JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(resolveUrl(endpoint), config);
  } catch (networkError) {
    // Network failures, offline state, or proxy disconnection
    throw new ApiError(
      networkError.message || 'Network connection failed. Please check your internet connection.',
      0,
      null
    );
  }

  // Attempt to parse JSON response; fallback to plain text if not JSON
  let data;
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    data = await response.text();
  }

  // Handle non-2xx HTTP responses consistently
  if (!response.ok) {
    const errorMessage = (data && data.message) 
      || (typeof data === 'string' && data) 
      || `Request failed with status ${response.status}`;
    throw new ApiError(errorMessage, response.status, data);
  }

  return data;
}

// Convenient HTTP verb wrappers
export const api = {
  /**
   * GET request
   * @param {string} endpoint 
   * @param {object} options 
   */
  get(endpoint, options = {}) {
    return request(endpoint, { ...options, method: 'GET' });
  },

  /**
   * POST request
   * @param {string} endpoint 
   * @param {any} body 
   * @param {object} options 
   */
  post(endpoint, body, options = {}) {
    return request(endpoint, { ...options, method: 'POST', body });
  },

  /**
   * PUT request
   * @param {string} endpoint 
   * @param {any} body 
   * @param {object} options 
   */
  put(endpoint, body, options = {}) {
    return request(endpoint, { ...options, method: 'PUT', body });
  },

  /**
   * PATCH request
   * @param {string} endpoint 
   * @param {any} body 
   * @param {object} options 
   */
  patch(endpoint, body, options = {}) {
    return request(endpoint, { ...options, method: 'PATCH', body });
  },

  /**
   * DELETE request
   * @param {string} endpoint 
   * @param {object} options 
   */
  delete(endpoint, options = {}) {
    return request(endpoint, { ...options, method: 'DELETE' });
  }
};

export default api;
export { ApiError };
