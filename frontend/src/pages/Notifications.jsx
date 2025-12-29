import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  MessageCircle, 
  UserPlus, 
  CheckCircle, 
  Bell, 
  FileText, 
  Calendar, 
  ArrowLeft,
  CheckCheck,
  Sparkles,
  Clock,
  Award,
  Folder,
  X,
  MoreVertical,
  Trash2,
  Settings
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import BottomNav from '@/components/layout/BottomNav'
import { getNotifications, markNotificationAsRead, markAllAsRead, deleteNotification } from '@/services/notificationService'
import { useAuth } from '@/hooks/useAuth'
import { useNotifications } from '@/context/NotificationContext'
import { showSuccess, showError } from '@/lib/toast'

const Notifications = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { unreadCount, refreshNotifications } = useNotifications()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [markingAllRead, setMarkingAllRead] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [notificationToDelete, setNotificationToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    console.log('Notifications page mounted, user:', user?.id)
    if (user?.id) {
      loadNotifications()
    }
  }, [user?.id])

  // Listen for real-time notifications from WebSocket
  useEffect(() => {
    if (!user?.id) return

    // Listen for custom event from WebSocket hook
    const handleRealtimeNotification = (event) => {
      const notification = event.detail
      // Add to notifications list
      setNotifications(prev => {
        // Check if notification already exists (avoid duplicates)
        const exists = prev.some(n => n.id === notification.id)
        if (exists) return prev
        return [notification, ...prev]
      })
    }

    window.addEventListener('realtime-notification', handleRealtimeNotification)
    
    return () => {
      window.removeEventListener('realtime-notification', handleRealtimeNotification)
    }
  }, [user?.id])

  const loadNotifications = async () => {
    if (!user?.id) {
      setLoading(false)
      return
    }
    
    setLoading(true)
    try {
      // Always load ALL notifications, filtering will be done in filteredNotifications
      let notificationsList = await getNotifications(user.id)
      
      // Ensure we have an array
      notificationsList = Array.isArray(notificationsList) ? notificationsList : []
      
      console.log('Loaded notifications:', notificationsList.length, notificationsList)
      console.log('First notification sample:', notificationsList[0])
      console.log('Notification fields:', notificationsList.length > 0 ? Object.keys(notificationsList[0]) : 'No notifications')
      console.log('Project notifications:', notificationsList.filter(n => n.type && n.type.includes('project')).length)
      
      setNotifications(notificationsList)
    } catch (error) {
      console.error('Error loading notifications:', error)
      // Fallback to empty array if API fails
      setNotifications([])
    } finally {
      setLoading(false)
    }
  }

  const formatTimestamp = (createdAt) => {
    if (!createdAt) return 'Just now'
    
    const date = new Date(createdAt)
    const now = new Date()
    const diffInSeconds = Math.floor((now - date) / 1000)
    
    if (diffInSeconds < 60) return 'Just now'
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`
    
    return date.toLocaleDateString()
  }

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
      case 'invitation':
      case 'project_invite':
      case 'project_join_request':
        return Folder
      case 'task':
      case 'task_assigned':
        return FileText
      case 'comment':
      case 'mention':
      case 'message':
        return MessageCircle
      case 'deadline':
        return Clock
      case 'approval':
        return CheckCircle
      case 'project_update':
        return Sparkles
      case 'match':
        return Award
      default:
        return Bell
    }
  }

  const getNotificationColor = (type) => {
    switch (type) {
      case 'session_created':
      case 'session_scheduled':
      case 'session_updated':
      case 'session_cancelled':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
      case 'mentorship_request':
      case 'mentorship_accepted':
        return 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400'
      case 'project_invite':
      case 'project_join_request':
      case 'project_update':
        return 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
      case 'task_assigned':
        return 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400'
      case 'message':
        return 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'
      default:
        return 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
    }
  }

  const groupedNotifications = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    const todayNotifs = notifications.filter((n) => {
      if (!n.created_at) {
        console.warn('Notification missing created_at:', n)
        return false
      }
      const notifDate = new Date(n.created_at)
      if (isNaN(notifDate.getTime())) {
        console.warn('Invalid date for notification:', n.created_at, n)
        return false
      }
      return notifDate >= today
    })

    const yesterdayNotifs = notifications.filter((n) => {
      if (!n.created_at) return false
      const notifDate = new Date(n.created_at)
      if (isNaN(notifDate.getTime())) return false
      return notifDate >= yesterday && notifDate < today
    })

    const olderNotifs = notifications.filter((n) => {
      if (!n.created_at) return false
      const notifDate = new Date(n.created_at)
      if (isNaN(notifDate.getTime())) return false
      return notifDate < yesterday
    })

    console.log('Grouped notifications:', {
      total: notifications.length,
      today: todayNotifs.length,
      yesterday: yesterdayNotifs.length,
      older: olderNotifs.length
    })

    return { today: todayNotifs, yesterday: yesterdayNotifs, older: olderNotifs }
  }, [notifications])

  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      try {
        await markNotificationAsRead(notification.id)
        setNotifications(
          notifications.map((n) =>
            n.id === notification.id ? { ...n, is_read: true } : n
          )
        )
        refreshNotifications()
      } catch (error) {
        console.error('Error marking notification as read:', error)
      }
    }

    // Navigate based on notification link or type
    if (notification.link) {
      navigate(notification.link)
    } else if (notification.project) {
      navigate(`/projects/${notification.project_id || ''}`)
    } else if (notification.type === 'task_assigned' && notification.link) {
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
        default:
          // Stay on page
          break
      }
    }
  }

  const handleMarkAllAsRead = async () => {
    if (!user?.id) return
    
    setMarkingAllRead(true)
    try {
      await markAllAsRead(user.id)
      setNotifications(notifications.map(n => ({ ...n, is_read: true })))
      refreshNotifications()
      showSuccess('All notifications marked as read')
    } catch (error) {
      console.error('Error marking all as read:', error)
      showError('Failed to mark all notifications as read')
    } finally {
      setMarkingAllRead(false)
    }
  }

  const handleDeleteClick = (notification, e) => {
    e.stopPropagation()
    setNotificationToDelete(notification)
    setDeleteConfirmOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!notificationToDelete) return
    
    setDeleting(true)
    try {
      await deleteNotification(notificationToDelete.id)
      setNotifications(notifications.filter(n => n.id !== notificationToDelete.id))
      refreshNotifications()
      showSuccess('Notification deleted')
      setDeleteConfirmOpen(false)
      setNotificationToDelete(null)
    } catch (error) {
      console.error('Error deleting notification:', error)
      showError('Failed to delete notification')
    } finally {
      setDeleting(false)
    }
  }

  const handleCancelDelete = () => {
    setDeleteConfirmOpen(false)
    setNotificationToDelete(null)
  }

  // Show loading state if user is not loaded yet
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-blue-900 dark:to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 dark:border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-white/70">Loading notifications...</p>
        </div>
      </div>
    )
  }

  const unreadNotifications = notifications.filter(n => !n.is_read)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-blue-900 dark:to-slate-900 pb-20 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-700/50 shadow-md">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="hover:bg-slate-100 dark:hover:bg-white/10 rounded-xl transition-all duration-200"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 dark:from-white dark:via-blue-100 dark:to-indigo-100 bg-clip-text text-transparent">
                  Notifications
                </h1>
                {unreadCount > 0 && (
                  <motion.p
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm font-medium text-slate-600 dark:text-slate-400 mt-1 flex items-center gap-2"
                  >
                    <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
                    {unreadCount} unread notification{unreadCount > 1 ? 's' : ''}
                  </motion.p>
                )}
              </div>
            </div>
            {unreadNotifications.length > 0 && (
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleMarkAllAsRead}
                  disabled={markingAllRead}
                  className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg px-4 py-2 font-semibold transition-all duration-200"
                >
                  {markingAllRead ? (
                    <span className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                      Marking...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <CheckCheck className="w-4 h-4" />
                      Mark all read
                    </span>
                  )}
                </Button>
              </motion.div>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {loading ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 border-4 border-blue-500 dark:border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-600 dark:text-white/70">Loading notifications...</p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Today */}
            {groupedNotifications.today.length > 0 && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
              >
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-1.5 h-8 bg-gradient-to-b from-blue-500 to-indigo-500 rounded-full shadow-lg shadow-blue-500/50"></div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Today</h2>
                  <span className="px-3 py-1 text-xs font-bold bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-blue-900/40 dark:to-indigo-900/40 text-blue-700 dark:text-blue-300 rounded-full shadow-sm">
                    {groupedNotifications.today.length}
                  </span>
                </div>
                <div className="space-y-4">
                  {groupedNotifications.today.map((notification, index) => (
                    <NotificationCard
                      key={notification.id}
                      notification={notification}
                      onClick={() => handleNotificationClick(notification)}
                      onDelete={(e) => handleDeleteClick(notification, e)}
                      icon={getNotificationIcon(notification.type)}
                      iconColor={getNotificationColor(notification.type)}
                      formatTimestamp={formatTimestamp}
                      index={index}
                    />
                  ))}
                </div>
              </motion.section>
            )}

            {/* Yesterday */}
            {groupedNotifications.yesterday.length > 0 && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.4 }}
              >
                <div className="flex items-center gap-3 mb-5 mt-8">
                  <div className="w-1.5 h-8 bg-gradient-to-b from-slate-400 to-slate-500 dark:from-slate-600 dark:to-slate-700 rounded-full"></div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Yesterday</h2>
                  <span className="px-3 py-1 text-xs font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-full shadow-sm">
                    {groupedNotifications.yesterday.length}
                  </span>
                </div>
                <div className="space-y-4">
                  {groupedNotifications.yesterday.map((notification, index) => (
                    <NotificationCard
                      key={notification.id}
                      notification={notification}
                      onClick={() => handleNotificationClick(notification)}
                      onDelete={(e) => handleDeleteClick(notification, e)}
                      icon={getNotificationIcon(notification.type)}
                      iconColor={getNotificationColor(notification.type)}
                      formatTimestamp={formatTimestamp}
                      index={index}
                    />
                  ))}
                </div>
              </motion.section>
            )}

            {/* Older */}
            {groupedNotifications.older.length > 0 && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.4 }}
              >
                <div className="flex items-center gap-3 mb-5 mt-8">
                  <div className="w-1.5 h-8 bg-gradient-to-b from-slate-300 to-slate-400 dark:from-slate-700 dark:to-slate-800 rounded-full"></div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Older</h2>
                  <span className="px-3 py-1 text-xs font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-full shadow-sm">
                    {groupedNotifications.older.length}
                  </span>
                </div>
                <div className="space-y-4">
                  {groupedNotifications.older.map((notification, index) => (
                    <NotificationCard
                      key={notification.id}
                      notification={notification}
                      onClick={() => handleNotificationClick(notification)}
                      onDelete={(e) => handleDeleteClick(notification, e)}
                      icon={getNotificationIcon(notification.type)}
                      iconColor={getNotificationColor(notification.type)}
                      formatTimestamp={formatTimestamp}
                      index={index}
                    />
                  ))}
                </div>
              </motion.section>
            )}

            {/* Show all notifications if date grouping fails or if no date sections have items */}
            {(groupedNotifications.today.length === 0 && 
              groupedNotifications.yesterday.length === 0 && 
              groupedNotifications.older.length === 0 && 
              notifications.length > 0) && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-1.5 h-8 bg-gradient-to-b from-blue-500 to-indigo-500 rounded-full shadow-lg shadow-blue-500/50"></div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">All Notifications</h2>
                  <span className="px-3 py-1 text-xs font-bold bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-blue-900/40 dark:to-indigo-900/40 text-blue-700 dark:text-blue-300 rounded-full shadow-sm">
                    {notifications.length}
                  </span>
                </div>
                <div className="space-y-4">
                  {notifications.map((notification, index) => (
                    <NotificationCard
                      key={notification.id}
                      notification={notification}
                      onClick={() => handleNotificationClick(notification)}
                      onDelete={(e) => handleDeleteClick(notification, e)}
                      icon={getNotificationIcon(notification.type)}
                      iconColor={getNotificationColor(notification.type)}
                      formatTimestamp={formatTimestamp}
                      index={index}
                    />
                  ))}
                </div>
              </motion.section>
            )}

            {notifications.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="flex flex-col items-center justify-center py-20 px-4"
              >
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.2, duration: 0.4 }}
                  className="relative mb-8"
                >
                  <div className="w-32 h-32 mx-auto rounded-full bg-gradient-to-br from-blue-100 via-indigo-100 to-purple-100 dark:from-blue-900/30 dark:via-indigo-900/30 dark:to-purple-900/30 flex items-center justify-center shadow-lg">
                    <Bell className="w-16 h-16 text-blue-500 dark:text-blue-400" strokeWidth={1.5} />
                  </div>
                  <motion.div
                    animate={{
                      scale: [1, 1.1, 1],
                      opacity: [0.5, 0.8, 0.5]
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                    className="absolute inset-0 rounded-full bg-blue-400/20 dark:bg-blue-500/20 blur-xl"
                  />
                </motion.div>
                
                <motion.h3
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="text-2xl font-bold text-slate-900 dark:text-white mb-3"
                >
                  No notifications yet
                </motion.h3>
                
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="text-slate-600 dark:text-slate-400 mb-8 max-w-md text-center leading-relaxed"
                >
                  You'll see notifications here when you receive them. Stay tuned for updates on your projects, tasks, and collaborations!
                </motion.p>
                
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  <Button
                    onClick={() => navigate('/')}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 px-8 py-6 text-base font-semibold rounded-xl"
                  >
                    Go to Dashboard
                  </Button>
                </motion.div>
              </motion.div>
            )}
          </div>
        )}
      </main>

      <BottomNav />

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="bg-white dark:bg-slate-800 border-0 shadow-2xl max-w-md overflow-hidden">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
            className="relative"
          >
            {/* Decorative gradient background */}
            <div className="absolute inset-0 bg-gradient-to-br from-red-50 via-orange-50 to-amber-50 dark:from-red-900/20 dark:via-orange-900/20 dark:to-amber-900/20 opacity-50"></div>
            
            <DialogHeader className="relative z-10 pb-4">
              <div className="flex items-center justify-center mb-4">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
                  className="w-20 h-20 rounded-full bg-gradient-to-br from-red-100 to-orange-100 dark:from-red-900/40 dark:to-orange-900/40 flex items-center justify-center shadow-lg"
                >
                  <motion.div
                    animate={{ 
                      rotate: [0, -10, 10, -10, 0],
                      scale: [1, 1.1, 1]
                    }}
                    transition={{ duration: 0.5 }}
                  >
                    <Trash2 className="w-10 h-10 text-red-500 dark:text-red-400" strokeWidth={2} />
                  </motion.div>
                </motion.div>
              </div>
              
              <DialogTitle className="text-2xl font-bold text-center text-slate-900 dark:text-white mb-2">
                Delete Notification?
              </DialogTitle>
              
              <DialogDescription className="text-center text-slate-600 dark:text-slate-300 text-base leading-relaxed px-4">
                Are you sure you want to delete this notification? This action cannot be undone.
              </DialogDescription>

              {notificationToDelete && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="mt-4 p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-slate-200 dark:border-slate-600"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/40 dark:to-indigo-900/40 flex items-center justify-center flex-shrink-0">
                      {(() => {
                        const Icon = getNotificationIcon(notificationToDelete.type)
                        return <Icon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      })()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-white text-sm mb-1 line-clamp-1">
                        {notificationToDelete.title || 'Notification'}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {notificationToDelete.message}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </DialogHeader>

            <DialogFooter className="relative z-10 flex-col sm:flex-row gap-3 pt-6">
              <Button
                variant="outline"
                onClick={handleCancelDelete}
                disabled={deleting}
                className="w-full sm:w-auto border-2 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 font-semibold px-6 py-2.5 rounded-lg transition-all duration-200"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="w-full sm:w-auto bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white font-semibold px-6 py-2.5 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deleting ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Deleting...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </span>
                )}
              </Button>
            </DialogFooter>
          </motion.div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

const NotificationCard = ({ notification, onClick, onDelete, icon: Icon, iconColor, formatTimestamp, index }) => {
  const [showDelete, setShowDelete] = useState(false)
  const formatTime = (createdAt) => {
    if (!createdAt) return 'Just now'
    
    const date = new Date(createdAt)
    const now = new Date()
    const diffInSeconds = Math.floor((now - date) / 1000)
    
    if (diffInSeconds < 60) return 'Just now'
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} min ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const isUnread = !notification.is_read

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03, duration: 0.3 }}
      onHoverStart={() => setShowDelete(true)}
      onHoverEnd={() => setShowDelete(false)}
      whileHover={{ y: -2 }}
      className="group"
    >
      <Card
        className={`relative overflow-hidden bg-white dark:bg-slate-800/80 backdrop-blur-sm border cursor-pointer transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/10 dark:hover:shadow-blue-500/20 ${
          isUnread 
            ? 'border-blue-500/60 dark:border-blue-400/60 bg-gradient-to-r from-blue-50/80 via-white to-white dark:from-blue-900/20 dark:via-slate-800/80 dark:to-slate-800/80 shadow-md shadow-blue-500/10' 
            : 'border-slate-200 dark:border-slate-700/50 hover:border-slate-300 dark:hover:border-slate-600'
        }`}
        onClick={onClick}
      >
        {isUnread && (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            transition={{ duration: 0.3 }}
            className="absolute top-0 left-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500"
          />
        )}
        
        <CardContent className="p-5">
          <div className="flex items-start gap-4">
            {/* Icon with enhanced styling */}
            <motion.div
              whileHover={{ scale: 1.1, rotate: 5 }}
              transition={{ type: "spring", stiffness: 300 }}
              className={`relative w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-md transition-all duration-300 ${
                iconColor 
                  ? iconColor.split(' ').filter(c => c.startsWith('bg-')).join(' ') || 'bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-800'
                  : 'bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-800'
              }`}
            >
              <Icon className={`w-7 h-7 ${
                iconColor 
                  ? iconColor.split(' ').filter(c => c.startsWith('text-')).join(' ') || 'text-slate-600 dark:text-slate-400'
                  : 'text-slate-600 dark:text-slate-400'
              }`} strokeWidth={2} />
              {isUnread && (
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full border-2 border-white dark:border-slate-800"
                />
              )}
            </motion.div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-3 mb-2">
                {notification.title && (
                  <h3 className={`font-bold text-base leading-tight ${
                    isUnread 
                      ? 'text-slate-900 dark:text-white' 
                      : 'text-slate-700 dark:text-slate-300'
                  }`}>
                    {notification.title}
                  </h3>
                )}
                {isUnread && (
                  <motion.div
                    animate={{ scale: [1, 1.2, 1], opacity: [1, 0.7, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="w-2.5 h-2.5 bg-blue-500 rounded-full flex-shrink-0 mt-1.5 shadow-lg shadow-blue-500/50"
                  />
                )}
              </div>
              
              <p className={`text-sm mb-3 leading-relaxed ${
                isUnread 
                  ? 'text-slate-700 dark:text-slate-200 font-medium' 
                  : 'text-slate-600 dark:text-slate-400'
              }`}>
                {notification.message}
              </p>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {formatTimestamp ? formatTimestamp(notification.created_at) : formatTime(notification.created_at)}
                  </p>
                </div>
                
                <AnimatePresence>
                  {showDelete && (
                    <motion.button
                      initial={{ opacity: 0, scale: 0.8, x: 10 }}
                      animate={{ opacity: 1, scale: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.8, x: 10 }}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={onDelete}
                      className="p-2 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors group/delete"
                      title="Delete notification"
                    >
                      <Trash2 className="w-4 h-4 text-red-500 dark:text-red-400 group-hover/delete:text-red-600 dark:group-hover/delete:text-red-300 transition-colors" />
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

export default Notifications


