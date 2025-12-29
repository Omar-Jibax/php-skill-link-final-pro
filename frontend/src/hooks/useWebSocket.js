import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

/**
 * WebSocket Hook for Real-time Notifications
 * Manages WebSocket connection and handles real-time notification delivery
 */
export const useWebSocket = (userId, token) => {
  const [isConnected, setIsConnected] = useState(false)
  const [notifications, setNotifications] = useState([])
  const wsRef = useRef(null)
  const reconnectTimeoutRef = useRef(null)
  const reconnectAttempts = useRef(0)
  const maxReconnectAttempts = 5

  useEffect(() => {
    if (!userId || !token) {
      return
    }

    // WebSocket server URL
    const wsUrl = `ws://localhost:8080?token=${encodeURIComponent(token)}`
    
    console.log('Connecting to WebSocket server...')

    // Create WebSocket connection
    const ws = new WebSocket(wsUrl)

    ws.onopen = () => {
      console.log('WebSocket connected')
      setIsConnected(true)
      reconnectAttempts.current = 0
    }

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        
        if (data.type === 'connected') {
          console.log('WebSocket connection confirmed:', data.message)
          return
        }

        if (data.type === 'notification' && data.data) {
          const notification = data.data
          
          // Add notification to state
          setNotifications(prev => [notification, ...prev])
          
          // Dispatch custom event for other components to listen
          window.dispatchEvent(new CustomEvent('realtime-notification', {
            detail: notification
          }))
          
          // Show toast notification
          const notificationType = notification.type || 'system'
          
          switch (notificationType) {
            case 'task_assigned':
              toast.info(notification.title || 'Task Assigned', {
                description: notification.message,
                duration: 5000,
              })
              break
            case 'project_invite':
              toast.success(notification.title || 'Project Invitation', {
                description: notification.message,
                duration: 5000,
              })
              break
            case 'project_update':
              toast.info(notification.title || 'Project Update', {
                description: notification.message,
                duration: 5000,
              })
              break
            case 'match':
              toast.success(notification.title || 'New Match', {
                description: notification.message,
                duration: 5000,
              })
              break
            default:
              toast.info(notification.title || 'Notification', {
                description: notification.message,
                duration: 4000,
              })
          }
        } else if (data.type === 'pong') {
          // Handle pong response
          console.log('Received pong')
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error)
      }
    }

    ws.onerror = (error) => {
      console.error('WebSocket error:', error)
      setIsConnected(false)
    }

    ws.onclose = () => {
      console.log('WebSocket disconnected')
      setIsConnected(false)
      
      // Attempt to reconnect
      if (reconnectAttempts.current < maxReconnectAttempts) {
        reconnectAttempts.current++
        const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000) // Exponential backoff, max 30s
        
        console.log(`Reconnecting in ${delay}ms (attempt ${reconnectAttempts.current}/${maxReconnectAttempts})...`)
        
        reconnectTimeoutRef.current = setTimeout(() => {
          // Reconnect by creating a new WebSocket
          wsRef.current = new WebSocket(wsUrl)
        }, delay)
      } else {
        console.error('Max reconnection attempts reached')
        toast.error('Real-time notifications unavailable', {
          description: 'Please refresh the page to reconnect',
        })
      }
    }

    wsRef.current = ws

    // Cleanup function
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
      if (wsRef.current) {
        wsRef.current.close()
      }
    }
  }, [userId, token])

  // Send ping to keep connection alive
  useEffect(() => {
    if (!isConnected || !wsRef.current) return

    const pingInterval = setInterval(() => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'ping' }))
      }
    }, 30000) // Send ping every 30 seconds

    return () => clearInterval(pingInterval)
  }, [isConnected])

  return {
    isConnected,
    notifications,
    sendMessage: (message) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify(message))
      }
    }
  }
}

