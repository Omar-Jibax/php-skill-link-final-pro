import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { BookOpen, Users, Briefcase, TrendingUp, Settings, User, Bell, Plus, LogOut, Sparkles, Mail, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import BottomNav from '@/components/layout/BottomNav'
import NotificationBell from '@/components/notifications/NotificationBell'
import ThemeToggle from '@/components/ThemeToggle'
import { getProjects } from '@/services/projectService'
import { getProjectTasks } from '@/services/taskService'
import { useAuth } from '@/hooks/useAuth'
import { api } from '@/lib/api'

const StudentDashboard = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [stats, setStats] = useState({
    myProjects: 0,
    collaborations: 0,
    tasksCompleted: 0,
    mentors: 0,
  })
  const [recentProjects, setRecentProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [showLogoutMenu, setShowLogoutMenu] = useState(false)
  const [pendingInvitationsCount, setPendingInvitationsCount] = useState(0)
  const menuRef = useRef(null)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  useEffect(() => {
    loadDashboardData()
    loadPendingInvitations()

    // Auto-refresh invitation count every 30 seconds
    const invitationInterval = setInterval(() => {
      loadPendingInvitations()
    }, 30000) // 30 seconds

    // Auto-refresh dashboard data every 60 seconds to keep stats updated
    const dashboardInterval = setInterval(() => {
      loadDashboardData()
    }, 60000) // 60 seconds

    return () => {
      clearInterval(invitationInterval)
      clearInterval(dashboardInterval)
    }
  }, [])

  // Refresh dashboard when page becomes visible (user returns to tab/window)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        // Page became visible, refresh data
        loadDashboardData()
        loadPendingInvitations()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  // Refresh dashboard when window regains focus
  useEffect(() => {
    const handleFocus = () => {
      loadDashboardData()
      loadPendingInvitations()
    }

    window.addEventListener('focus', handleFocus)
    
    return () => {
      window.removeEventListener('focus', handleFocus)
    }
  }, [])

  const loadPendingInvitations = async () => {
    try {
      const response = await api.get(`/project-invitations/receiver/${user.id}/pending`)
      const invitations = response.data || response || []
      setPendingInvitationsCount(invitations.length)
    } catch (error) {
      console.error('Error loading pending invitations:', error)
    }
  }

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowLogoutMenu(false)
      }
    }

    if (showLogoutMenu) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showLogoutMenu])

  const loadDashboardData = async () => {
    setLoading(true)
    try {
      // Fetch all data in parallel for better performance
      const [allProjects, projectMemberships, completedTasksResponse, acceptedConnections] = await Promise.all([
        getProjects(),
        api.get(`/project-members/user/${user.id}`).catch(() => ({ data: [] })),
        api.get(`/tasks/user/${user.id}/completed-count`).catch(() => ({ data: { count: 0 } })),
        api.get(`/connections/accepted/${user.id}`).catch(() => ({ data: [] }))
      ])

      // Get projects where user is owner
      const myProjects = allProjects.filter((p) => p.owner_id === user.id)

      // Get collaborations: projects where user is a member but not owner
      const memberships = projectMemberships.data || projectMemberships || []
      const collaborationProjectIds = new Set(
        memberships
          .filter((m) => {
            // Check if project exists and user is not the owner
            const project = m.project || {}
            return project.owner_id !== user.id && project.owner_id !== parseInt(user.id)
          })
          .map((m) => m.project_id)
      )
      const collaborations = allProjects.filter((p) => collaborationProjectIds.has(p.id))

      // Get all user projects (owned + collaborations) for dynamic calculation
      const allUserProjects = [...myProjects, ...collaborations]

      // Normalize task status (same as TasksTab and ProjectDetails)
      const normalizeTaskStatus = (status) => {
        if (!status) return ''
        const normalized = String(status).toLowerCase().trim()
        if (normalized === 'done' || normalized === 'completed' || normalized === 'complete') return 'done'
        if (normalized === 'in_progress' || normalized === 'inprogress' || normalized === 'in progress') return 'in_progress'
        if (normalized === 'todo' || normalized === 'to do' || normalized === 'to_do') return 'todo'
        return normalized
      }

      // Calculate completed tasks dynamically from all user projects for accuracy
      // This ensures the count is always up-to-date with current task statuses
      let tasksCompleted = 0
      if (allUserProjects.length > 0) {
        try {
          // Load tasks for all projects in parallel
          const tasksPromises = allUserProjects.map(project => 
            getProjectTasks(project.id).catch(() => [])
          )
          
          const allTasksArrays = await Promise.all(tasksPromises)
          const allTasks = allTasksArrays.flat()
          
          // Count completed tasks where user is assigned
          // This dynamically calculates based on current task statuses
          tasksCompleted = allTasks.filter(task => {
            const status = normalizeTaskStatus(task.status)
            const isCompleted = status === 'done'
            
            // Check if user is in assignee_ids (handle both array and string formats)
            const assigneeIds = task.assignee_ids || []
            let assigneeIdsArray = []
            
            if (Array.isArray(assigneeIds)) {
              assigneeIdsArray = assigneeIds
            } else if (typeof assigneeIds === 'string') {
              try {
                assigneeIdsArray = JSON.parse(assigneeIds || '[]')
              } catch {
                assigneeIdsArray = []
              }
            }
            
            // Check if user is assigned (handle both number and string IDs)
            const userId = parseInt(user.id)
            const isUserAssigned = assigneeIdsArray.includes(userId) || 
                                   assigneeIdsArray.includes(user.id) ||
                                   assigneeIdsArray.some(id => parseInt(id) === userId)
            
            // Only count tasks that are completed AND assigned to the user
            return isCompleted && isUserAssigned
          }).length
          
          console.log(`[Dashboard] Calculated ${tasksCompleted} completed tasks from ${allTasks.length} total tasks across ${allUserProjects.length} projects`)
        } catch (error) {
          console.error('Error calculating completed tasks dynamically:', error)
          // Fallback to API count if dynamic calculation fails
          tasksCompleted = completedTasksResponse.data?.count || completedTasksResponse.count || 0
        }
      } else {
        // No projects, use API count (should be 0)
        tasksCompleted = completedTasksResponse.data?.count || completedTasksResponse.count || 0
      }

      // Get mentors: accepted connections where the student is the initiator
      // In mentorship, the student initiates (user_id) and mentor is the target (target_user_id)
      const connections = acceptedConnections.data || acceptedConnections || []
      const mentors = connections.filter((conn) => conn.user_id === user.id)

      setStats({
        myProjects: myProjects.length,
        collaborations: collaborations.length,
        tasksCompleted: tasksCompleted,
        mentors: mentors.length,
      })

      // Combine and sort by created_at, get most recent
      const recentProjectsList = [...myProjects, ...collaborations]
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 5)

      setRecentProjects(recentProjectsList)
    } catch (error) {
      console.error('Error loading dashboard data:', error)
      // Set defaults on error
      setStats({
        myProjects: 0,
        collaborations: 0,
        tasksCompleted: 0,
        mentors: 0,
      })
      setRecentProjects([])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-background pb-20 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white dark:bg-background border-b border-gray-200 dark:border-border shadow-sm">
        <div className="px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-shrink-0 min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-foreground truncate">Student Dashboard</h1>
              <p className="text-sm text-gray-600 dark:text-foreground/70 mt-1 truncate">
                Welcome back, {user?.full_name || 'Student'}!
              </p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <ThemeToggle className="text-slate-700 dark:text-white/80 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 rounded-lg transition-all" />
              <NotificationBell className="text-slate-700 dark:text-white/80 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 rounded-lg transition-all" />
              <Button
                variant="ghost"
                size="icon"
                className="text-slate-700 dark:text-white/80 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 rounded-lg transition-all relative group flex-shrink-0"
                onClick={() => navigate('/invitations')}
                title="Project Invitations"
              >
                <div className="relative">
                  <Mail className="w-5 h-5 transition-transform group-hover:scale-110" />
                  {pendingInvitationsCount > 0 && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center border-2 border-white dark:border-background shadow-lg"
                    >
                      <span className="text-xs font-bold text-white">
                        {pendingInvitationsCount > 9 ? '9+' : pendingInvitationsCount}
                      </span>
                    </motion.div>
                  )}
                </div>
              </Button>
              <div className="relative flex-shrink-0" ref={menuRef}>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowLogoutMenu(!showLogoutMenu)}
                  className="rounded-full hover:ring-2 hover:ring-blue-500/50 transition-all"
                  aria-label="User menu"
                >
                  {user?.profile_photo ? (
                    <img
                      src={user.profile_photo}
                      alt={user.full_name}
                      className="w-9 h-9 rounded-full object-cover ring-2 ring-blue-500/30"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold shadow-lg">
                      {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                  )}
                </Button>
                {showLogoutMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 py-2 z-50"
                  >
                    <button
                      onClick={() => {
                        navigate('/profile')
                        setShowLogoutMenu(false)
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                      View Profile
                    </button>
                    <button
                      onClick={() => {
                        navigate('/profile/edit')
                        setShowLogoutMenu(false)
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 transition-colors"
                    >
                      <Settings className="w-4 h-4" />
                      Edit Profile
                    </button>
                    <div className="border-t border-slate-200 dark:border-slate-700 my-1"></div>
                    <button
                      onClick={() => {
                        handleLogout()
                        setShowLogoutMenu(false)
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </motion.div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="px-6 py-6 max-w-7xl mx-auto space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="admin-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-blue-100 dark:bg-blue-500/20 rounded-lg">
                  <Briefcase className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">My Projects</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-foreground">{stats.myProjects}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="admin-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-green-100 dark:bg-green-500/20 rounded-lg">
                  <Users className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Collaborations</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-foreground">{stats.collaborations}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="admin-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-yellow-100 dark:bg-yellow-500/20 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Tasks Completed</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-foreground">{stats.tasksCompleted}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="admin-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-purple-100 dark:bg-purple-500/20 rounded-lg">
                  <BookOpen className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Mentors</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-foreground">{stats.mentors}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Button
            variant="outline"
            className="h-24 flex-col border-gray-200 dark:border-border bg-white dark:bg-background hover:bg-gray-50 dark:hover:bg-secondary"
            onClick={() => navigate('/projects')}
          >
            <div className="p-2 bg-blue-100 dark:bg-blue-500/20 rounded-lg mb-2">
              <Briefcase className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <span className="text-sm font-medium text-gray-900 dark:text-foreground">Browse Projects</span>
          </Button>

          <Button
            variant="outline"
            className="h-24 flex-col border-gray-200 dark:border-border bg-white dark:bg-background hover:bg-gray-50 dark:hover:bg-secondary"
            onClick={() => navigate('/intelligent-matching')}
          >
            <div className="p-2 bg-green-100 dark:bg-green-500/20 rounded-lg mb-2">
              <Sparkles className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <span className="text-sm font-medium text-gray-900 dark:text-foreground">Smart Matching</span>
          </Button>

          <Button
            variant="outline"
            className="h-24 flex-col border-gray-200 dark:border-border bg-white dark:bg-background hover:bg-gray-50 dark:hover:bg-secondary"
            onClick={() => navigate('/mentors')}
          >
            <div className="p-2 bg-purple-100 dark:bg-purple-500/20 rounded-lg mb-2">
              <BookOpen className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <span className="text-sm font-medium text-gray-900 dark:text-foreground">Find Mentors</span>
          </Button>

          <Button
            variant="outline"
            className="h-24 flex-col border-gray-200 dark:border-border bg-white dark:bg-background hover:bg-gray-50 dark:hover:bg-secondary"
            onClick={() => navigate('/teams-collaborators')}
          >
            <div className="p-2 bg-indigo-100 dark:bg-indigo-500/20 rounded-lg mb-2">
              <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <span className="text-sm font-medium text-gray-900 dark:text-foreground">My Teams</span>
          </Button>
        </div>

        {/* Intelligent Matching Card */}
        <Card className="admin-card mb-6 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-500/10 dark:to-pink-500/10 border-purple-200 dark:border-purple-500/30">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              Intelligent Matching System
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 dark:text-foreground/70 mb-4">
              Discover students with similar skills and interests. Our AI-powered matching system automatically calculates compatibility scores and updates in real-time.
            </p>
            <div className="flex gap-3">
              <Button
                onClick={() => navigate('/intelligent-matching')}
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white shadow-md"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                View Matches
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/teams-collaborators')}
                className="border-purple-200 dark:border-purple-500/30 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-500/10"
              >
                <Users className="w-4 h-4 mr-2" />
                My Teams
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Skills & Interests Management */}
        <Card className="admin-card">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
              Skills & Interests
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 dark:text-foreground/70 mb-4">
              Manage your skills and interests to help others find you and discover better matches.
            </p>
            <Button
              onClick={() => navigate('/skills-interests')}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Manage Skills & Interests
            </Button>
          </CardContent>
        </Card>

        {/* Recent Projects */}
        <Card className="admin-card">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
              Recent Projects
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-gray-500 dark:text-foreground/70">Loading projects...</div>
            ) : recentProjects.length > 0 ? (
              <div className="space-y-3">
                {recentProjects.map((project) => (
                  <div
                    key={project.id}
                    className="p-4 bg-gray-50 dark:bg-secondary/30 rounded-lg border border-gray-200 dark:border-border cursor-pointer hover:bg-gray-100 dark:hover:bg-secondary/50"
                    onClick={() => navigate(`/projects/${project.id}`)}
                  >
                    <h4 className="font-semibold text-gray-900 dark:text-foreground mb-2">{project.title}</h4>
                    <p className="text-sm text-gray-600 dark:text-foreground/70 line-clamp-2">
                      {project.description || 'No description provided'}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Briefcase className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-foreground/30" />
                <p className="text-gray-500 dark:text-foreground/70 mb-4">No projects yet</p>
                <Button
                  onClick={() => navigate('/projects/create')}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create Your First Project
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <BottomNav />
    </div>
  )
}

export default StudentDashboard
