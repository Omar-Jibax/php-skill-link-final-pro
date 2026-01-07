import { api } from '@/lib/api'

/**
 * Admin Service
 * Handles all admin-related API calls
 */

// Users Management
export const getUsersAdmin = async (filters = {}) => {
  const params = new URLSearchParams()
  if (filters.search) params.append('search', filters.search)
  if (filters.status) params.append('status', filters.status)
  if (filters.verified !== undefined) params.append('verified', filters.verified)
  if (filters.page) params.append('page', filters.page)
  if (filters.per_page) params.append('per_page', filters.per_page)
  
  const query = params.toString()
  const response = await api.get(`/users${query ? `?${query}` : ''}`)
  return response.data || response || []
}

export const createUser = async (userData) => {
  const response = await api.post('/users', userData)
  return response.data || response
}

export const updateUserAdmin = async (userId, userData) => {
  const response = await api.put(`/users/${userId}`, userData)
  return response.data || response
}

export const deleteUser = async (userId) => {
  const response = await api.delete(`/users/${userId}`)
  return response.data || response
}

export const toggleUserVerification = async (userId, isVerified) => {
  const response = await api.put(`/users/${userId}`, { is_verified: isVerified })
  return response.data || response
}

// Roles Management
export const getRoles = async () => {
  const response = await api.get('/roles')
  return response.data || response || []
}

export const createRole = async (roleData) => {
  const response = await api.post('/roles', roleData)
  return response.data || response
}

export const updateRole = async (roleId, roleData) => {
  const response = await api.put(`/roles/${roleId}`, roleData)
  return response.data || response
}

export const deleteRole = async (roleId) => {
  const response = await api.delete(`/roles/${roleId}`)
  return response.data || response
}

// Dashboard Statistics
export const getDashboardStats = async () => {
  try {
    const response = await api.get('/admin/dashboard')
    console.log('Dashboard API Response:', response)
    // Handle response structure: { success: true, data: {...} } or direct data
    // The api.js wrapper may return { success: true, data: {...} } or just the data
    if (response && response.success && response.data) {
      return response.data
    }
    if (response && response.data && !response.success) {
      // If it's already unwrapped but has data property
      return response.data
    }
    // If response is already the data object (stats, recentActivity, etc.)
    if (response && (response.stats || response.recentActivity)) {
      return response
    }
    return response || {}
  } catch (error) {
    console.error('Error fetching dashboard stats:', error)
    throw error
  }
}

// Analytics
export const getAnalytics = async (filters = {}) => {
  const params = new URLSearchParams()
  if (filters.start_date) params.append('start_date', filters.start_date)
  if (filters.end_date) params.append('end_date', filters.end_date)
  
  const query = params.toString()
  const response = await api.get(`/admin/analytics${query ? `?${query}` : ''}`)
  return response.data || response
}

// User Statistics
export const getUserStats = async () => {
  const response = await api.get('/admin/users/stats')
  return response.data || response
}

// Settings
export const getSettings = async () => {
  const response = await api.get('/admin/settings')
  return response.data || response
}

export const updateSettings = async (settingsData) => {
  const response = await api.put('/admin/settings', settingsData)
  return response.data || response
}

