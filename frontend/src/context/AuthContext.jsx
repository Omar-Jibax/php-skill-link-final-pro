/**
 * Authentication Context
 * 
 * Provides authentication state and methods throughout the application.
 * Works with both JWT tokens (localStorage) and cookies (set by server).
 * 
 * For beginners: Context provides shared state that can be accessed
 * by any component in the application without prop drilling.
 */

import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../lib/api';
import { setAuthToken, removeAuthToken, getAuthToken } from '../lib/auth';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  /**
   * Check if user is authenticated
   * 
   * This method tries to get user data from the server.
   * It works with:
   * - JWT token in localStorage
   * - Authentication cookie (set by server)
   * - Server-side session
   */
  const checkAuth = async () => {
    // Try to get token from localStorage
    const token = getAuthToken();
    
    // Even if no token in localStorage, try to authenticate
    // The server may have set a cookie or session
    try {
      const response = await api.get('/auth/me');
      // Ensure we get the full user object with role data
      const userData = response.data || response.data?.user || response;
      // Ensure profile_photo is mapped from profile_picture_url if needed
      if (userData && userData.profile_picture_url && !userData.profile_photo) {
        userData.profile_photo = userData.profile_picture_url;
      }
      setUser(userData);
      
      // If we got a token in the response, store it
      if (response.data?.token) {
        setAuthToken(response.data.token);
      }
    } catch (error) {
      // Authentication failed - clear any stored tokens
      removeAuthToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Login user
   * 
   * @param {string} email User email
   * @param {string} password User password
   * @returns {Promise} Login response data
   */
  const login = async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    
    // Store token in localStorage (for API requests)
    // Server also sets a secure cookie automatically
    if (response.data?.token) {
      setAuthToken(response.data.token);
    }
    
    // Set user data
    if (response.data?.user) {
      setUser(response.data.user);
    }
    
    return response.data;
  };

  /**
   * Logout user
   * 
   * Clears local authentication state and notifies server.
   * Server will clear session and cookie.
   */
  const logout = () => {
    // Clear local state immediately
    removeAuthToken();
    setUser(null);
    
    // Notify server to clear session and cookie
    // Use catch to prevent errors from blocking logout
    api.post('/auth/logout').catch(() => {});
  };

  /**
   * Register new user
   * 
   * @param {object} userData User registration data
   * @returns {Promise} Registration response data
   */
  const register = async (userData) => {
    const response = await api.post('/auth/register', userData);
    
    // If registration includes auto-login, store token and set user
    if (response.data?.token) {
      setAuthToken(response.data.token);
    }
    
    if (response.data?.user) {
      setUser(response.data.user);
    }
    
    return response.data;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register, setUser, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

