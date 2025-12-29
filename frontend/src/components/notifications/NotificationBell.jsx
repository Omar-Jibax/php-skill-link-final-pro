import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, X, Check, MessageCircle, Calendar, UserPlus, CheckCircle2, FileText, Folder, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useNotifications } from '@/context/NotificationContext'

const NotificationBell = ({ className = '' }) => {
  const navigate = useNavigate()
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications()
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // Get icon for notification type
  const getNotificationIcon = (type) => {
    switch (type) {
      case 'session_created':
      case 'session_scheduled':
      case 'session_updated':
      case 'session_cancelled':
        return Calendar
      case 'mentorship_request':
      case 'mentorship_accepted':
      case 'mentorship_rejected':
        return UserPlus
      case 'message':
        return MessageCircle
      case 'project_invite':
      case 'project_join_request':
        return Folder
      case 'task_assigned':
        return CheckCircle2
      default:
        return Bell
    }
  }

  // Format timestamp
  const formatTimestamp = (createdAt) => {
    if (!createdAt) return 'Just now'

    const date = new Date(createdAt)
    const now = new Date()
    const diffInSeconds = Math.floor((now - date) / 1000)

    if (diffInSeconds < 60) return 'Just now'
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} min ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`

    return date.toLocaleDateString()
  }

  // Handle notification click
  const handleNotificationClick = async (notification) => {
    // Mark as read
    if (!notification.is_read) {
      await markAsRead(notification.id)
    }

    // Navigate based on link or type
    if (notification.link) {
      navigate(notification.link)
    } else {
      // Default navigation based on type
      switch (notification.type) {
        case 'session_created':
        case 'session_scheduled':
        case 'session_updated':
        case 'session_cancelled':
          navigate('/sessions')
          break
        case 'mentorship_request':
          navigate('/mentorship/requests')
          break
        case 'mentorship_accepted':
          navigate('/mentorship/mentees')
          break
        case 'mentorship_rejected':
          navigate('/mentors')
          break
        case 'project_invite':
        case 'project_join_request':
          navigate('/projects')
          break
        case 'message':
          navigate('/messages')
          break
        default:
          navigate('/notifications')
      }
    }

    setIsOpen(false)
  }

  // Get latest notifications (newest first, limit to 10)
  const latestNotifications = notifications
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 10)

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <Button
        variant="ghost"
        size="icon"
        className={`relative ${className || ''} hover:bg-slate-100 dark:hover:bg-white/10 rounded-lg transition-all`}
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center px-1 border-2 border-white dark:border-background"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </motion.span>
        )}
      </Button>

      {/* Dropdown Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute right-0 mt-2 w-96 max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-gray-200 dark:border-slate-700 z-50 max-h-[600px] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-slate-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Notifications
                {unreadCount > 0 && (
                  <span className="ml-2 text-sm font-normal text-gray-500 dark:text-gray-400">
                    ({unreadCount} unread)
                  </span>
                )}
              </h3>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={markAllAsRead}
                    className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
                  >
                    Mark all read
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsOpen(false)}
                  className="h-8 w-8"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Notifications List */}
            <div className="overflow-y-auto flex-1">
              {latestNotifications.length === 0 ? (
                <div className="p-8 text-center">
                  <Bell className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-3" />
                  <p className="text-gray-600 dark:text-gray-400">No notifications yet</p>
                  <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                    You'll see notifications here when you receive them
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-200 dark:divide-slate-700">
                  {latestNotifications.map((notification) => {
                    const Icon = getNotificationIcon(notification.type)
                    const isUnread = !notification.is_read

                    return (
                      <motion.div
                        key={notification.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors ${
                          isUnread ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''
                        }`}
                        onClick={() => handleNotificationClick(notification)}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                              isUnread
                                ? 'bg-blue-100 dark:bg-blue-900/30'
                                : 'bg-gray-100 dark:bg-slate-700'
                            }`}
                          >
                            <Icon
                              className={`w-5 h-5 ${
                                isUnread
                                  ? 'text-blue-600 dark:text-blue-400'
                                  : 'text-gray-600 dark:text-gray-400'
                              }`}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            {notification.title && (
                              <p
                                className={`font-semibold mb-1 ${
                                  isUnread
                                    ? 'text-gray-900 dark:text-white'
                                    : 'text-gray-700 dark:text-gray-300'
                                }`}
                              >
                                {notification.title}
                              </p>
                            )}
                            <p
                              className={`text-sm mb-2 ${
                                isUnread
                                  ? 'text-gray-800 dark:text-gray-200'
                                  : 'text-gray-600 dark:text-gray-400'
                              }`}
                            >
                              {notification.message}
                            </p>
                            <div className="flex items-center justify-between">
                              <p className="text-xs text-gray-500 dark:text-gray-500">
                                {formatTimestamp(notification.created_at)}
                              </p>
                              {isUnread && (
                                <div className="w-2 h-2 bg-blue-500 rounded-full" />
                              )}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            {latestNotifications.length > 0 && (
              <div className="p-3 border-t border-gray-200 dark:border-slate-700">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
                  onClick={() => {
                    navigate('/notifications')
                    setIsOpen(false)
                  }}
                >
                  View all notifications
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default NotificationBell

