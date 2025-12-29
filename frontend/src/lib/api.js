import { getAuthToken, removeAuthToken } from './auth';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost/student_skill_link/backend/public';

/**
 * API Client
 * 
 * Handles all HTTP requests to the backend API.
 * Automatically includes authentication tokens and cookies.
 * 
 * For beginners:
 * - Cookies are sent automatically by the browser
 * - We also send JWT token in Authorization header for API compatibility
 * - This dual approach ensures maximum compatibility
 */
export const api = {
  async request(endpoint, options = {}) {
    // Automatically prepend /api if not already present
    const apiEndpoint = endpoint.startsWith('/api') ? endpoint : `/api${endpoint}`;
    const url = `${API_BASE_URL}${apiEndpoint}`;
    const token = getAuthToken();

    const config = {
      ...options,
      // Include credentials to send cookies with requests
      credentials: 'include', // This ensures cookies are sent with cross-origin requests
      headers: {
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      
      // Get response text first to check if it's JSON
      const text = await response.text();
      
      // Try to parse as JSON
      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError) {
        // If it's not JSON, it's likely an HTML error page
        console.error('Non-JSON response received:', text.substring(0, 200));
        throw new Error('Server returned an invalid response. Please check the server logs.');
      }

      if (!response.ok) {
        // Handle 401 Unauthorized - redirect to login
        if (response.status === 401) {
          const errorMessage = data.message || data.error || 'Authentication required'
          // Clear token if it exists but is invalid
          if (getAuthToken()) {
            removeAuthToken()
          }
          throw new Error(errorMessage)
        }
        // Handle 404 Not Found
        if (response.status === 404) {
          throw new Error('Route not found')
        }
        // Handle 501 Not Implemented
        if (response.status === 501) {
          throw new Error('Feature not yet implemented')
        }
        throw new Error(data.message || data.error || 'Request failed');
      }

      // Backend returns { success: true, data: {...}, message: "..." }
      // Return the data property if it exists, otherwise return the whole response
      if (data && typeof data === 'object') {
        // If response has 'data' property and 'success' is true, return data
        if (data.success && data.data !== undefined) {
          return { ...data, data: data.data }; // Keep the structure but expose data
        }
        // If response has 'data' property, return it
        if (data.data !== undefined) {
          return data;
        }
      }
      return data;
    } catch (error) {
      // If it's already an Error object, throw it as is
      if (error instanceof Error) {
        throw error;
      }
      // Otherwise, wrap it in an Error
      throw new Error(error.message || 'Request failed');
    }
  },

  get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  },

  post(endpoint, data, isFormData = false) {
    const options = {
      method: 'POST',
    };
    
    if (isFormData) {
      options.body = data;
      // Don't set Content-Type for FormData, browser will set it with boundary
    } else {
      options.headers = {
        'Content-Type': 'application/json',
      };
      options.body = JSON.stringify(data);
    }
    
    return this.request(endpoint, options);
  },

  put(endpoint, data) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  },
};

