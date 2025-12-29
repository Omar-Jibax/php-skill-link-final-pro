import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { getNotifications, getUnreadCount, markNotificationAsRead, markAllAsRead } from '@/services/notificationService'

const NotificationContext = createContext(null)

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [isConnected, setIsConnected] = useState(false)

  // Load notifications from API
  const loadNotifications = useCallback(async () => {
    if (!user?.id) return

    setLoading(true)
    try {
      const [notificationsList, countData] = await Promise.all([
        getNotifications(user.id),
        getUnreadCount(user.id)
      ])

      // Ensure we have arrays
      const notificationsArray = Array.isArray(notificationsList) ? notificationsList : []
      const count = countData?.count ?? countData ?? 0

      setNotifications(notificationsArray)
      setUnreadCount(count)
    } catch (error) {
      console.error('Error loading notifications:', error)
      setNotifications([])
      setUnreadCount(0)
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  // Load notifications on mount and when user changes
  useEffect(() => {
    loadNotifications()
  }, [loadNotifications])

  // Listen for real-time notifications from WebSocket
  useEffect(() => {
    if (!user?.id) return

    const handleRealtimeNotification = (event) => {
      const notification = event.detail

      // Add notification to state if it doesn't exist
      setNotifications(prev => {
        const exists = prev.some(n => n.id === notification.id)
        if (exists) return prev
        return [notification, ...prev]
      })

      // Increment unread count if notification is unread
      if (!notification.is_read) {
        setUnreadCount(prev => prev + 1)
      }
    }

    // Listen for WebSocket connection status
    const handleWebSocketStatus = (event) => {
      setIsConnected(event.detail.connected)
    }

    window.addEventListener('realtime-notification', handleRealtimeNotification)
    window.addEventListener('websocket-status', handleWebSocketStatus)

    return () => {
      window.removeEventListener('realtime-notification', handleRealtimeNotification)
      window.removeEventListener('websocket-status', handleWebSocketStatus)
    }
  }, [user?.id])

  // Mark notification as read
  const markAsRead = useCallback(async (notificationId) => {
    try {
      await markNotificationAsRead(notificationId)
      
      // Update local state
      setNotifications(prev =>
        prev.map(n =>
          n.id === notificationId ? { ...n, is_read: true } : n
        )
      )
      
      // Decrement unread count
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch (error) {
      console.error('Error marking notification as read:', error)
    }
  }, [])

  // Mark all notifications as read
  const markAllAsReadHandler = useCallback(async () => {
    if (!user?.id) return

    try {
      await markAllAsRead(user.id)
      
      // Update local state
      setNotifications(prev =>
        prev.map(n => ({ ...n, is_read: true }))
      )
      
      setUnreadCount(0)
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
    }
  }, [user?.id])

  // Refresh notifications
  const refreshNotifications = useCallback(() => {
    loadNotifications()
  }, [loadNotifications])

  const value = {
    notifications,
    unreadCount,
    loading,
    isConnected,
    markAsRead,
    markAllAsRead: markAllAsReadHandler,
    refreshNotifications
  }

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  )
}

export const useNotifications = () => {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider')
  }
  return context
}

