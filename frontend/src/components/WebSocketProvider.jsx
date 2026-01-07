import { useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useWebSocket } from '@/hooks/useWebSocket'
import { getAuthToken } from '@/lib/auth'

/**
 * WebSocket Provider Component
 * Initializes WebSocket connection for real-time notifications
 * Should be placed inside AuthProvider to access user data
 */
const WebSocketProvider = ({ children }) => {
  const { user } = useAuth()
  const token = getAuthToken()

  // Initialize WebSocket connection
  const { isConnected, notifications } = useWebSocket(user?.id, token)

  // Log connection status (for debugging)
  useEffect(() => {
    if (user?.id) {
      console.log('WebSocket connection status:', isConnected ? 'Connected' : 'Disconnected')
    }
  }, [isConnected, user?.id])

  // The WebSocket hook handles all the real-time notification logic
  // We just need to render children
  return <>{children}</>
}

export default WebSocketProvider


























