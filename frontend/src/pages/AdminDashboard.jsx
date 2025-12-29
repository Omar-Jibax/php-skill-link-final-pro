import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, User, TrendingUp, TrendingDown, Activity, Users, Briefcase, AlertCircle, CheckCircle2, Clock, Settings, LogOut, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import AdminSidebar from '@/components/admin/AdminSidebar'
import NotificationBell from '@/components/notifications/NotificationBell'
import ThemeToggle from '@/components/ThemeToggle'
import { getDashboardStats } from '@/services/adminService'
import { useAuth } from '@/hooks/useAuth'

const AdminDashboard = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const menuRef = useRef(null)
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeProjects: 0,
    pendingRequests: 0,
    systemStatus: 'Normal',
    newUsersToday: 0,
    activeUsers: 0,
  })
  const [userGrowth, setUserGrowth] = useState({
    current: 0,
    change: 0,
    trend: 'up',
  })
  const [projectGrowth, setProjectGrowth] = useState({
    change: 0,
    trend: 'up',
  })
  const [recentActivity, setRecentActivity] = useState([])
  const [chartData, setChartData] = useState([])
  const [skillsDistribution, setSkillsDistribution] = useState({
    total: 0,
    topSkills: [],
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDashboardData()
  }, [])

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowUserMenu(false)
      }
    }

    if (showUserMenu) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showUserMenu])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const loadDashboardData = async () => {
    setLoading(true)
    try {
      const dashboardData = await getDashboardStats()
      console.log('Dashboard Data Received (Full):', dashboardData)
      console.log('Dashboard Data Type:', typeof dashboardData)
      console.log('Dashboard Data Keys:', dashboardData ? Object.keys(dashboardData) : 'null')
      
      // Handle different response structures
      let data = dashboardData
      if (dashboardData && dashboardData.data) {
        data = dashboardData.data
      }
      
      console.log('Processed Dashboard Data:', data)
      console.log('Recent Activity in Data:', data?.recentActivity)
      
      if (data) {
        // Set stats
        setStats(data.stats || {
          totalUsers: 0,
          activeProjects: 0,
          pendingRequests: 0,
          systemStatus: 'Normal',
          newUsersToday: 0,
          activeUsers: 0,
        })

        // Set user growth
        setUserGrowth(data.userGrowth || {
          current: 0,
          change: 0,
          trend: 'up',
        })

        // Set project growth
        setProjectGrowth(data.projectGrowth || {
          change: 0,
          trend: 'up',
        })

        // Set chart data
        setChartData(data.chartData || [])

        // Set skills distribution
        setSkillsDistribution(data.skillsDistribution || {
          total: 0,
          topSkills: [],
        })

        // Map recent activity to UI format
        const activityIcons = {
          user_registered: Users,
          project_created: Briefcase,
          project_invite: Briefcase,
          project_join_request: Briefcase,
          mentorship_request: Users,
          mentorship_accepted: CheckCircle2,
          task_assigned: CheckCircle2,
          session_created: Activity,
          message: Activity,
          other: Activity,
        }

        const activityColors = {
          user_registered: 'text-blue-500',
          project_created: 'text-green-500',
          project_invite: 'text-green-500',
          project_join_request: 'text-green-500',
          mentorship_request: 'text-purple-500',
          mentorship_accepted: 'text-purple-500',
          task_assigned: 'text-orange-500',
          session_created: 'text-blue-500',
          message: 'text-gray-500',
          other: 'text-gray-500',
        }

        // Log recent activity data for debugging
        const recentActivityData = data.recentActivity || []
        console.log('Recent Activity Data (Raw):', recentActivityData)
        console.log('Recent Activity Count:', recentActivityData.length)
        console.log('Recent Activity Type:', Array.isArray(recentActivityData) ? 'Array' : typeof recentActivityData)

        const mappedActivity = Array.isArray(recentActivityData) 
          ? recentActivityData.map((activity) => ({
              id: activity.id || `activity_${Math.random()}`,
              type: activity.type || 'other',
              message: activity.message || 'Activity',
              timestamp: activity.timestamp || activity.created_at || 'Recently',
              created_at: activity.created_at || new Date().toISOString(),
              icon: activityIcons[activity.type] || Activity,
              color: activityColors[activity.type] || 'text-gray-500',
            }))
          : []

        console.log('Mapped Activity:', mappedActivity)
        setRecentActivity(mappedActivity)
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error)
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
      })
      // Set defaults on error but show error message
      setStats({
        totalUsers: 0,
        activeProjects: 0,
        pendingRequests: 0,
        systemStatus: 'Error',
        newUsersToday: 0,
        activeUsers: 0,
      })
      setRecentActivity([])
      // You could also show a toast notification here
    } finally {
      setLoading(false)
    }
  }

  // Don't show loading screen to prevent layout shift - render skeleton instead

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-background flex">
      <AdminSidebar />
      
      <div className="flex-1 md:ml-72 admin-main-content">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-white dark:bg-background/95 backdrop-blur-sm border-b border-gray-200 dark:border-border shadow-sm">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-foreground">Dashboard Overview</h1>
              <div className="flex items-center gap-3">
                <ThemeToggle />
                <NotificationBell className="text-gray-600 dark:text-foreground" />
                <div className="relative flex-shrink-0" ref={menuRef}>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="rounded-full hover:ring-2 hover:ring-blue-500/50 transition-all text-gray-600 dark:text-foreground hover:bg-gray-100 dark:hover:bg-secondary"
                    aria-label="User menu"
                  >
                    {user?.profile_photo || user?.profile_picture_url ? (
                      <img
                        src={user.profile_photo || user.profile_picture_url}
                        alt={user.full_name || 'User'}
                        className="w-8 h-8 rounded-full object-cover ring-2 ring-blue-500/30"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold shadow-lg">
                        {user?.full_name?.charAt(0)?.toUpperCase() || <User className="w-5 h-5" />}
                      </div>
                    )}
                  </Button>
                  <AnimatePresence>
                    {showUserMenu && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 py-2 z-50"
                      >
                        <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-700">
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">
                            {user?.full_name || 'Admin User'}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                            {user?.email || ''}
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            navigate('/profile')
                            setShowUserMenu(false)
                          }}
                          className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                          View Profile
                        </button>
                        <button
                          onClick={() => {
                            navigate('/profile/edit')
                            setShowUserMenu(false)
                          }}
                          className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 transition-colors"
                        >
                          <Settings className="w-4 h-4" />
                          Settings
                        </button>
                        <div className="border-t border-slate-200 dark:border-slate-700 my-1"></div>
                        <button
                          onClick={() => {
                            handleLogout()
                            setShowUserMenu(false)
                          }}
                          className="w-full px-4 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          Logout
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="p-6 space-y-6">
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Users */}
            <Card className="admin-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-blue-100 dark:bg-blue-500/20 rounded-lg">
                    <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className={`flex items-center gap-1 ${userGrowth.trend === 'up' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                    {userGrowth.trend === 'up' ? (
                      <TrendingUp className="w-4 h-4" />
                    ) : (
                      <TrendingDown className="w-4 h-4" />
                    )}
                    <span className="text-sm font-semibold">
                      {userGrowth.change >= 0 ? '+' : ''}{userGrowth.change.toFixed(1)}%
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Total Users</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-foreground">{stats.totalUsers.toLocaleString()}</p>
                  <p className="text-xs text-gray-500 dark:text-foreground/50 mt-1">{stats.activeUsers} active</p>
                </div>
              </CardContent>
            </Card>

            {/* Active Projects */}
            <Card className="admin-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-green-100 dark:bg-green-500/20 rounded-lg">
                    <Briefcase className="w-6 h-6 text-green-600 dark:text-green-400" />
                  </div>
                  <div className={`flex items-center gap-1 ${projectGrowth.trend === 'up' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                    {projectGrowth.trend === 'up' ? (
                      <TrendingUp className="w-4 h-4" />
                    ) : (
                      <TrendingDown className="w-4 h-4" />
                    )}
                    <span className="text-sm font-semibold">
                      {projectGrowth.change >= 0 ? '+' : ''}{projectGrowth.change.toFixed(1)}%
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Active Projects</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-foreground">{stats.activeProjects}</p>
                  <p className="text-xs text-gray-500 dark:text-foreground/50 mt-1">Across all teams</p>
                </div>
              </CardContent>
            </Card>

            {/* Pending Requests */}
            <Card className="admin-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-orange-100 dark:bg-orange-500/20 rounded-lg">
                    <Clock className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div className="flex items-center gap-1 text-orange-600 dark:text-orange-400">
                    <AlertCircle className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Pending Requests</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-foreground">{stats.pendingRequests}</p>
                  <p className="text-xs text-gray-500 dark:text-foreground/50 mt-1">Require attention</p>
                </div>
              </CardContent>
            </Card>

            {/* System Status */}
            <Card className="admin-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-green-100 dark:bg-green-500/20 rounded-lg">
                    <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="w-3 h-3 bg-green-500 rounded-full" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">System Status</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-foreground">{stats.systemStatus}</p>
                  <p className="text-xs text-gray-500 dark:text-foreground/50 mt-1">All systems operational</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <Button 
              variant="outline" 
              className="h-auto py-3 border-gray-200 dark:border-border text-gray-700 dark:text-foreground hover:bg-gray-50 dark:hover:bg-secondary"
              onClick={() => navigate('/admin/users')}
            >
              <Users className="w-4 h-4 mr-2" />
              Users
            </Button>
            <Button 
              variant="outline" 
              className="h-auto py-3 border-gray-200 dark:border-border text-gray-700 dark:text-foreground hover:bg-gray-50 dark:hover:bg-secondary"
              onClick={() => navigate('/admin/projects')}
            >
              <Briefcase className="w-4 h-4 mr-2" />
              Projects
            </Button>
            <Button 
              variant="outline" 
              className="h-auto py-3 border-gray-200 dark:border-border text-gray-700 dark:text-foreground hover:bg-gray-50 dark:hover:bg-secondary"
              onClick={() => navigate('/admin/roles')}
            >
              Roles
            </Button>
            <Button 
              variant="outline" 
              className="h-auto py-3 border-gray-200 dark:border-border text-gray-700 dark:text-foreground hover:bg-gray-50 dark:hover:bg-secondary"
              onClick={() => navigate('/admin/analytics')}
            >
              Analytics
            </Button>
            <Button 
              variant="outline" 
              className="h-auto py-3 border-gray-200 dark:border-border text-gray-700 dark:text-foreground hover:bg-gray-50 dark:hover:bg-secondary"
              onClick={() => navigate('/admin/notifications')}
            >
              <Bell className="w-4 h-4 mr-2" />
              Notifications
            </Button>
            <Button 
              variant="outline" 
              className="h-auto py-3 border-gray-200 dark:border-border text-gray-700 dark:text-foreground hover:bg-gray-50 dark:hover:bg-secondary"
              onClick={() => navigate('/admin/settings')}
            >
              Settings
            </Button>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* User Growth Chart */}
            <Card className="admin-card">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">User Growth</CardTitle>
                    <p className="text-sm text-gray-500 dark:text-foreground/70 mt-1">Last 30 Days</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-gray-900 dark:text-foreground">{userGrowth.current.toLocaleString()}</span>
                    <div className={`flex items-center gap-1 ${userGrowth.trend === 'up' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                      {userGrowth.trend === 'up' ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <TrendingDown className="w-4 h-4" />
                      )}
                      <span className="text-sm font-semibold">
                        {userGrowth.change >= 0 ? '+' : ''}{userGrowth.change.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {/* Professional Line Chart */}
                {chartData.length > 0 ? (
                  <div className="h-64 relative">
                    {(() => {
                      const minValue = Math.min(...chartData)
                      const maxValue = Math.max(...chartData)
                      const range = maxValue - minValue || 1
                      const padding = range * 0.1
                      const adjustedMin = Math.max(0, minValue - padding)
                      const adjustedMax = maxValue + padding
                      const adjustedRange = adjustedMax - adjustedMin || 1
                      
                      return (
                        <svg className="w-full h-full" viewBox="0 0 400 200" preserveAspectRatio="none">
                          {/* Grid lines */}
                          {[0, 1, 2, 3, 4].map((i) => (
                            <line
                              key={i}
                              x1="0"
                              y1={40 + i * 40}
                              x2="400"
                              y2={40 + i * 40}
                              stroke="currentColor"
                              strokeWidth="0.5"
                              className="text-gray-200 dark:text-gray-700"
                            />
                          ))}
                          {/* Chart line */}
                          <polyline
                            points={chartData.map((value, index) => {
                              const x = chartData.length > 1 ? (index / (chartData.length - 1)) * 380 + 20 : 20
                              const y = 180 - ((value - adjustedMin) / adjustedRange) * 140
                              return `${x},${y}`
                            }).join(' ')}
                            fill="none"
                            stroke="hsl(217.2, 91.2%, 59.8%)"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          {/* Area fill */}
                          <polygon
                            points={`20,180 ${chartData.map((value, index) => {
                              const x = chartData.length > 1 ? (index / (chartData.length - 1)) * 380 + 20 : 20
                              const y = 180 - ((value - adjustedMin) / adjustedRange) * 140
                              return `${x},${y}`
                            }).join(' ')} 380,180`}
                            fill="url(#gradient)"
                            opacity="0.3"
                          />
                          <defs>
                            <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                              <stop offset="0%" stopColor="hsl(217.2, 91.2%, 59.8%)" />
                              <stop offset="100%" stopColor="hsl(217.2, 91.2%, 59.8%)" stopOpacity="0" />
                            </linearGradient>
                          </defs>
                        </svg>
                      )
                    })()}
                    {/* Y-axis labels */}
                    {(() => {
                      const minValue = Math.min(...chartData)
                      const maxValue = Math.max(...chartData)
                      const range = maxValue - minValue || 1
                      const padding = range * 0.1
                      const adjustedMin = Math.max(0, minValue - padding)
                      const adjustedMax = maxValue + padding
                      
                      return (
                        <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-xs text-gray-500 dark:text-foreground/50">
                          <span>{Math.ceil(adjustedMax).toLocaleString()}</span>
                          <span>{Math.ceil((adjustedMax + adjustedMin) / 2).toLocaleString()}</span>
                          <span>{Math.floor(adjustedMin).toLocaleString()}</span>
                        </div>
                      )
                    })()}
                  </div>
                ) : (
                  <div className="h-64 flex items-center justify-center text-gray-500 dark:text-foreground/50">
                    No data available
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Top Skills Distribution */}
            <Card className="admin-card">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">Top Skills Distribution</CardTitle>
                <p className="text-sm text-gray-500 dark:text-foreground/70 mt-1">Most popular skills</p>
              </CardHeader>
              <CardContent>
                {skillsDistribution.topSkills.length > 0 ? (
                  <>
                    <div className="flex items-center justify-center mb-6">
                      <div className="relative w-40 h-40">
                        <svg className="w-full h-full transform -rotate-90">
                          <circle
                            cx="80"
                            cy="80"
                            r="70"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="14"
                            className="text-gray-200 dark:text-gray-700"
                          />
                          {(() => {
                            let cumulativePercentage = 0
                            const colorMap = {
                              blue: 'text-blue-500',
                              green: 'text-green-500',
                              purple: 'text-purple-500',
                              orange: 'text-orange-500',
                              gray: 'text-gray-400',
                            }
                            const circumference = 2 * Math.PI * 70
                            
                            return skillsDistribution.topSkills.map((skill, index) => {
                              const percentage = skill.percentage / 100
                              const dashOffset = circumference * (1 - cumulativePercentage - percentage)
                              const currentStart = cumulativePercentage
                              cumulativePercentage += percentage
                              
                              return (
                                <circle
                                  key={index}
                                  cx="80"
                                  cy="80"
                                  r="70"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="14"
                                  strokeDasharray={`${circumference * percentage} ${circumference}`}
                                  strokeDashoffset={-circumference * currentStart}
                                  className={colorMap[skill.color] || 'text-gray-500'}
                                  strokeLinecap="round"
                                />
                              )
                            })
                          })()}
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-center">
                            <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{skillsDistribution.total}</p>
                            <p className="text-xs text-gray-500 dark:text-foreground/50">Skills</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-3">
                      {skillsDistribution.topSkills.map((skill, index) => {
                        const colorMap = {
                          blue: 'bg-blue-500',
                          green: 'bg-green-500',
                          purple: 'bg-purple-500',
                          orange: 'bg-orange-500',
                          gray: 'bg-gray-400',
                        }
                        
                        return (
                          <div key={index} className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className={`w-3 h-3 ${colorMap[skill.color] || 'bg-gray-400'} rounded-full`} />
                              <span className="text-sm font-medium text-gray-700 dark:text-foreground">{skill.name}</span>
                            </div>
                            <span className="text-sm font-semibold text-gray-900 dark:text-foreground">{skill.percentage}%</span>
                          </div>
                        )
                      })}
                    </div>
                  </>
                ) : (
                  <div className="h-64 flex items-center justify-center text-gray-500 dark:text-foreground/50">
                    No skills data available
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card className="admin-card">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">Recent Activity</CardTitle>
                  <p className="text-sm text-gray-500 dark:text-foreground/70 mt-1">Latest system events</p>
                </div>
                <Button variant="ghost" size="sm" className="text-gray-600 dark:text-foreground hover:bg-gray-100 dark:hover:bg-secondary">
                  <Activity className="w-4 h-4 mr-2" />
                  View All
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {recentActivity.length > 0 ? (
                <div className="space-y-3">
                  {recentActivity.map((activity) => {
                    const Icon = activity.icon
                    return (
                      <div
                        key={activity.id}
                        className="flex items-start gap-4 p-4 bg-gray-50 dark:bg-secondary/30 rounded-lg hover:bg-gray-100 dark:hover:bg-secondary/50 border border-gray-200 dark:border-border"
                      >
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${activity.color.replace('text-', 'bg-').replace('-500', '-100')} dark:${activity.color.replace('text-', 'bg-').replace('-500', '-500/20')}`}>
                          <Icon className={`w-5 h-5 ${activity.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-foreground">{activity.message}</p>
                          <p className="text-xs text-gray-500 dark:text-foreground/50 mt-1">{activity.timestamp}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Activity className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-foreground/30" />
                  <p className="text-gray-600 dark:text-foreground/70 text-sm">No recent activity</p>
                  <p className="text-gray-500 dark:text-foreground/50 text-xs mt-1">System events will appear here</p>
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  )
}

export default AdminDashboard
