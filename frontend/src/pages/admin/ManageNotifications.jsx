import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Search, Plus, Bell, AlertCircle, Info, CheckCircle, XCircle, Calendar, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import AdminPageLayout from '@/layouts/AdminPageLayout'
import { getAllNotifications } from '@/services/notificationService'
import { useAuth } from '@/hooks/useAuth'

const ManageNotifications = () => {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [timeFilter, setTimeFilter] = useState('all') // 'all', '24h', '7d', '30d'
  const [limitFilter, setLimitFilter] = useState(null) // null = all, or number
  
  // Get unique notification types from loaded notifications
  const availableTypes = ['all', ...new Set(notifications.map(n => n.type).filter(Boolean))]

  useEffect(() => {
    loadNotifications()
  }, [timeFilter, limitFilter])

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
      }))
      
      // Sort by created_at descending (newest first)
      mappedNotifications.sort((a, b) => b.created_at - a.created_at)
      
      console.log('Mapped notifications:', mappedNotifications.length)
      
      setNotifications(mappedNotifications)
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

  return (
    <AdminPageLayout
      title="Manage Notifications"
      headerActions={
        <Button
          onClick={() => alert('Create notification feature coming soon')}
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
                key={notification.id}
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
                          <div>
                            <h3 className="font-semibold text-gray-900 dark:text-foreground mb-1">
                              {notification.title}
                              {!notification.read && (
                                <span className="ml-2 w-2 h-2 bg-blue-500 rounded-full inline-block"></span>
                              )}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-foreground/70">
                              {notification.description}
                            </p>
                          </div>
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
    </AdminPageLayout>
  )
}

export default ManageNotifications
