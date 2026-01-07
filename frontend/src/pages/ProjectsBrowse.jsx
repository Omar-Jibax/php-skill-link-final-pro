import { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Search, 
  Filter, 
  Plus, 
  Calendar, 
  Users, 
  TrendingUp, 
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowLeft,
  Briefcase,
  Globe,
  Lock,
  UserCheck,
  Sparkles,
  UserPlus
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import BottomNav from '@/components/layout/BottomNav'
import { getProjects } from '@/services/projectService'
import { useAuth } from '@/hooks/useAuth'
import RequestToJoinModal from '@/components/projects/RequestToJoinModal'
import { api } from '@/lib/api'
import { showError } from '@/lib/toast'

const ProjectsBrowse = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('recent')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showFilters, setShowFilters] = useState(false)
  const [selectedProject, setSelectedProject] = useState(null)
  const [showRequestModal, setShowRequestModal] = useState(false)
  const [projectRequestCounts, setProjectRequestCounts] = useState({})

  useEffect(() => {
    loadProjects()
  }, [])

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      loadProjects()
    }, 300)

    return () => clearTimeout(debounceTimer)
  }, [searchQuery])

  const loadProjects = async () => {
    setLoading(true)
    try {
      const data = await getProjects({ search: searchQuery })
      setProjects(data)
      
      // Load request counts for all projects
      const counts = {}
      await Promise.all(
        data.map(async (project) => {
          if (project.id) {
            try {
              const response = await api.get(`/project-invitations/project/${project.id}`)
              const allInvitations = response.data || response || []
              // Count pending requests (where sender is not the owner)
              const pendingRequests = allInvitations.filter(inv =>
                inv.status === 'pending' &&
                inv.sender_id !== project.owner_id &&
                inv.receiver_id === project.owner_id
              )
              counts[project.id] = pendingRequests.length
            } catch (error) {
              console.error(`Error loading request count for project ${project.id}:`, error)
              counts[project.id] = 0
            }
          }
        })
      )
      setProjectRequestCounts(counts)
    } catch (error) {
      console.error('Error loading projects:', error)
    } finally {
      setLoading(false)
    }
  }

  // Check if project has reached request limit
  const isRequestLimitReached = (project) => {
    if (!project.max_requests) return false // Unlimited
    const currentRequests = projectRequestCounts[project.id] || 0
    return currentRequests >= project.max_requests
  }

  // Get request status badge text
  const getRequestStatusText = (project) => {
    if (!project.max_requests) {
      const currentRequests = projectRequestCounts[project.id] || 0
      return currentRequests > 0 ? `Open (${currentRequests} requests)` : 'Open'
    }
    const currentRequests = projectRequestCounts[project.id] || 0
    const isClosed = currentRequests >= project.max_requests
    return isClosed 
      ? `Closed (${currentRequests} / ${project.max_requests})`
      : `Open (${currentRequests} / ${project.max_requests})`
  }

  const isProjectOwner = (project) => {
    // CRITICAL: Default to FALSE (show button) unless we're 100% certain user is owner
    // This ensures the button shows for all projects except the ones user actually owns
    
    // If no user or project, definitely not owner (show button)
    if (!user || !project) return false
    
    // Get user ID - try multiple possible field names
    const userId = user.id ?? user.user_id ?? user.userId
    if (!userId) return false // No user ID = not owner (show button)
    
    // Get owner ID - try multiple possible locations in project object
    const ownerId = project.owner_id ?? project.owner?.id ?? project.ownerId
    
    // If no owner ID found, assume not owner (show button)
    // This handles new projects and projects with missing data
    if (ownerId === null || ownerId === undefined || ownerId === '') return false
    
    // Strict comparison: only return true if IDs match exactly
    // Use loose equality (==) to handle string/number mismatches, but be strict about it
    try {
      // Try numeric comparison first (most reliable)
      const userNum = Number(userId)
      const ownerNum = Number(ownerId)
      
      if (!isNaN(userNum) && !isNaN(ownerNum)) {
        // Both are valid numbers - compare numerically
        return userNum === ownerNum
      }
      
      // Fallback: string comparison (exact match, trimmed)
      return String(userId).trim() === String(ownerId).trim()
    } catch (error) {
      // Any error = assume not owner (show button)
      return false
    }
  }

  const isProjectMember = (project) => {
    // Check if current user is already a member of the project
    // If members data is not available, return false (assume not a member)
    if (!user || !project) return false
    
    // If members array is not present or empty, assume user is not a member
    if (!project.members || !Array.isArray(project.members) || project.members.length === 0) {
      return false
    }
    
    const userId = user.id ?? user.user_id ?? user.userId
    if (!userId) return false
    
    // Check if user is in the members array
    return project.members.some(member => {
      const memberId = member.user_id ?? member.user?.id ?? member.id
      if (!memberId) return false
      
      // Compare IDs (handle both string and number)
      const userNum = Number(userId)
      const memberNum = Number(memberId)
      
      if (!isNaN(userNum) && !isNaN(memberNum)) {
        return userNum === memberNum
      }
      
      return String(userId).trim() === String(memberId).trim()
    })
  }

  const handleRequestToJoin = (e, project) => {
    e.stopPropagation()
    setSelectedProject(project)
    setShowRequestModal(true)
  }

  const filteredProjects = useMemo(() => {
    let filtered = [...projects]
    
    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(p => p.status === statusFilter)
    }
    
    return filtered
  }, [projects, statusFilter])

  const sortedProjects = useMemo(() => {
    const sorted = [...filteredProjects]
    switch (sortBy) {
      case 'recent':
        return sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      case 'name':
        return sorted.sort((a, b) => a.title.localeCompare(b.title))
      case 'progress':
        return sorted.sort((a, b) => (b.progress || 0) - (a.progress || 0))
      default:
        return sorted
    }
  }, [filteredProjects, sortBy])

  const handleViewDetails = useCallback((projectId) => {
    navigate(`/projects/${projectId}`)
  }, [navigate])

  const getStatusBadge = (status) => {
    const statusConfig = {
      ongoing: { 
        icon: Clock, 
        color: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
        label: 'Ongoing'
      },
      completed: { 
        icon: CheckCircle2, 
        color: 'bg-green-500/20 text-green-300 border-green-500/30',
        label: 'Completed'
      },
      cancelled: { 
        icon: XCircle, 
        color: 'bg-red-500/20 text-red-300 border-red-500/30',
        label: 'Cancelled'
      }
    }
    
    const config = statusConfig[status] || statusConfig.ongoing
    const Icon = config.icon
    
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${config.color}`}>
        <Icon className="w-3 h-3" />
        {config.label}
      </span>
    )
  }

  const getVisibilityIcon = (visibility) => {
    switch (visibility) {
      case 'public':
        return <Globe className="w-4 h-4" />
      case 'private':
        return <Lock className="w-4 h-4" />
      case 'team':
        return <UserCheck className="w-4 h-4" />
      default:
        return <Globe className="w-4 h-4" />
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-background dark:via-background dark:to-background pb-20 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-background/80 backdrop-blur-lg border-b border-gray-200 dark:border-border shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Back Button */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-all hover:scale-110"
                title="Go back"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg">
                <Briefcase className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">Browse Projects</h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">{sortedProjects.length} projects found</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowFilters(!showFilters)}
              className="text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-all hover:scale-110"
              title="Toggle filters"
            >
              <Filter className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects by name, description, or skills..."
              className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 pl-12 pr-4 py-6 text-base shadow-sm focus:shadow-md transition-shadow"
            />
          </div>
        </div>

        {/* Filters */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mb-6 overflow-hidden"
            >
              <Card className="bg-white dark:bg-background border-gray-200 dark:border-border shadow-sm">
                <CardContent className="p-4 space-y-4">
                  {/* Status Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Status
                    </label>
                    <div className="flex gap-2 flex-wrap">
                      {['all', 'ongoing', 'completed', 'cancelled'].map((status) => (
                        <button
                          key={status}
                          onClick={() => setStatusFilter(status)}
                          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                            statusFilter === status
                              ? 'bg-blue-500 text-white shadow-md'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                          }`}
                        >
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sort */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Sort By
                    </label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="w-full bg-white dark:bg-background border border-gray-200 dark:border-border rounded-lg px-3 py-2 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="recent">Most Recent</option>
                      <option value="name">Name (A-Z)</option>
                      <option value="progress">Progress</option>
                    </select>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Projects Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="bg-white dark:bg-background border-gray-200 dark:border-border animate-pulse">
                <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded-t-lg" />
                <CardContent className="p-6 space-y-4">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full" />
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : sortedProjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedProjects.map((project, index) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05, duration: 0.3 }}
                whileHover={{ y: -4 }}
                className="cursor-pointer"
                onClick={() => handleViewDetails(project.id)}
              >
                <Card className="bg-white dark:bg-background border-gray-200 dark:border-border hover:border-blue-300 dark:hover:border-blue-500/50 transition-all duration-300 shadow-sm hover:shadow-xl overflow-hidden group">
                  {/* Project Image/Header */}
                  <div className="relative h-48 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 overflow-hidden">
                    <div className="absolute inset-0 bg-black/10 group-hover:bg-black/5 transition-colors" />
                    <div className="absolute top-4 right-4 flex items-center gap-2">
                      {getStatusBadge(project.status)}
                      <div className="p-1.5 bg-white/20 dark:bg-black/20 backdrop-blur-sm rounded-lg">
                        {getVisibilityIcon(project.visibility)}
                      </div>
                    </div>
                    {/* Request Status Badge */}
                    {project.max_requests !== null && project.max_requests !== undefined && (
                      <div className="absolute top-4 left-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium backdrop-blur-sm ${
                          isRequestLimitReached(project)
                            ? 'bg-red-500/90 text-white'
                            : 'bg-green-500/90 text-white'
                        }`}>
                          {isRequestLimitReached(project) ? (
                            <>
                              <XCircle className="w-3 h-3" />
                              Closed
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              {getRequestStatusText(project)}
                            </>
                          )}
                        </span>
                      </div>
                    )}
                    {project.progress !== undefined && (
                      <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-black/20">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${project.progress || 0}%` }}
                          transition={{ delay: 0.3, duration: 0.5 }}
                          className="h-full bg-white"
                        />
                      </div>
                    )}
                  </div>

                  <CardContent className="p-6">
                    {/* Title */}
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 line-clamp-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {project.title}
                    </h3>

                    {/* Description */}
                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-2 min-h-[2.5rem]">
                      {project.summary || project.description || 'No description available'}
                    </p>

                    {/* Stats */}
                    <div className="flex items-center gap-4 mb-4 text-xs text-gray-500 dark:text-gray-400">
                      {project.created_at && (
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>{new Date(project.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                        </div>
                      )}
                      {project.progress !== undefined && (
                        <div className="flex items-center gap-1">
                          <TrendingUp className="w-4 h-4" />
                          <span>{project.progress || 0}%</span>
                        </div>
                      )}
                    </div>

                    {/* Skills */}
                    {project.skills && project.skills.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {project.skills.slice(0, 3).map((skill) => (
                          <span
                            key={skill.skill_id || skill.id}
                            className="px-2.5 py-1 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-md text-xs font-medium text-blue-700 dark:text-blue-300"
                          >
                            {skill.skill?.name || skill.name}
                          </span>
                        ))}
                        {project.skills.length > 3 && (
                          <span className="px-2.5 py-1 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md text-xs font-medium text-gray-600 dark:text-gray-400">
                            +{project.skills.length - 3}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Team Members */}
                    {project.members && project.members.length > 0 && (
                      <div className="flex items-center justify-between mb-4 pt-4 border-t border-gray-200 dark:border-border">
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-2">
                            {project.members.slice(0, 3).map((member, idx) => (
                              <div
                                key={member.id || idx}
                                className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 border-2 border-white dark:border-background flex items-center justify-center text-xs text-white font-medium"
                                title={member.user?.full_name || member.full_name || 'Member'}
                              >
                                {member.user?.full_name?.[0] || member.full_name?.[0] || 'U'}
                              </div>
                            ))}
                          </div>
                          {project.members.length > 3 && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              +{project.members.length - 3}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                          <Users className="w-4 h-4" />
                          <span>{project.members.length}</span>
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-2">
                      {/* 
                        Show "Request to Join" button for ALL projects where:
                        - User is NOT the owner
                        - User is NOT already a member
                        This ensures all students can request to join any project they don't own and aren't members of.
                        Works for:
                        - All existing projects
                        - Newly created projects (automatically)
                        - Projects from any user
                        - Works even if user is not logged in (redirects to login)
                      */}
                      {!isProjectOwner(project) && !isProjectMember(project) && (
                        <Button
                          className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          disabled={isRequestLimitReached(project)}
                          onClick={(e) => {
                            e.stopPropagation()
                            if (isRequestLimitReached(project)) {
                              showError('This project has reached the maximum number of allowed requests and is no longer accepting new participants.')
                              return
                            }
                            if (!user) {
                              // If not logged in, redirect to login page
                              navigate('/login')
                            } else {
                              // User is logged in, open request modal
                              handleRequestToJoin(e, project)
                            }
                          }}
                          title={isRequestLimitReached(project) ? 'This project is no longer accepting new requests' : 'Request to join this project'}
                        >
                          <UserPlus className="w-4 h-4 mr-2" />
                          {isRequestLimitReached(project) ? 'Requests Closed' : 'Request to Join'}
                        </Button>
                      )}
                      <Button
                        className={`${!isProjectOwner(project) && !isProjectMember(project) ? 'flex-1' : 'w-full'} bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-md hover:shadow-lg transition-all group`}
                        onClick={(e) => {
                          e.stopPropagation()
                          handleViewDetails(project.id)
                        }}
                      >
                        View Details
                        <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16"
          >
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-500/20 dark:to-purple-500/20 mb-6">
              <Sparkles className="w-10 h-10 text-blue-500 dark:text-blue-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No Projects Found
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md mx-auto">
              {searchQuery || statusFilter !== 'all'
                ? 'Try adjusting your search or filters to find what you\'re looking for.'
                : 'Get started by creating your first project or browse public projects.'}
            </p>
            <Button
              onClick={() => navigate('/projects/create')}
              className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-md"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Project
            </Button>
          </motion.div>
        )}
      </main>

      {/* Floating Action Button */}
      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-24 right-4 md:bottom-8 md:right-8 z-50"
      >
        <Button
          size="lg"
          className="rounded-full w-16 h-16 p-0 shadow-2xl bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white"
          onClick={() => navigate('/projects/create')}
        >
          <Plus className="w-7 h-7" />
        </Button>
      </motion.div>

      {/* Request to Join Modal */}
      <RequestToJoinModal
        open={showRequestModal}
        onClose={() => {
          setShowRequestModal(false)
          setSelectedProject(null)
        }}
        project={selectedProject}
        currentUser={user}
        onRequestSubmitted={() => {
          setShowRequestModal(false)
          setSelectedProject(null)
          loadProjects()
        }}
      />

      <BottomNav />
    </div>
  )
}

export default ProjectsBrowse
