import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Search, Plus, Bell, AlertCircle, Info, CheckCircle, XCircle, Calendar, User, X, Users, Send, Link as LinkIcon, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog'
import AdminPageLayout from '@/layouts/AdminPageLayout'
import { getAllNotifications, createBulkNotifications, deleteNotification } from '@/services/notificationService'
import { getUsersAdmin } from '@/services/adminService'
import { useAuth } from '@/hooks/useAuth'
import { showSuccess, showError } from '@/lib/toast'
import { useConfirmation } from '@/components/ui/ConfirmationDialog'

const ManageNotifications = () => {
  const { user } = useAuth()
  const { showConfirm, ConfirmationDialog } = useConfirmation()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [timeFilter, setTimeFilter] = useState('all') // 'all', '24h', '7d', '30d'
  const [limitFilter, setLimitFilter] = useState(null) // null = all, or number
  const [deletingId, setDeletingId] = useState(null)
  
  // Notification creation dialog state
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [notificationForm, setNotificationForm] = useState({
    title: '',
    message: '',
    type: 'announcement',
    link: '',
    recipientType: 'all', // 'all' or 'specific'
    selectedUserIds: []
  })
  const [users, setUsers] = useState([])
  const [userSearchQuery, setUserSearchQuery] = useState('')
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [sending, setSending] = useState(false)
  
  // Get unique notification types from loaded notifications
  const availableTypes = ['all', ...new Set(notifications.map(n => n.type).filter(Boolean))]

  useEffect(() => {
    loadNotifications()
  }, [timeFilter, limitFilter])

  useEffect(() => {
    if (showCreateDialog && notificationForm.recipientType === 'specific') {
      loadUsers()
    }
  }, [showCreateDialog, notificationForm.recipientType])

  const loadUsers = async () => {
    setLoadingUsers(true)
    try {
      const data = await getUsersAdmin({ status: 'active' })
      setUsers(Array.isArray(data) ? data : data.users || [])
    } catch (error) {
      console.error('Error loading users:', error)
      showError('Failed to load users')
    } finally {
      setLoadingUsers(false)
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
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 604800)} weeks ago`
    if (diffInSeconds < 31536000) return `${Math.floor(diffInSeconds / 2592000)} months ago`
    
    return date.toLocaleDateString()
  }

  const loadNotifications = async () => {
    setLoading(true)
    try {
      // Prepare options for fetching notifications
      const options = {}
      
      // Add time filter
      if (timeFilter !== 'all') {
        options.since = timeFilter
      }
      
      // Add limit filter
      if (limitFilter) {
        options.limit = parseInt(limitFilter)
      }
      
      console.log('Loading notifications with options:', options)
      
      // Fetch notifications from database (for admin view)
      const data = await getAllNotifications(options)
      
      console.log('Received notifications data:', data)
      
      // Map database fields to component format
      const mappedNotifications = (Array.isArray(data) ? data : []).map((notification) => ({
        id: notification.id,
        title: notification.title || 'Notification',
        description: notification.message || '',
        type: notification.type || 'system',
        created_at: notification.created_at ? new Date(notification.created_at) : new Date(),
        timestamp: formatTimestamp(notification.created_at),
        read: notification.is_read === true || notification.is_read === 1,
        sender_id: notification.sender_id || null,
        user_id: notification.user_id || null,
        link: notification.link || null,
      }))
      
      // Sort by created_at descending (newest first)
      mappedNotifications.sort((a, b) => b.created_at - a.created_at)
      
      // Deduplicate notifications: Group identical notifications (same title, message, sender, type, created within 10 seconds)
      const deduplicatedNotifications = []
      const seenGroups = new Map()
      
      mappedNotifications.forEach((notification) => {
        // Create a unique key based on title, message, sender_id, type, and time window (10 seconds)
        // Use 10-second window to catch bulk notifications that might be created slightly apart
        const timeWindow = Math.floor(notification.created_at.getTime() / 10000) // Group by 10-second windows
        const groupKey = `${notification.title}|${notification.description}|${notification.type}|${notification.sender_id || 'null'}|${timeWindow}`
        
        if (seenGroups.has(groupKey)) {
          // Update existing group: increment count, update read status, keep earliest created_at
          const existing = seenGroups.get(groupKey)
          existing.recipientCount = (existing.recipientCount || 1) + 1
          existing.read = existing.read && notification.read // Only read if all are read
          // Add this notification's ID to the originalIds array
          if (!existing.originalIds) {
            existing.originalIds = []
          }
          existing.originalIds.push(notification.id)
          // Keep the earliest notification ID and timestamp for reference
          if (notification.created_at < existing.created_at) {
            existing.created_at = notification.created_at
            existing.timestamp = formatTimestamp(notification.created_at)
          }
        } else {
          // New group: create entry with count
          const groupedNotification = {
            ...notification,
            recipientCount: 1,
            isGrouped: false,
            groupKey: groupKey, // Add group key for unique identification
            originalIds: [notification.id] // Store original IDs for deletion
          }
          seenGroups.set(groupKey, groupedNotification)
          deduplicatedNotifications.push(groupedNotification)
        }
      })
      
      // Mark as grouped if recipient count > 1 and update ID to use group key
      deduplicatedNotifications.forEach(notif => {
        if (notif.recipientCount > 1) {
          notif.isGrouped = true
          // Use group key as ID to ensure uniqueness for React keys
          notif.id = `group-${notif.groupKey}`
        }
      })
      
      console.log('Mapped notifications:', mappedNotifications.length, 'Deduplicated:', deduplicatedNotifications.length)
      
      setNotifications(deduplicatedNotifications)
    } catch (error) {
      console.error('Error loading notifications:', error)
      setNotifications([])
    } finally {
      setLoading(false)
    }
  }

  const getNotificationIcon = (type) => {
    const icons = {
      // Session types
      session_created: Calendar,
      session_scheduled: Calendar,
      session_updated: Calendar,
      session_cancelled: Calendar,
      session_reminder: Calendar,
      session_request: Calendar,
      // Mentorship types
      mentorship_request: User,
      mentorship_accepted: CheckCircle,
      mentorship_rejected: XCircle,
      // Project types
      project_invite: Info,
      project_join_request: Info,
      project_update: Info,
      // Task types
      task_assigned: AlertCircle,
      // Message types
      message: Bell,
      // System types
      system: Bell,
      announcement: AlertCircle,
      feature: Info,
      welcome: CheckCircle,
      security: XCircle,
    }
    return icons[type] || Bell
  }

  const getNotificationColor = (type) => {
    const colors = {
      // Session types
      session_created: 'bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400',
      session_scheduled: 'bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400',
      session_updated: 'bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400',
      session_cancelled: 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400',
      session_reminder: 'bg-yellow-100 dark:bg-yellow-500/20 text-yellow-600 dark:text-yellow-400',
      session_request: 'bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400',
      // Mentorship types
      mentorship_request: 'bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400',
      mentorship_accepted: 'bg-green-100 dark:bg-green-500/20 text-green-600 dark:text-green-400',
      mentorship_rejected: 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400',
      // Project types
      project_invite: 'bg-green-100 dark:bg-green-500/20 text-green-600 dark:text-green-400',
      project_join_request: 'bg-green-100 dark:bg-green-500/20 text-green-600 dark:text-green-400',
      project_update: 'bg-green-100 dark:bg-green-500/20 text-green-600 dark:text-green-400',
      // Task types
      task_assigned: 'bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400',
      // Message types
      message: 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400',
      // System types
      system: 'bg-gray-100 dark:bg-gray-500/20 text-gray-600 dark:text-gray-400',
      announcement: 'bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400',
      feature: 'bg-green-100 dark:bg-green-500/20 text-green-600 dark:text-green-400',
      welcome: 'bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400',
      security: 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400',
    }
    return colors[type] || 'bg-gray-100 dark:bg-gray-500/20 text-gray-600 dark:text-gray-400'
  }

  const filteredNotifications = notifications.filter((notification) => {
    const matchesSearch = 
      notification.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      notification.description?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesType = typeFilter === 'all' || notification.type === typeFilter
    return matchesSearch && matchesType
  })

  const stats = {
    total: notifications.length,
    unread: notifications.filter((n) => !n.read).length,
    read: notifications.filter((n) => n.read).length,
  }

  const handleCreateNotification = () => {
    setShowCreateDialog(true)
    setNotificationForm({
      title: '',
      message: '',
      type: 'announcement',
      link: '',
      recipientType: 'all',
      selectedUserIds: []
    })
    setUserSearchQuery('')
  }

  const handleSendNotification = async () => {
    if (!notificationForm.title.trim() || !notificationForm.message.trim()) {
      showError('Please fill in title and message')
      return
    }

    if (notificationForm.recipientType === 'specific' && notificationForm.selectedUserIds.length === 0) {
      showError('Please select at least one user')
      return
    }

    setSending(true)
    try {
      const data = {
        title: notificationForm.title.trim(),
        message: notificationForm.message.trim(),
        type: notificationForm.type,
        link: notificationForm.link.trim() || null,
        user_ids: notificationForm.recipientType === 'specific' ? notificationForm.selectedUserIds : null
      }

      const result = await createBulkNotifications(data)
      showSuccess(`Notification sent successfully to ${result.count || result.notifications?.length || 0} user(s)`)
      setShowCreateDialog(false)
      loadNotifications() // Refresh the list
    } catch (error) {
      console.error('Error sending notification:', error)
      showError(error.message || 'Failed to send notification')
    } finally {
      setSending(false)
    }
  }

  const toggleUserSelection = (userId) => {
    setNotificationForm(prev => ({
      ...prev,
      selectedUserIds: prev.selectedUserIds.includes(userId)
        ? prev.selectedUserIds.filter(id => id !== userId)
        : [...prev.selectedUserIds, userId]
    }))
  }

  const filteredUsers = users.filter(user => {
    const searchLower = userSearchQuery.toLowerCase()
    return (
      user.name?.toLowerCase().includes(searchLower) ||
      user.email?.toLowerCase().includes(searchLower) ||
      user.username?.toLowerCase().includes(searchLower)
    )
  })

  const handleDeleteNotification = async (notification) => {
    // Check if it's a grouped notification
    if (notification.isGrouped && notification.recipientCount > 1 && notification.originalIds && notification.originalIds.length > 1) {
      const confirmed = await showConfirm({
        title: 'Delete Grouped Notifications?',
        message: `This notification group contains ${notification.recipientCount} individual notifications. All of them will be permanently deleted. This action cannot be undone.`,
        confirmText: 'Delete All',
        cancelText: 'Cancel',
        type: 'danger'
      })

      if (!confirmed) return

      setDeletingId(notification.id)
      try {
        // Delete all notifications in the group
        const deletePromises = notification.originalIds.map(id => 
          deleteNotification(id).catch(err => {
            console.error(`Error deleting notification ${id}:`, err)
            return null
          })
        )
        
        await Promise.all(deletePromises)
        showSuccess(`Successfully deleted ${notification.recipientCount} notification(s)`)
        loadNotifications() // Refresh the list
      } catch (error) {
        console.error('Error deleting notifications:', error)
        showError('Failed to delete some notifications')
      } finally {
        setDeletingId(null)
      }
    } else {
      // Single notification deletion
      // Get the actual notification ID (use first from originalIds if available, otherwise use the id)
      const notificationId = (notification.originalIds && notification.originalIds.length > 0) 
        ? notification.originalIds[0] 
        : (notification.id && !notification.id.toString().startsWith('group-') ? notification.id : null)
      
      if (!notificationId) {
        showError('Cannot delete this notification')
        return
      }

      const confirmed = await showConfirm({
        title: 'Delete Notification?',
        message: `Are you sure you want to delete "${notification.title}"? This action cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        type: 'danger'
      })

      if (!confirmed) return

      setDeletingId(notification.id)
      try {
        await deleteNotification(notificationId)
        showSuccess('Notification deleted successfully')
        loadNotifications() // Refresh the list
      } catch (error) {
        console.error('Error deleting notification:', error)
        showError(error.message || 'Failed to delete notification')
      } finally {
        setDeletingId(null)
      }
    }
  }

  return (
    <AdminPageLayout
      title="Manage Notifications"
      headerActions={
        <Button
          onClick={handleCreateNotification}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Notification
        </Button>
      }
    >
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="admin-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Total</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{stats.total}</p>
              </div>
              <div className="p-3 bg-blue-100 dark:bg-blue-500/20 rounded-lg">
                <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="admin-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Unread</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{stats.unread}</p>
              </div>
              <div className="p-3 bg-orange-100 dark:bg-orange-500/20 rounded-lg">
                <AlertCircle className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="admin-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Read</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{stats.read}</p>
              </div>
              <div className="p-3 bg-green-100 dark:bg-green-500/20 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="admin-card mb-6">
        <CardContent className="p-4">
          <div className="flex flex-col gap-4">
            {/* Search and Type Filter Row */}
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search notifications..."
                  className="pl-10 bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground"
                />
              </div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-4 py-2 bg-white dark:bg-background border border-gray-200 dark:border-border rounded-md text-gray-900 dark:text-foreground text-sm"
              >
                <option value="all">All Types</option>
                {availableTypes.filter(type => type !== 'all').map((type) => (
                  <option key={type} value={type}>
                    {type.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                  </option>
                ))}
              </select>
            </div>
            
            {/* Time and Limit Filter Row */}
            <div className="flex flex-col md:flex-row gap-4">
              <select
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value)}
                className="px-4 py-2 bg-white dark:bg-background border border-gray-200 dark:border-border rounded-md text-gray-900 dark:text-foreground text-sm"
              >
                <option value="all">All Time</option>
                <option value="24h">Last 24 Hours</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
              </select>
              
              <select
                value={limitFilter || 'all'}
                onChange={(e) => setLimitFilter(e.target.value === 'all' ? null : e.target.value)}
                className="px-4 py-2 bg-white dark:bg-background border border-gray-200 dark:border-border rounded-md text-gray-900 dark:text-foreground text-sm"
              >
                <option value="all">Show All</option>
                <option value="10">Last 10</option>
                <option value="25">Last 25</option>
                <option value="50">Last 50</option>
                <option value="100">Last 100</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notifications List */}
      {loading ? (
        <div className="text-center py-12 text-gray-500 dark:text-foreground/70">Loading notifications...</div>
      ) : filteredNotifications.length > 0 ? (
        <div className="space-y-3">
          {filteredNotifications.map((notification, index) => {
            const Icon = getNotificationIcon(notification.type)
            return (
              <motion.div
                key={notification.isGrouped ? notification.groupKey : notification.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className={`admin-card ${!notification.read ? 'border-blue-500/50 bg-blue-50/50 dark:bg-blue-500/5' : ''}`}>
                  <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${getNotificationColor(notification.type)}`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900 dark:text-foreground mb-1">
                              {notification.title}
                              {!notification.read && (
                                <span className="ml-2 w-2 h-2 bg-blue-500 rounded-full inline-block"></span>
                              )}
                              {notification.isGrouped && notification.recipientCount > 1 && (
                                <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300">
                                  <Users className="w-3 h-3 mr-1" />
                                  {notification.recipientCount} recipients
                                </span>
                              )}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-foreground/70">
                              {notification.description}
                            </p>
                          </div>
                          <motion.div
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                            className="ml-4 flex-shrink-0"
                          >
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteNotification(notification)}
                              disabled={deletingId === notification.id}
                              className="text-red-500 hover:text-white hover:bg-gradient-to-r hover:from-red-500 hover:to-rose-600 dark:hover:from-red-600 dark:hover:to-rose-700 transition-all duration-200 rounded-lg shadow-sm hover:shadow-md"
                              title="Delete notification"
                            >
                              {deletingId === notification.id ? (
                                <div className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                              ) : (
                                <Trash2 className="w-4 h-4" />
                              )}
                            </Button>
                          </motion.div>
                        </div>
                        <div className="flex items-center gap-4 mt-3 text-xs text-gray-500 dark:text-foreground/50">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{notification.timestamp}</span>
                          </div>
                          <span className="capitalize">{notification.type}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>
      ) : (
        <Card className="admin-card">
          <CardContent className="py-12">
            <div className="text-center">
              <Bell className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-foreground/30" />
              <p className="text-gray-500 dark:text-foreground/70">No notifications found</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Create Notification Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-[750px] bg-gradient-to-br from-white via-blue-50/30 to-indigo-50/30 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 border-0 shadow-2xl max-h-[90vh] overflow-y-auto p-0">
          {/* Close Button */}
          <DialogClose className="absolute right-4 top-4 z-10 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full p-2 transition-all duration-200" />
          
          {/* Header Section with Gradient Background */}
          <div className="relative bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-8 pb-12 rounded-t-lg overflow-hidden">
            {/* Decorative Elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>
            
            <DialogHeader className="relative z-10">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 15 }}
                className="mx-auto mb-6 w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-2xl ring-4 ring-white/30"
              >
                <Bell className="w-10 h-10 text-white drop-shadow-lg" />
              </motion.div>
              <DialogTitle className="text-3xl font-bold text-white text-center mb-2 drop-shadow-md">
                Create Notification
              </DialogTitle>
              <DialogDescription className="text-center text-white/90 text-base font-medium">
                Send notifications to all users or select specific users
              </DialogDescription>
            </DialogHeader>
          </div>

          {/* Form Content */}
          <div className="px-8 py-6 space-y-6">
            {/* Title */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                Title <span className="text-red-500 font-bold">*</span>
              </label>
              <Input
                value={notificationForm.title}
                onChange={(e) => setNotificationForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Enter notification title"
                className="bg-white dark:bg-gray-800/50 border-2 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white rounded-xl px-4 py-3 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 shadow-sm hover:shadow-md"
                maxLength={255}
              />
            </motion.div>

            {/* Message */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                Message <span className="text-red-500 font-bold">*</span>
              </label>
              <textarea
                value={notificationForm.message}
                onChange={(e) => setNotificationForm(prev => ({ ...prev, message: e.target.value }))}
                placeholder="Enter notification message"
                rows={4}
                className="w-full px-4 py-3 bg-white dark:bg-gray-800/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 resize-none transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </motion.div>

            {/* Type and Link Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                  Type
                </label>
                <select
                  value={notificationForm.type}
                  onChange={(e) => setNotificationForm(prev => ({ ...prev, type: e.target.value }))}
                  className="w-full px-4 py-3 bg-white dark:bg-gray-800/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 shadow-sm hover:shadow-md cursor-pointer"
                >
                  <option value="announcement">Announcement</option>
                  <option value="system">System</option>
                  <option value="feature">Feature Update</option>
                  <option value="security">Security Alert</option>
                  <option value="welcome">Welcome</option>
                  <option value="message">Message</option>
                </select>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2">
                  <LinkIcon className="w-4 h-4 text-blue-500" />
                  Link <span className="text-xs text-gray-500 font-normal">(Optional)</span>
                </label>
                <Input
                  value={notificationForm.link}
                  onChange={(e) => setNotificationForm(prev => ({ ...prev, link: e.target.value }))}
                  placeholder="/dashboard or https://example.com"
                  className="bg-white dark:bg-gray-800/50 border-2 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white rounded-xl px-4 py-3 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 shadow-sm hover:shadow-md"
                  maxLength={500}
                />
              </motion.div>
            </div>

            {/* Recipient Type */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-4 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-pink-500"></span>
                Recipients
              </label>
              <div className="grid grid-cols-2 gap-4">
                <motion.button
                  type="button"
                  onClick={() => setNotificationForm(prev => ({ ...prev, recipientType: 'all', selectedUserIds: [] }))}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`relative p-6 rounded-2xl border-2 transition-all duration-300 overflow-hidden ${
                    notificationForm.recipientType === 'all'
                      ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-500/20 dark:to-indigo-500/20 shadow-lg shadow-blue-500/20'
                      : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/50 hover:border-blue-300 dark:hover:border-blue-600 hover:shadow-md'
                  }`}
                >
                  {notificationForm.recipientType === 'all' && (
                    <motion.div
                      layoutId="recipientBackground"
                      className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-indigo-500/10"
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <div className="relative z-10">
                    <div className={`w-12 h-12 mx-auto mb-3 rounded-xl flex items-center justify-center ${
                      notificationForm.recipientType === 'all'
                        ? 'bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg'
                        : 'bg-gray-100 dark:bg-gray-700'
                    }`}>
                      <Users className={`w-6 h-6 ${
                        notificationForm.recipientType === 'all' ? 'text-white' : 'text-gray-400'
                      }`} />
                    </div>
                    <p className={`font-semibold text-center ${
                      notificationForm.recipientType === 'all' ? 'text-blue-900 dark:text-blue-200' : 'text-gray-600 dark:text-gray-400'
                    }`}>
                      All Users
                    </p>
                  </div>
                </motion.button>
                <motion.button
                  type="button"
                  onClick={() => setNotificationForm(prev => ({ ...prev, recipientType: 'specific' }))}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`relative p-6 rounded-2xl border-2 transition-all duration-300 overflow-hidden ${
                    notificationForm.recipientType === 'specific'
                      ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-500/20 dark:to-indigo-500/20 shadow-lg shadow-blue-500/20'
                      : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/50 hover:border-blue-300 dark:hover:border-blue-600 hover:shadow-md'
                  }`}
                >
                  {notificationForm.recipientType === 'specific' && (
                    <motion.div
                      layoutId="recipientBackground"
                      className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-indigo-500/10"
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <div className="relative z-10">
                    <div className={`w-12 h-12 mx-auto mb-3 rounded-xl flex items-center justify-center ${
                      notificationForm.recipientType === 'specific'
                        ? 'bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg'
                        : 'bg-gray-100 dark:bg-gray-700'
                    }`}>
                      <User className={`w-6 h-6 ${
                        notificationForm.recipientType === 'specific' ? 'text-white' : 'text-gray-400'
                      }`} />
                    </div>
                    <p className={`font-semibold text-center ${
                      notificationForm.recipientType === 'specific' ? 'text-blue-900 dark:text-blue-200' : 'text-gray-600 dark:text-gray-400'
                    }`}>
                      Specific Users
                    </p>
                  </div>
                </motion.button>
              </div>
            </motion.div>

            {/* User Selection (if specific) */}
            {notificationForm.recipientType === 'specific' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="space-y-4"
              >
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 z-10" />
                  <Input
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    placeholder="Search users by name, email, or username..."
                    className="pl-12 pr-4 py-3 bg-white dark:bg-gray-800/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 shadow-sm hover:shadow-md"
                  />
                </div>

                {loadingUsers ? (
                  <div className="text-center py-12">
                    <div className="inline-block w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-3"></div>
                    <p className="text-gray-500 dark:text-gray-400">Loading users...</p>
                  </div>
                ) : (
                  <div className="max-h-64 overflow-y-auto border-2 border-gray-200 dark:border-gray-700 rounded-xl p-3 space-y-2 bg-white dark:bg-gray-800/30">
                    {filteredUsers.length > 0 ? (
                      filteredUsers.map((user) => (
                        <motion.button
                          key={user.id}
                          type="button"
                          onClick={() => toggleUserSelection(user.id)}
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.99 }}
                          className={`w-full p-4 rounded-xl border-2 transition-all duration-200 text-left ${
                            notificationForm.selectedUserIds.includes(user.id)
                              ? 'border-blue-500 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-500/20 dark:to-indigo-500/20 shadow-md'
                              : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/50 hover:border-blue-300 dark:hover:border-blue-600 hover:shadow-sm'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 ${
                                notificationForm.selectedUserIds.includes(user.id)
                                  ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg'
                                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                              }`}>
                                {notificationForm.selectedUserIds.includes(user.id) ? (
                                  <CheckCircle className="w-5 h-5" />
                                ) : (
                                  <User className="w-5 h-5" />
                                )}
                              </div>
                              <div>
                                <p className="font-semibold text-gray-900 dark:text-white">{user.name || user.username}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                              </div>
                            </div>
                            {user.role && (
                              <span className={`text-xs px-3 py-1 rounded-full font-medium ${
                                notificationForm.selectedUserIds.includes(user.id)
                                  ? 'bg-blue-100 dark:bg-blue-500/30 text-blue-800 dark:text-blue-200'
                                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                              }`}>
                                {user.role.name || 'User'}
                              </span>
                            )}
                          </div>
                        </motion.button>
                      ))
                    ) : (
                      <div className="text-center py-12">
                        <User className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
                        <p className="text-gray-500 dark:text-gray-400">No users found</p>
                      </div>
                    )}
                  </div>
                )}

                {notificationForm.selectedUserIds.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-500/20 dark:to-indigo-500/20 border-2 border-blue-200 dark:border-blue-800 rounded-xl p-4"
                  >
                    <p className="text-sm font-semibold text-blue-800 dark:text-blue-200 flex items-center justify-center gap-2">
                      <Users className="w-5 h-5" />
                      {notificationForm.selectedUserIds.length} user{notificationForm.selectedUserIds.length !== 1 ? 's' : ''} selected
                    </p>
                  </motion.div>
                )}
              </motion.div>
            )}
          </div>

          {/* Footer with Buttons */}
          <div className="sticky bottom-0 bg-gradient-to-t from-white via-white to-transparent dark:from-gray-900 dark:via-gray-900 dark:to-transparent pt-6 pb-4 px-8 border-t border-gray-200 dark:border-gray-700 mt-6">
            <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-3 justify-center">
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateDialog(false)}
                  disabled={sending}
                  className="w-full sm:w-auto px-8 py-3 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl font-semibold transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  Cancel
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button
                  type="button"
                  onClick={handleSendNotification}
                  disabled={sending || !notificationForm.title.trim() || !notificationForm.message.trim()}
                  className="w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:via-indigo-700 hover:to-purple-700 text-white shadow-xl hover:shadow-2xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl font-semibold relative overflow-hidden group"
                >
                  <span className="relative z-10 flex items-center">
                    {sending ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5 mr-2" />
                        Send Notification
                      </>
                    )}
                  </span>
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent"
                    initial={{ x: '-100%' }}
                    animate={sending ? { x: '100%' } : {}}
                    transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
                  />
                </Button>
              </motion.div>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <ConfirmationDialog />
    </AdminPageLayout>
  )
}

export default ManageNotifications
