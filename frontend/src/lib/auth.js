/**
 * Authentication Helper
 * 
 * This module handles authentication token storage and retrieval.
 * It uses both localStorage and cookies for maximum compatibility.
 * 
 * For beginners:
 * - localStorage: Stores data in the browser that persists until cleared
 * - Cookies: Sent automatically with HTTP requests, more secure with HttpOnly flag
 * - We use both to support different authentication methods
 */

const TOKEN_KEY = 'auth_token';

/**
 * Get authentication token
 * 
 * Tries to get token from:
 * 1. localStorage (for API requests)
 * 2. Cookie (set by server, more secure)
 * 
 * @returns {string|null} Token or null if not found
 */
export const getAuthToken = () => {
  // Try localStorage first (for API requests)
  const localToken = localStorage.getItem(TOKEN_KEY);
  if (localToken) {
    return localToken;
  }
  
  // Try to get from cookie (set by server)
  // Note: HttpOnly cookies can't be read by JavaScript, so this only works
  // if the cookie is not HttpOnly. The server sets it as HttpOnly for security.
  // For API requests, the browser automatically sends cookies.
  
  return null;
};

/**
 * Set authentication token
 * 
 * Stores token in localStorage for API requests.
 * The server also sets a secure cookie automatically.
 * 
 * @param {string} token JWT token
 */
export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  }
};

/**
 * Remove authentication token
 * 
 * Removes token from localStorage.
 * The server handles cookie deletion on logout.
 * 
 */
export const removeAuthToken = () => {
  localStorage.removeItem(TOKEN_KEY);
  // Note: We can't delete HttpOnly cookies from JavaScript
  // The server handles this on logout
};

/**
 * Check if user is authenticated
 * 
 * @returns {boolean} True if token exists
 */
export const isAuthenticated = () => {
  return !!getAuthToken();
};

