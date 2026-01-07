import { api } from '@/lib/api'

/**
 * Notification Service
 * Handles all notification-related API calls
 */

export const getNotifications = async (userId, filters = {}) => {
  let endpoint = `/notifications/user/${userId}`
  
  if (filters.unread_only) {
    endpoint = `/notifications/user/${userId}/unread`
  } else if (filters.read_only) {
    endpoint = `/notifications/user/${userId}/read`
  } else if (filters.type) {
    // For type filtering, still use user endpoint and filter client-side
    // Or use a query parameter if backend supports it
    endpoint = `/notifications/user/${userId}`
  }
  
  try {
    const response = await api.get(endpoint)
    console.log('getNotifications raw response:', response)
    console.log('getNotifications response type:', typeof response)
    console.log('getNotifications response keys:', response && typeof response === 'object' ? Object.keys(response) : 'N/A')
    
    // Handle API response format: { success: true, data: [...] } or direct array
    let notifications = []
    if (response && typeof response === 'object') {
      // Backend returns { success: true, data: [...], message: "..." }
      // API client returns { ...response, data: response.data }
      if ('data' in response) {
        if (Array.isArray(response.data)) {
          notifications = response.data
        } else if (response.data && typeof response.data === 'object') {
          // Handle nested data structure
          if ('data' in response.data && Array.isArray(response.data.data)) {
            notifications = response.data.data
          } else if (Array.isArray(response.data)) {
            notifications = response.data
          }
        }
      } else if (Array.isArray(response)) {
        notifications = response
      }
    } else if (Array.isArray(response)) {
      notifications = response
    }
    
    console.log('getNotifications extracted notifications:', notifications.length)
    if (notifications.length > 0) {
      console.log('First notification sample:', notifications[0])
      console.log('Notification fields:', Object.keys(notifications[0]))
    }
    
    // Filter by type if specified
    if (filters.type && notifications.length > 0) {
      notifications = notifications.filter(n => n.type && n.type.includes(filters.type))
    }
    
    return notifications
  } catch (error) {
    console.error('Error fetching notifications:', error)
    console.error('Error details:', error.message, error.stack)
    return []
  }
}

export const getUnreadCount = async (userId) => {
  const response = await api.get(`/notifications/user/${userId}/unread-count`)
  return response.data || response || { count: 0 }
}

export const markNotificationAsRead = async (notificationId) => {
  const response = await api.put(`/notifications/${notificationId}/read`)
  return response.data || response
}

export const markAllAsRead = async (userId) => {
  const response = await api.put(`/notifications/user/${userId}/read-all`)
  return response.data || response
}

export const deleteNotification = async (notificationId) => {
  const response = await api.delete(`/notifications/${notificationId}`)
  return response.data || response
}

/**
 * Get all notifications (for admin use)
 * GET /api/notifications
 * @param {Object} options - Optional parameters
 * @param {number} options.limit - Maximum number of notifications to return
 * @param {string} options.since - Only return notifications created after this date (ISO format or '24h', '7d', '30d')
 */
export const getAllNotifications = async (options = {}) => {
  try {
    const params = new URLSearchParams()
    
    if (options.limit) {
      params.append('limit', options.limit)
    }
    
    if (options.since) {
      // Handle relative dates like '24h', '7d', '30d'
      let sinceDate = options.since
      if (options.since === '24h' || options.since === '1d') {
        const date = new Date()
        date.setHours(date.getHours() - 24)
        // Format as Y-m-d H:i:s
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')
        const hours = String(date.getHours()).padStart(2, '0')
        const minutes = String(date.getMinutes()).padStart(2, '0')
        const seconds = String(date.getSeconds()).padStart(2, '0')
        sinceDate = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
      } else if (options.since === '7d') {
        const date = new Date()
        date.setDate(date.getDate() - 7)
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')
        const hours = String(date.getHours()).padStart(2, '0')
        const minutes = String(date.getMinutes()).padStart(2, '0')
        const seconds = String(date.getSeconds()).padStart(2, '0')
        sinceDate = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
      } else if (options.since === '30d') {
        const date = new Date()
        date.setDate(date.getDate() - 30)
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')
        const hours = String(date.getHours()).padStart(2, '0')
        const minutes = String(date.getMinutes()).padStart(2, '0')
        const seconds = String(date.getSeconds()).padStart(2, '0')
        sinceDate = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
      }
      params.append('since', sinceDate)
    }
    
    const queryString = params.toString()
    const endpoint = queryString ? `/notifications?${queryString}` : '/notifications'
    console.log('Fetching notifications from:', endpoint)
    const response = await api.get(endpoint)
    
    console.log('API response:', response)
    
    // Handle API response format: { success: true, data: [...] } or direct array
    let notifications = []
    if (response && typeof response === 'object') {
      // Check if response has 'data' property (from Response::success format)
      if ('data' in response) {
        // If data is an array, use it directly
        if (Array.isArray(response.data)) {
          notifications = response.data
        } 
        // If data is an object with nested data, extract it
        else if (response.data && typeof response.data === 'object' && 'data' in response.data) {
          notifications = Array.isArray(response.data.data) ? response.data.data : []
        }
        // Otherwise, try to extract from nested structure
        else {
          notifications = []
        }
      } 
      // If response is directly an array
      else if (Array.isArray(response)) {
        notifications = response
      }
    }
    
    console.log('Extracted notifications:', notifications.length, notifications)
    
    return notifications
  } catch (error) {
    console.error('Error fetching all notifications:', error)
    return []
  }
}

/**
 * Create bulk notifications (admin only)
 * POST /api/notifications/bulk
 * @param {Object} data - Notification data
 * @param {string} data.title - Notification title
 * @param {string} data.message - Notification message
 * @param {string} data.type - Notification type (optional, defaults to 'announcement')
 * @param {string} data.link - Optional link URL
 * @param {Array<number>} data.user_ids - Array of user IDs (optional, if not provided sends to all users)
 * @returns {Promise<Object>} Response with count and notifications array
 */
export const createBulkNotifications = async (data) => {
  try {
    const response = await api.post('/notifications/bulk', data)
    return response.data || response
  } catch (error) {
    console.error('Error creating bulk notifications:', error)
    throw error
  }
}

