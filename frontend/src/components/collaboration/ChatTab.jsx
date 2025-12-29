import { useState, useEffect, useRef } from 'react'
import { Send, Paperclip, Smile, Image as ImageIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { motion, AnimatePresence } from 'framer-motion'
import { useWebSocket } from '@/hooks/useWebSocket'
import { useAuth } from '@/hooks/useAuth'
import { api } from '@/lib/api'
import { showError } from '@/lib/toast'

const ChatTab = ({ projectId, currentUserId, members }) => {
  const { user, token } = useAuth()
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [typing, setTyping] = useState(false)
  const [typingUsers, setTypingUsers] = useState([])
  const messagesEndRef = useRef(null)
  const chatWebSocket = useRef(null)
  const { sendMessage: sendWSMessage } = useWebSocket(user?.id, token)

  useEffect(() => {
    loadMessages()
    connectChatWebSocket()

    return () => {
      if (chatWebSocket.current) {
        chatWebSocket.current.close()
      }
    }
  }, [projectId])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const loadMessages = async () => {
    try {
      // TODO: Implement API endpoint for project messages
      // For now, we'll use a mock structure
      const response = await api.get(`/projects/${projectId}/messages`)
      setMessages(response.data || [])
    } catch (error) {
      // Silently handle 404/501 errors (feature not implemented yet)
      if (error.message?.includes('Route not found') || error.message?.includes('not yet implemented')) {
        setMessages([])
        return
      }
      console.error('Error loading messages:', error)
      setMessages([])
    }
  }

  const connectChatWebSocket = () => {
    if (!token) return

    const wsUrl = `ws://localhost:8080/chat?token=${encodeURIComponent(token)}&project_id=${projectId}`
    
    try {
      const ws = new WebSocket(wsUrl)
      
      ws.onopen = () => {
        console.log('Chat WebSocket connected')
        // Join project chat room
        ws.send(JSON.stringify({
          type: 'join_project',
          project_id: projectId
        }))
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          
          if (data.type === 'message') {
            setMessages(prev => [...prev, data.message])
          } else if (data.type === 'typing') {
            if (data.user_id !== currentUserId) {
              setTypingUsers(prev => {
                const filtered = prev.filter(u => u.id !== data.user_id)
                if (data.typing) {
                  return [...filtered, { id: data.user_id, name: data.user_name }]
                }
                return filtered
              })
            }
          } else if (data.type === 'system') {
            // System messages (user joined, left, etc.)
            setMessages(prev => [...prev, {
              id: Date.now(),
              type: 'system',
              message: data.message,
              created_at: new Date().toISOString()
            }])
          }
        } catch (error) {
          console.error('Error parsing chat message:', error)
        }
      }

      ws.onerror = (error) => {
        console.error('Chat WebSocket error:', error)
      }

      ws.onclose = () => {
        console.log('Chat WebSocket disconnected')
        // Attempt to reconnect after 3 seconds
        setTimeout(() => {
          if (chatWebSocket.current?.readyState === WebSocket.CLOSED) {
            connectChatWebSocket()
          }
        }, 3000)
      }

      chatWebSocket.current = ws
    } catch (error) {
      console.error('Error connecting to chat WebSocket:', error)
    }
  }

  const sendMessage = async () => {
    if (!newMessage.trim()) return

    const messageData = {
      project_id: projectId,
      message: newMessage.trim(),
      type: 'text'
    }

    try {
      // Send via API (persistent storage)
      const response = await api.post(`/projects/${projectId}/messages`, messageData)
      
      // Also send via WebSocket for real-time delivery
      if (chatWebSocket.current?.readyState === WebSocket.OPEN) {
        chatWebSocket.current.send(JSON.stringify({
          type: 'message',
          project_id: projectId,
          message: {
            ...response.data,
            user: user
          }
        }))
      }

      // Add to local state immediately
      setMessages(prev => [...prev, {
        ...response.data,
        user: user
      }])
      
      setNewMessage('')
      setTyping(false)
    } catch (error) {
      console.error('Error sending message:', error)
      showError('Failed to send message')
    }
  }

  const handleTyping = () => {
    if (!typing && newMessage.trim()) {
      setTyping(true)
      if (chatWebSocket.current?.readyState === WebSocket.OPEN) {
        chatWebSocket.current.send(JSON.stringify({
          type: 'typing',
          project_id: projectId,
          typing: true
        }))
      }
    }

    // Stop typing indicator after 3 seconds of no typing
    setTimeout(() => {
      setTyping(false)
      if (chatWebSocket.current?.readyState === WebSocket.OPEN) {
        chatWebSocket.current.send(JSON.stringify({
          type: 'typing',
          project_id: projectId,
          typing: false
        }))
      }
    }, 3000)
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const formatTime = (dateString) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now - date
    const minutes = Math.floor(diff / 60000)

    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`
    return date.toLocaleDateString()
  }

  const getUserById = (userId) => {
    return members.find(m => (m.user?.id || m.user_id) === userId)?.user || 
           members.find(m => m.id === userId)
  }

  return (
    <div className="flex flex-col h-full bg-white dark:bg-background rounded-lg border border-gray-200 dark:border-border">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <AnimatePresence>
          {messages.map((message) => {
            const isCurrentUser = (message.user_id || message.user?.id) === currentUserId
            const messageUser = message.user || getUserById(message.user_id)
            const isSystem = message.type === 'system'

            if (isSystem) {
              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center text-sm text-gray-500 dark:text-gray-400 italic py-2"
                >
                  {message.message}
                </motion.div>
              )
            }

            return (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`flex gap-2 max-w-[75%] ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'}`}>
                  {!isCurrentUser && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                      {messageUser?.full_name?.charAt(0) || 'U'}
                    </div>
                  )}
                  <div className={`rounded-2xl px-4 py-2 ${
                    isCurrentUser
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white'
                  }`}>
                    {!isCurrentUser && (
                      <div className="text-xs font-semibold mb-1 opacity-80">
                        {messageUser?.full_name || 'Unknown User'}
                      </div>
                    )}
                    <p className="text-sm whitespace-pre-wrap">{message.message || message.content}</p>
                    <div className={`text-xs mt-1 ${isCurrentUser ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'}`}>
                      {formatTime(message.created_at)}
                    </div>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>

        {/* Typing Indicator */}
        {typingUsers.length > 0 && (
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 italic">
            {typingUsers.map(u => u.name).join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t border-gray-200 dark:border-border p-4">
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Input
              value={newMessage}
              onChange={(e) => {
                setNewMessage(e.target.value)
                handleTyping()
              }}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendMessage()
                }
              }}
              placeholder="Type a message..."
              className="bg-white dark:bg-background"
            />
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="flex-shrink-0"
            title="Attach file"
          >
            <Paperclip className="w-5 h-5" />
          </Button>
          <Button
            onClick={sendMessage}
            disabled={!newMessage.trim()}
            className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white"
          >
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  )
}

export default ChatTab

