import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  ExternalLink,
  Github,
  Figma,
  Edit2,
  Calendar,
  Users,
  CheckCircle2,
  Clock,
  Target,
  TrendingUp,
  Globe,
  Lock,
  UserPlus,
  MessageSquare,
  Activity,
  Briefcase,
  Sparkles,
  X,
  Bell,
  Shield
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog'
import { getProject, getProjectMembers, getProjectSkills, requestToJoinProject, deleteProject } from '@/services/projectService'
import { getProjectTasks } from '@/services/taskService'
import { getNotifications } from '@/services/notificationService'
import { useAuth } from '@/hooks/useAuth'
import { showSuccess, showError, showWarning, showInfo } from '@/lib/toast'
import { isAuthenticated } from '@/lib/auth'
import { getDashboardPath } from '@/utils/roleRedirect'
import BottomNav from '@/components/layout/BottomNav'
import RequestToJoinModal from '@/components/projects/RequestToJoinModal'
import ProjectRequestsPanel from '@/components/projects/ProjectRequestsPanel'
import ManagePermissionsModal from '@/components/projects/ManagePermissionsModal'
import { api } from '@/lib/api'

const ProjectDetails = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [project, setProject] = useState(null)
  const [members, setMembers] = useState([])
  const [skills, setSkills] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [showRequestModal, setShowRequestModal] = useState(false)
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0)
  const [permissionsModalMember, setPermissionsModalMember] = useState(null)
  const [projectActivity, setProjectActivity] = useState([])
  const [loadingActivity, setLoadingActivity] = useState(false)
  const [isRequestLimitReached, setIsRequestLimitReached] = useState(false)

  useEffect(() => {
    loadProject()
  }, [id])

  useEffect(() => {
    if (!project || !user) return
    
    // Calculate isOwner inline to avoid reference error
    const checkIsOwner = () => {
      if (!project?.owner_id || !user?.id) return false
      const ownerId = project.owner_id
      const userId = user.id
      if (typeof ownerId === 'number' && typeof userId === 'number') {
        return ownerId === userId
      }
      if (typeof ownerId === 'string' && typeof userId === 'string') {
        return ownerId === userId
      }
      const ownerNum = Number(ownerId)
      const userNum = Number(userId)
      if (!isNaN(ownerNum) && !isNaN(userNum)) {
        return ownerNum === userNum
      }
      return String(ownerId) === String(userId)
    }
    
    const isOwnerCheck = checkIsOwner()
    
    if (project?.owner_id && user?.id && isOwnerCheck && id) {
      loadPendingRequestsCount()
    }
    // Also check limit for non-owners
    if (project && !isOwnerCheck && project.max_requests !== null && project.max_requests !== undefined) {
      loadPendingRequestsCount()
    }
  }, [project?.owner_id, project?.max_requests, user?.id, id, project, user])

  useEffect(() => {
    if (id && user?.id && project && activeTab === 'activity') {
      loadProjectActivity()
    }
  }, [id, user?.id, project, activeTab])

  const loadProject = async () => {
    setLoading(true)
    try {
      const [projectData, membersData, skillsData, tasksData] = await Promise.all([
        getProject(id),
        getProjectMembers(id),
        getProjectSkills(id),
        getProjectTasks(id).catch(() => []), // Load tasks, default to empty array on error
      ])
      setProject(projectData)
      setMembers(membersData)
      setSkills(skillsData)
      setTasks(Array.isArray(tasksData) ? tasksData : [])
    } catch (error) {
      console.error('Error loading project:', error)
    } finally {
      setLoading(false)
    }
  }

  // Normalize task status (similar to TasksTab)
  const normalizeTaskStatus = (status) => {
    if (!status) return ''
    const normalized = String(status).toLowerCase().trim()
    if (normalized === 'done' || normalized === 'completed' || normalized === 'complete') return 'done'
    if (normalized === 'in_progress' || normalized === 'inprogress' || normalized === 'in progress') return 'in_progress'
    if (normalized === 'todo' || normalized === 'to do' || normalized === 'to_do') return 'todo'
    return normalized
  }

  // Calculate progress based on completed tasks
  const calculateProgress = () => {
    if (!tasks || tasks.length === 0) {
      return project?.progress || 0
    }
    
    const completedTasks = tasks.filter(t => {
      const status = normalizeTaskStatus(t.status)
      return status === 'done'
    }).length
    const totalTasks = tasks.length
    return totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
  }

  const projectProgress = calculateProgress()

  // Determine effective project status based on task completion
  const getEffectiveStatus = () => {
    // If project is explicitly cancelled, return cancelled
    if (project?.status?.toLowerCase() === 'cancelled') {
      return 'cancelled'
    }
    
    // If we have tasks, check if all are completed
    if (tasks && tasks.length > 0) {
      const completedTasks = tasks.filter(t => {
        const status = normalizeTaskStatus(t.status)
        return status === 'done'
      }).length
      
      // If all tasks are completed, project is effectively completed
      if (completedTasks === tasks.length && tasks.length > 0) {
        return 'completed'
      }
    }
    
    // Otherwise, use the database status (or default to 'ongoing')
    return project?.status?.toLowerCase() || 'ongoing'
  }

  const effectiveStatus = getEffectiveStatus()

  const loadPendingRequestsCount = async () => {
    try {
      const response = await api.get(`/project-invitations/project/${id}`)
      const allInvitations = response.data || response || []
      // Filter to show only pending requests (where sender is not the owner)
      const pending = allInvitations.filter(inv =>
        inv.status === 'pending' &&
        inv.sender_id !== project?.owner_id &&
        inv.receiver_id === project?.owner_id
      )
      const count = pending.length
      setPendingRequestsCount(count)
      
      // Check if request limit is reached
      if (project?.max_requests !== null && project?.max_requests !== undefined) {
        setIsRequestLimitReached(count >= project.max_requests)
      } else {
        setIsRequestLimitReached(false)
      }
    } catch (error) {
      console.error('Error loading pending requests count:', error)
      setPendingRequestsCount(0)
      setIsRequestLimitReached(false)
    }
  }

  const loadProjectActivity = async () => {
    if (!id || !user?.id) return
    
    setLoadingActivity(true)
    try {
      // Get all notifications for the user
      const notifications = await getNotifications(user.id)
      
      // Filter notifications related to this project
      const projectNotifications = notifications.filter(n => 
        n.project_id === parseInt(id) || 
        n.project_id === id ||
        (n.link && n.link.includes(`/projects/${id}`)) ||
        (n.type && n.type.includes('project') && project && (n.message?.includes(project.title) || n.title?.includes(project.title)))
      )

      // Get project tasks
      let tasks = []
      try {
        const tasksResponse = await api.get(`/tasks/project/${id}`)
        tasks = Array.isArray(tasksResponse.data) ? tasksResponse.data : (tasksResponse.data?.data || [])
      } catch (error) {
        console.error('Error loading tasks:', error)
      }

      // Get project invitations
      let invitations = []
      try {
        const invResponse = await api.get(`/project-invitations/project/${id}`)
        invitations = Array.isArray(invResponse.data) ? invResponse.data : (invResponse.data?.data || [])
      } catch (error) {
        console.error('Error loading invitations:', error)
      }

      // Combine all activities
      const activities = []

      // Add notifications
      projectNotifications.forEach(notif => {
        activities.push({
          id: `notif_${notif.id}`,
          type: notif.type || 'notification',
          message: notif.message || notif.title || 'Activity',
          timestamp: notif.created_at,
          icon: getActivityIcon(notif.type),
          color: getActivityColor(notif.type),
        })
      })

      // Add task activities
      tasks.forEach(task => {
        activities.push({
          id: `task_${task.id}`,
          type: 'task_created',
          message: `Task "${task.title}" was created`,
          timestamp: task.created_at,
          icon: Briefcase,
          color: 'text-green-500',
        })

        if (task.updated_at && task.updated_at !== task.created_at) {
          activities.push({
            id: `task_update_${task.id}`,
            type: 'task_updated',
            message: `Task "${task.title}" was updated`,
            timestamp: task.updated_at,
            icon: Edit2,
            color: 'text-blue-500',
          })
        }
      })

      // Add invitation activities
      invitations.forEach(inv => {
        if (inv.status === 'accepted') {
          activities.push({
            id: `inv_accepted_${inv.id}`,
            type: 'member_joined',
            message: `New member joined the project`,
            timestamp: inv.updated_at || inv.created_at,
            icon: UserPlus,
            color: 'text-purple-500',
          })
        }
      })

      // Sort by timestamp (newest first)
      activities.sort((a, b) => {
        const dateA = new Date(a.timestamp)
        const dateB = new Date(b.timestamp)
        return dateB - dateA
      })

      setProjectActivity(activities.slice(0, 50)) // Limit to 50 most recent
    } catch (error) {
      console.error('Error loading project activity:', error)
      setProjectActivity([])
    } finally {
      setLoadingActivity(false)
    }
  }

  const getActivityIcon = (type) => {
    switch (type) {
      case 'project_invite':
      case 'project_join_request':
        return UserPlus
      case 'task_assigned':
      case 'task_created':
        return Briefcase
      case 'permissions_updated':
        return Shield
      case 'project_update':
        return Edit2
      case 'message':
        return MessageSquare
      default:
        return Activity
    }
  }

  const getActivityColor = (type) => {
    switch (type) {
      case 'project_invite':
      case 'project_join_request':
        return 'text-green-500'
      case 'task_assigned':
      case 'task_created':
        return 'text-orange-500'
      case 'permissions_updated':
        return 'text-blue-500'
      case 'project_update':
        return 'text-purple-500'
      case 'message':
        return 'text-indigo-500'
      default:
        return 'text-gray-500'
    }
  }

  const formatActivityTime = (timestamp) => {
    if (!timestamp) return 'Just now'
    
    const date = new Date(timestamp)
    const now = new Date()
    const diffInSeconds = Math.floor((now - date) / 1000)
    
    if (diffInSeconds < 60) return 'Just now'
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined })
  }

  const handleRequestToJoin = () => {
    // Check if user is authenticated
    if (!isAuthenticated() || !user) {
      showWarning('Please log in to request to join this project')
      navigate('/login', { state: { returnTo: `/projects/${id}` } })
      return
    }

    if (!project?.owner_id) {
      showWarning('Unable to send request: Project owner information not available')
      return
    }
    setShowRequestModal(true)
  }

  const handleRequestSubmitted = () => {
    setShowRequestModal(false)
    loadProject()
  }

  // Check if current user is the project owner
  // Enhanced check to ensure all owners can grant permissions (handles type mismatches)
  const isOwner = (() => {
    if (!project?.owner_id || !user?.id) {
      return false
    }
    
    const ownerId = project.owner_id
    const userId = user.id
    
    // Try numeric comparison first (most reliable)
    if (typeof ownerId === 'number' && typeof userId === 'number') {
      return ownerId === userId
    }
    
    // Handle string/number mismatches
    if (typeof ownerId === 'string' && typeof userId === 'string') {
      return ownerId === userId
    }
    
    // Convert both to numbers if possible
    const ownerNum = Number(ownerId)
    const userNum = Number(userId)
    
    if (!isNaN(ownerNum) && !isNaN(userNum)) {
      return ownerNum === userNum
    }
    
    // Fallback to string comparison
    return String(ownerId) === String(userId)
  })()
  
  const isMember = members.some(m => {
    const memberUserId = m.user_id || m.user?.id
    return memberUserId === user?.id || memberUserId === parseInt(user?.id)
  })

  const handleDeleteClick = () => {
    if (!isOwner) {
      showError('You can only delete your own projects')
      return
    }
    setShowDeleteDialog(true)
  }

  const handleDeleteProject = async () => {
    setDeleting(true)
    try {
      await deleteProject(id)
      showSuccess('Project deleted successfully!')
      setShowDeleteDialog(false)
      navigate('/projects')
    } catch (error) {
      console.error('Error deleting project:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Failed to delete project'
      if (errorMessage.toLowerCase().includes('unauthorized') || errorMessage.toLowerCase().includes('own')) {
        showError('You can only delete your own projects')
      } else {
        showError(errorMessage)
      }
      setShowDeleteDialog(false)
    } finally {
      setDeleting(false)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'ongoing':
        return 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/30'
      case 'completed':
        return 'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-500/30'
      case 'cancelled':
        return 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-500/30'
      default:
        return 'bg-gray-100 dark:bg-gray-500/20 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-500/30'
    }
  }

  const getVisibilityIcon = (visibility) => {
    switch (visibility) {
      case 'public':
        return <Globe className="w-4 h-4" />
      case 'team':
        return <Users className="w-4 h-4" />
      case 'private':
        return <Lock className="w-4 h-4" />
      default:
        return <Globe className="w-4 h-4" />
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-background flex items-center justify-center pb-20 md:pb-0">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-foreground/70">Loading project...</p>
        </div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-background flex items-center justify-center pb-20 md:pb-0">
        <Card className="admin-card max-w-md">
          <CardContent className="p-8 text-center">
            <Briefcase className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-foreground/30" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-foreground mb-2">Project Not Found</h2>
            <p className="text-gray-600 dark:text-foreground/70 mb-6">The project you're looking for doesn't exist or has been removed.</p>
            <Button onClick={() => navigate('/projects')} className="bg-blue-600 hover:bg-blue-700 text-white">
              Browse Projects
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-background pb-20 md:pb-0">
      {/* Hero Section with Cover Image */}
      <div className="relative">
        {/* Cover Image/Background */}
        <div className="h-48 md:h-64 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 relative overflow-hidden">
          <div className="absolute inset-0 bg-black/20"></div>
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
            }}
          ></div>
        </div>

        {/* Header with Back Button */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-10">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              // Navigate to appropriate dashboard based on user role
              // This ensures we always go to the dashboard, not just browser history
              const dashboardPath = getDashboardPath(user)
              navigate(dashboardPath)
            }}
            className="bg-gray-800/90 dark:bg-gray-900/90 backdrop-blur-sm hover:bg-gray-700 dark:hover:bg-gray-800 shadow-lg rounded-full transition-all hover:scale-110"
            title="Go back to dashboard"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </Button>
        </div>

        {/* Project Info Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/60 to-transparent">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-4">
                  <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(effectiveStatus)}`}>
                    {effectiveStatus === 'ongoing' && <Clock className="w-3 h-3" />}
                    {effectiveStatus === 'completed' && <CheckCircle2 className="w-3 h-3" />}
                    {effectiveStatus === 'cancelled' && <X className="w-3 h-3" />}
                    {effectiveStatus?.charAt(0).toUpperCase() + effectiveStatus?.slice(1)}
                  </span>
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 dark:bg-background/20 backdrop-blur-sm text-white border border-white/30">
                    {getVisibilityIcon(project.visibility)}
                    {project.visibility?.charAt(0).toUpperCase() + project.visibility?.slice(1)}
                  </span>
                </div>
                <h1 className="text-3xl md:text-4xl font-bold text-white mb-6 drop-shadow-lg">
                  {project.title}
                </h1>
                {project.summary && (
                  <p className="text-white/90 text-sm md:text-base max-w-2xl drop-shadow">
                    {project.summary}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
        {/* Action Button */}
        <div className="mb-6 flex gap-3 flex-wrap">
          {(isOwner || isMember) && (
            <Button
              onClick={() => navigate(`/collaboration/${id}`)}
              size="lg"
              className="w-full md:w-auto bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all"
            >
              <MessageSquare className="w-5 h-5 mr-2" />
              Collaboration Workspace
            </Button>
          )}
          {isOwner ? (
            <>
              <Button
                onClick={() => navigate(`/projects/${id}/edit`)}
                size="lg"
                className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all"
              >
                <Edit2 className="w-5 h-5 mr-2" />
                Edit Project
              </Button>
              <Button
                onClick={handleDeleteClick}
                size="lg"
                variant="outline"
                className="w-full md:w-auto border-red-500 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 shadow-lg hover:shadow-xl transition-all"
              >
                <X className="w-5 h-5 mr-2" />
                Delete Project
              </Button>
            </>
          ) : !isMember ? (
            <>
              {project.max_requests !== null && project.max_requests !== undefined && (
                <div className="w-full md:w-auto">
                  <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium ${
                    isRequestLimitReached
                      ? 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-500/30'
                      : 'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-500/30'
                  }`}>
                    {isRequestLimitReached ? (
                      <>
                        <X className="w-4 h-4" />
                        Closed ({pendingRequestsCount} / {project.max_requests})
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Open ({pendingRequestsCount} / {project.max_requests})
                      </>
                    )}
                  </span>
                </div>
              )}
              <Button
                onClick={handleRequestToJoin}
                size="lg"
                disabled={isRequestLimitReached}
                className="w-full md:w-auto bg-green-600 hover:bg-green-700 text-white shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                title={isRequestLimitReached ? 'This project has reached the maximum number of allowed requests and is no longer accepting new participants.' : 'Request to join this project'}
              >
                <UserPlus className="w-5 h-5 mr-2" />
                {isRequestLimitReached ? 'Requests Closed' : 'Request to Join'}
              </Button>
            </>
          ) : (
            <Button
              onClick={() => navigate(`/projects/${id}/tasks`)}
              size="lg"
              className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all"
            >
              <Briefcase className="w-5 h-5 mr-2" />
              View Tasks
            </Button>
          )}
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card className="admin-card border-l-4 border-l-blue-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-600 dark:text-foreground/70 mb-1">Progress</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{projectProgress}%</p>
                </div>
                <TrendingUp className="w-8 h-8 text-blue-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="admin-card border-l-4 border-l-purple-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-600 dark:text-foreground/70 mb-1">Team Members</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{members.length}</p>
                </div>
                <Users className="w-8 h-8 text-purple-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="admin-card border-l-4 border-l-green-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-600 dark:text-foreground/70 mb-1">Skills Required</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{skills.length}</p>
                </div>
                <Sparkles className="w-8 h-8 text-green-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          {project.deadline && (
            <Card className="admin-card border-l-4 border-l-orange-500">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-600 dark:text-foreground/70 mb-1">Deadline</p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-foreground">
                      {new Date(project.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                  <Calendar className="w-8 h-8 text-orange-500 opacity-50" />
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className={`grid w-full ${isOwner ? 'grid-cols-5' : 'grid-cols-4'} bg-white dark:bg-background border border-gray-200 dark:border-border shadow-sm mb-6`}>
            <TabsTrigger
              value="overview"
              className="data-[state=active]:bg-blue-50 dark:data-[state=active]:bg-blue-500/10 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 data-[state=active]:font-semibold"
            >
              Overview
            </TabsTrigger>
            <TabsTrigger
              value="team"
              className="data-[state=active]:bg-blue-50 dark:data-[state=active]:bg-blue-500/10 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 data-[state=active]:font-semibold"
            >
              Team
            </TabsTrigger>
            {isOwner && (
              <TabsTrigger
                value="requests"
                className="data-[state=active]:bg-blue-50 dark:data-[state=active]:bg-blue-500/10 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 data-[state=active]:font-semibold relative"
              >
                <Bell className="w-4 h-4 mr-2" />
                Requests
                {pendingRequestsCount > 0 && (
                  <span className="ml-2 px-2 py-0.5 bg-red-500 text-white text-xs font-bold rounded-full">
                    {pendingRequestsCount}
                  </span>
                )}
              </TabsTrigger>
            )}
            <TabsTrigger
              value="tasks"
              className="data-[state=active]:bg-blue-50 dark:data-[state=active]:bg-blue-500/10 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 data-[state=active]:font-semibold"
            >
              Tasks
            </TabsTrigger>
            <TabsTrigger
              value="activity"
              className="data-[state=active]:bg-blue-50 dark:data-[state=active]:bg-blue-500/10 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 data-[state=active]:font-semibold"
            >
              Activity
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Description */}
            <Card className="admin-card shadow-md hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  About This Project
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 dark:text-foreground/80 leading-relaxed whitespace-pre-wrap">
                  {project.description || 'No description available for this project.'}
                </p>
              </CardContent>
            </Card>

            {/* Progress Card */}
            <Card className="admin-card shadow-md hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground flex items-center gap-2">
                    <Target className="w-5 h-5 text-green-600 dark:text-green-400" />
                    Project Progress
                  </CardTitle>
                  <span className="text-2xl font-bold text-gray-900 dark:text-foreground">
                    {projectProgress}%
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="w-full bg-gray-200 dark:bg-secondary rounded-full h-4 overflow-hidden shadow-inner">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${projectProgress}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                      className="h-full rounded-full shadow-lg"
                      style={{
                        background: 'linear-gradient(to right, #3b82f6, #8b5cf6, #10b981)'
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-foreground/70">Completion Status</span>
                    <span className="font-semibold text-gray-900 dark:text-foreground">
                      {projectProgress}% Complete
                    </span>
                  </div>
                  {tasks.length > 0 && (
                    <div className="text-xs text-gray-500 dark:text-foreground/60 pt-2 border-t border-gray-200 dark:border-gray-700">
                      {tasks.filter(t => normalizeTaskStatus(t.status) === 'done').length} of {tasks.length} tasks completed
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Required Skills */}
            {skills && skills.length > 0 && (
              <Card className="admin-card shadow-md hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                    Required Skills
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {skills.map((projectSkill) => (
                      <motion.span
                        key={projectSkill.id}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-500/20 dark:to-purple-500/20 border border-blue-200 dark:border-blue-500/30 rounded-full text-sm font-medium text-blue-700 dark:text-blue-300 shadow-sm hover:shadow-md transition-shadow"
                      >
                        {projectSkill.skill?.name || 'Unknown'}
                      </motion.span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Project Owner */}
            <Card className="admin-card shadow-md hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground flex items-center gap-2">
                  <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  Project Owner
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center shadow-lg ring-4 ring-blue-100 dark:ring-blue-500/20">
                    {project.owner?.profile_picture_url ? (
                      <img
                        src={project.owner.profile_picture_url}
                        alt={project.owner.full_name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-white font-bold text-xl">
                        {project.owner?.full_name?.charAt(0) || 'U'}
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-foreground text-lg">
                      {project.owner?.full_name || 'Unknown'}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-foreground/70">Project Creator</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Deadline */}
            {project.deadline && (
              <Card className="admin-card shadow-md hover:shadow-lg transition-shadow border-l-4 border-l-orange-500">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                    Deadline
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-orange-100 dark:bg-orange-500/20 rounded-lg">
                      <Calendar className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-foreground text-lg">
                        {new Date(project.deadline).toLocaleDateString('en-US', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-foreground/70">
                        {new Date(project.deadline) > new Date() ? 'Upcoming deadline' : 'Deadline passed'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="team" className="space-y-6">
            <Card className="admin-card shadow-md">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground flex items-center gap-2">
                    <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    Team Members ({members.length})
                  </CardTitle>
                  {isOwner && (
                    <Button
                      size="sm"
                      onClick={() => navigate(`/projects/${id}/invite`)}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <UserPlus className="w-4 h-4 mr-2" />
                      Invite Members
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {members.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {members.map((member, index) => (
                      <motion.div
                        key={member.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-secondary/30 rounded-lg border border-gray-200 dark:border-border hover:shadow-md transition-shadow"
                      >
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center shadow-md ring-2 ring-blue-100 dark:ring-blue-500/20">
                          {member.user?.profile_picture_url ? (
                            <img
                              src={member.user.profile_picture_url}
                              alt={member.user.full_name}
                              className="w-full h-full rounded-full object-cover"
                            />
                          ) : (
                            <span className="text-white font-bold">
                              {member.user?.full_name?.charAt(0) || 'U'}
                            </span>
                          )}
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900 dark:text-foreground">
                            {member.user?.full_name || 'Unknown'}
                          </h4>
                          <p className="text-sm text-gray-600 dark:text-foreground/70 capitalize">
                            {member.role || 'Member'}
                          </p>
                        </div>
                        {(member.role === 'Owner' || member.role?.toLowerCase() === 'owner') && (
                          <span className="px-2 py-1 bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-xs font-semibold rounded-full">
                            Owner
                          </span>
                        )}
                        {/* Show permissions button for owners - All owners can grant permissions */}
                        {isOwner && member.role !== 'Owner' && member.role?.toLowerCase() !== 'owner' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              setPermissionsModalMember(member)
                            }}
                            className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-500/20 p-2 rounded-lg transition-colors"
                            title="Grant Permissions - Click to manage what this member can do"
                          >
                            <Shield className="w-5 h-5" />
                          </Button>
                        )}
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Users className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-foreground/30" />
                    <p className="text-gray-600 dark:text-foreground/70 mb-4">No team members yet</p>
                    {isOwner && (
                      <Button
                        onClick={() => navigate(`/projects/${id}/invite`)}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        <UserPlus className="w-4 h-4 mr-2" />
                        Invite Team Members
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {isOwner && (
            <TabsContent value="requests" className="space-y-6">
              <ProjectRequestsPanel
                projectId={id}
                ownerId={project?.owner_id}
                onRequestUpdate={() => {
                  loadProject()
                  loadPendingRequestsCount()
                }}
              />
            </TabsContent>
          )}

          <TabsContent value="tasks" className="space-y-6">
            <Card className="admin-card shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-green-600 dark:text-green-400" />
                  Project Tasks
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <Briefcase className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-foreground/30" />
                  <p className="text-gray-600 dark:text-foreground/70 mb-6">View and manage all project tasks</p>
                  <Button
                    onClick={() => navigate(`/projects/${id}/tasks`)}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                    size="lg"
                  >
                    <Briefcase className="w-5 h-5 mr-2" />
                    View All Tasks
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="activity" className="space-y-6">
            <Card className="admin-card shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground flex items-center gap-2">
                  <Activity className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingActivity ? (
                  <div className="text-center py-12">
                    <div className="w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-600 dark:text-foreground/70">Loading activity...</p>
                  </div>
                ) : projectActivity.length > 0 ? (
                  <div className="space-y-4">
                    {projectActivity.map((activity, index) => {
                      const IconComponent = activity.icon || Activity
                      return (
                        <motion.div
                          key={activity.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className="flex items-start gap-4 p-4 rounded-lg border border-gray-200 dark:border-border hover:bg-gray-50 dark:hover:bg-secondary/30 transition-colors"
                        >
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                            activity.color === 'text-green-500' ? 'bg-green-100 dark:bg-green-500/20' :
                            activity.color === 'text-orange-500' ? 'bg-orange-100 dark:bg-orange-500/20' :
                            activity.color === 'text-blue-500' ? 'bg-blue-100 dark:bg-blue-500/20' :
                            activity.color === 'text-purple-500' ? 'bg-purple-100 dark:bg-purple-500/20' :
                            activity.color === 'text-indigo-500' ? 'bg-indigo-100 dark:bg-indigo-500/20' :
                            'bg-gray-100 dark:bg-gray-500/20'
                          }`}>
                            <IconComponent className={`w-5 h-5 ${
                              activity.color || 'text-gray-500'
                            }`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-gray-900 dark:text-foreground font-medium">
                              {activity.message}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Clock className="w-3.5 h-3.5 text-gray-400 dark:text-foreground/50" />
                              <p className="text-xs text-gray-500 dark:text-foreground/60">
                                {formatActivityTime(activity.timestamp)}
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Activity className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-foreground/30" />
                    <p className="text-gray-600 dark:text-foreground/70 mb-2">No activity yet</p>
                    <p className="text-sm text-gray-500 dark:text-foreground/50">
                      Activity will appear here as team members work on the project
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <BottomNav />

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="sm:max-w-[425px] bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 border-red-500/30 shadow-2xl">
          <DialogClose className="text-white/70 hover:text-white" />
          <DialogHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-500/20 ring-4 ring-red-500/20">
              <X className="h-8 w-8 text-red-500" />
            </div>
            <DialogTitle className="text-2xl font-bold text-white mb-2">
              Delete Project?
            </DialogTitle>
            <DialogDescription className="text-white/80 text-base">
              Are you sure you want to delete <span className="font-semibold text-white">"{project?.title}"</span>?
              <br />
              <span className="text-red-400 font-medium">This action cannot be undone.</span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-2 mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowDeleteDialog(false)}
              disabled={deleting}
              className="w-full sm:w-auto border-gray-500/50 bg-gray-800/50 text-gray-200 hover:bg-gray-700 hover:text-white hover:border-gray-400 transition-all"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleDeleteProject}
              disabled={deleting}
              className="w-full sm:w-auto bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white shadow-lg hover:shadow-xl transition-all"
            >
              {deleting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                <>
                  <X className="w-4 h-4 mr-2" />
                  Delete Project
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Request to Join Modal */}
      <RequestToJoinModal
        open={showRequestModal}
        onClose={() => setShowRequestModal(false)}
        project={project}
        currentUser={user}
        onRequestSubmitted={handleRequestSubmitted}
      />

      {/* Permissions Modal */}
      <ManagePermissionsModal
        isOpen={!!permissionsModalMember}
        onClose={() => setPermissionsModalMember(null)}
        member={permissionsModalMember}
        projectId={id}
        onPermissionsUpdated={() => loadProject()}
      />
    </div>
  )
}

export default ProjectDetails
