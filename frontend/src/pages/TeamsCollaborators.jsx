import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  ArrowLeft,
  Users,
  Briefcase,
  Calendar,
  TrendingUp,
  CheckCircle2,
  Clock,
  XCircle,
  UserPlus,
  MessageCircle,
  ExternalLink,
  Sparkles,
  Crown,
  Shield,
  UserCheck,
  Globe,
  Lock,
  UserCheck2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import BottomNav from '@/components/layout/BottomNav'
import { getProjects, getProjectMembers } from '@/services/projectService'
import { useAuth } from '@/hooks/useAuth'

const TeamsCollaborators = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('teams')
  const [myProjects, setMyProjects] = useState([])
  const [collaborations, setCollaborations] = useState([])
  const [loading, setLoading] = useState(true)
  const [teamMembersMap, setTeamMembersMap] = useState({}) // Map projectId -> members array

  useEffect(() => {
    console.log('TeamsCollaborators mounted, user:', user)
    if (user && user.id) {
      loadData()
    } else {
      console.log('User not available, setting loading to false')
      setLoading(false)
    }
  }, [user])

  const loadData = async () => {
    setLoading(true)
    try {
      // Check if user is available
      if (!user || !user.id) {
        console.error('User not available')
        setMyProjects([])
        setCollaborations([])
        return
      }

      console.log('Loading teams data for user:', user.id)
      
      // Get all projects
      const allProjects = await getProjects()
      console.log('All projects loaded:', allProjects?.length || 0)
      
      if (!Array.isArray(allProjects)) {
        console.error('Projects data is not an array:', allProjects)
        setMyProjects([])
        setCollaborations([])
        return
      }
      
      // Get projects where user is owner
      const ownedProjects = allProjects.filter(p => p.owner_id === user.id || p.owner_id === parseInt(user.id))
      console.log('Owned projects:', ownedProjects.length)
      
      // Get projects where user is a member (but not owner)
      // Optimize: Only check projects that are not owned by user
      const memberProjects = []
      const projectsToCheck = allProjects.filter(p => {
        const ownerId = p.owner_id || p.owner?.id
        return ownerId !== user.id && ownerId !== parseInt(user.id)
      })
      
      console.log('Projects to check for membership:', projectsToCheck.length)
      
      // Use Promise.all for parallel processing (more efficient)
      const membershipChecks = await Promise.all(
        projectsToCheck.map(async (project) => {
          try {
            const members = await getProjectMembers(project.id)
            const isMember = Array.isArray(members) && members.some(m => {
              const memberId = m.user_id || m.user?.id || m.id
              return memberId === user.id || memberId === parseInt(user.id)
            })
            return isMember ? project : null
          } catch (error) {
            console.error(`Error loading members for project ${project.id}:`, error)
            return null
          }
        })
      )
      
      // Filter out null values
      const validMemberProjects = membershipChecks.filter(p => p !== null)
      console.log('Member projects:', validMemberProjects.length)
      
      setMyProjects(ownedProjects)
      setCollaborations(validMemberProjects)
      
      // Load team members for all projects
      await loadTeamMembers([...ownedProjects, ...validMemberProjects])
    } catch (error) {
      console.error('Error loading teams data:', error)
      // Set empty arrays on error to show empty state
      setMyProjects([])
      setCollaborations([])
    } finally {
      setLoading(false)
    }
  }

  const loadTeamMembers = async (projects) => {
    try {
      const membersMap = {}
      
      // Load members for each project in parallel
      const memberPromises = projects.map(async (project) => {
        try {
          const members = await getProjectMembers(project.id)
          membersMap[project.id] = Array.isArray(members) ? members : []
        } catch (error) {
          console.error(`Error loading members for project ${project.id}:`, error)
          membersMap[project.id] = []
        }
      })
      
      await Promise.all(memberPromises)
      setTeamMembersMap(membersMap)
    } catch (error) {
      console.error('Error loading team members:', error)
    }
  }

  const getInitials = (name) => {
    if (!name) return '?'
    const parts = name.trim().split(' ')
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    }
    return name.substring(0, 2).toUpperCase()
  }

  const getTeamMembers = (projectId) => {
    return teamMembersMap[projectId] || []
  }

  const getTeamDisplay = (projectId, maxVisible = 4) => {
    const members = getTeamMembers(projectId)
    if (members.length === 0) return null
    
    const visibleMembers = members.slice(0, maxVisible)
    const remainingCount = Math.max(0, members.length - maxVisible)
    
    return { visibleMembers, remainingCount, total: members.length }
  }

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
        return <UserCheck2 className="w-4 h-4" />
      default:
        return <Globe className="w-4 h-4" />
    }
  }

  // Show loading state if user is not loaded yet
  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-white/70">Loading...</div>
      </div>
    )
  }

  console.log('Rendering TeamsCollaborators, loading:', loading, 'myProjects:', myProjects.length, 'collaborations:', collaborations.length)

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-background dark:via-background dark:to-background pb-20 md:pb-0 relative z-10">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-background/80 backdrop-blur-lg border-b border-gray-200 dark:border-border shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-all hover:scale-110"
                title="Go back"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg">
                <Users className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">Teams & Collaborators</h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">Manage your active teams and collaborations</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-500/10 dark:to-blue-600/10 border-blue-200 dark:border-blue-500/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-blue-600 dark:text-blue-400 mb-1">My Projects</p>
                  <p className="text-2xl font-bold text-blue-900 dark:text-blue-300">{myProjects.length}</p>
                </div>
                <Briefcase className="w-8 h-8 text-blue-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-500/10 dark:to-purple-600/10 border-purple-200 dark:border-purple-500/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-purple-600 dark:text-purple-400 mb-1">Collaborations</p>
                  <p className="text-2xl font-bold text-purple-900 dark:text-purple-300">{collaborations.length}</p>
                </div>
                <UserCheck className="w-8 h-8 text-purple-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-500/10 dark:to-green-600/10 border-green-200 dark:border-green-500/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-green-600 dark:text-green-400 mb-1">Total Teams</p>
                  <p className="text-2xl font-bold text-green-900 dark:text-green-300">{myProjects.length + collaborations.length}</p>
                </div>
                <Users className="w-8 h-8 text-green-500 opacity-50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
          <TabsList className="grid w-full grid-cols-2 bg-white dark:bg-background border border-gray-200 dark:border-border">
            <TabsTrigger 
              value="teams"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-indigo-600 data-[state=active]:text-white"
            >
              <Briefcase className="w-4 h-4 mr-2" />
              My Projects ({myProjects.length})
            </TabsTrigger>
            <TabsTrigger 
              value="collaborations"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-600 data-[state=active]:text-white"
            >
              <UserCheck className="w-4 h-4 mr-2" />
              Collaborations ({collaborations.length})
            </TabsTrigger>
          </TabsList>

          {/* Content */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i} className="bg-white dark:bg-background border-gray-200 dark:border-border animate-pulse">
                  <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded-t-lg" />
                  <CardContent className="p-6 space-y-4">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <>
              <TabsContent value="teams" className="space-y-4 mt-6">
              {myProjects.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {myProjects.map((project, index) => (
                    <motion.div
                      key={project.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      whileHover={{ y: -4 }}
                      className="cursor-pointer"
                      onClick={() => navigate(`/projects/${project.id}`)}
                    >
                      <Card className="bg-white dark:bg-background border-gray-200 dark:border-border hover:border-blue-300 dark:hover:border-blue-500/50 transition-all duration-300 shadow-sm hover:shadow-xl overflow-hidden group">
                        {/* Project Header */}
                        <div className="h-32 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 relative overflow-hidden">
                          <div className="absolute inset-0 bg-black/10 group-hover:bg-black/5 transition-colors" />
                          <div className="absolute top-3 right-3 flex items-center gap-2">
                            {getStatusBadge(project.status)}
                            <div className="p-1.5 bg-white/20 dark:bg-black/20 backdrop-blur-sm rounded-lg">
                              {getVisibilityIcon(project.visibility)}
                            </div>
                          </div>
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
                          <div className="flex items-start justify-between mb-3">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white line-clamp-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                              {project.title}
                            </h3>
                            <Crown className="w-5 h-5 text-yellow-500" title="You are the owner" />
                          </div>

                          <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-2 min-h-[2.5rem]">
                            {project.summary || project.description || 'No description available'}
                          </p>

                          {/* Team Members Section */}
                          {(() => {
                            const teamInfo = getTeamDisplay(project.id)
                            if (teamInfo && teamInfo.total > 0) {
                              return (
                                <div className="mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
                                  <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                      <Users className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                                      <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                                        Team ({teamInfo.total})
                                      </span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    {/* Team Member Avatars */}
                                    <div className="flex items-center -space-x-2">
                                      {teamInfo.visibleMembers.map((member, idx) => {
                                        const memberUser = member.user || {}
                                        const memberName = memberUser.full_name || memberUser.name || 'Unknown'
                                        const initials = getInitials(memberName)
                                        const isOwner = member.role === 'Owner' || memberUser.id === project.owner_id
                                        
                                        return (
                                          <div
                                            key={member.id || idx}
                                            className="relative group"
                                            title={`${memberName}${isOwner ? ' (Owner)' : ''}`}
                                          >
                                            <div className={`w-8 h-8 rounded-full border-2 ${
                                              isOwner 
                                                ? 'border-yellow-400 dark:border-yellow-500 bg-gradient-to-br from-yellow-400 to-yellow-600' 
                                                : 'border-white dark:border-gray-800 bg-gradient-to-br from-blue-500 to-purple-600'
                                            } flex items-center justify-center text-white text-xs font-semibold shadow-md hover:scale-110 transition-transform cursor-pointer`}>
                                              {initials}
                                            </div>
                                            {isOwner && (
                                              <Crown className="absolute -top-1 -right-1 w-3 h-3 text-yellow-400" />
                                            )}
                                          </div>
                                        )
                                      })}
                                    </div>
                                    
                                    {/* Remaining Members Count */}
                                    {teamInfo.remainingCount > 0 && (
                                      <div className="w-8 h-8 rounded-full border-2 border-white dark:border-gray-800 bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-400 text-xs font-semibold shadow-md">
                                        +{teamInfo.remainingCount}
                                      </div>
                                    )}
                                  </div>
                                  
                                  {/* Team Member Names */}
                                  <div className="mt-2 flex flex-wrap gap-1">
                                    {teamInfo.visibleMembers.map((member, idx) => {
                                      const memberUser = member.user || {}
                                      const memberName = memberUser.full_name || memberUser.name || 'Unknown'
                                      const isOwner = member.role === 'Owner' || memberUser.id === project.owner_id
                                      
                                      return (
                                        <span
                                          key={member.id || idx}
                                          className={`text-xs px-2 py-0.5 rounded-full ${
                                            isOwner
                                              ? 'bg-yellow-100 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border border-yellow-300 dark:border-yellow-500/30'
                                              : 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400 border border-blue-300 dark:border-blue-500/30'
                                          } font-medium`}
                                        >
                                          {memberName.split(' ')[0]}
                                          {isOwner && <Crown className="w-3 h-3 inline ml-1" />}
                                        </span>
                                      )
                                    })}
                                    {teamInfo.remainingCount > 0 && (
                                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-600 font-medium">
                                        +{teamInfo.remainingCount} more
                                      </span>
                                    )}
                                  </div>
                                </div>
                              )
                            }
                            return null
                          })()}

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

                          <Button
                            className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-md hover:shadow-lg transition-all"
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate(`/projects/${project.id}`)
                            }}
                          >
                            View Project
                            <ExternalLink className="w-4 h-4 ml-2" />
                          </Button>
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
                    <Briefcase className="w-10 h-10 text-blue-500 dark:text-blue-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    No Projects Yet
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md mx-auto">
                    Start creating projects to build your portfolio and collaborate with others.
                  </p>
                  <Button
                    onClick={() => navigate('/projects/create')}
                    className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-md"
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    Create Your First Project
                  </Button>
                </motion.div>
              )}
            </TabsContent>

            <TabsContent value="collaborations" className="space-y-4">
              {collaborations.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {collaborations.map((project, index) => (
                    <motion.div
                      key={project.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      whileHover={{ y: -4 }}
                      className="cursor-pointer"
                      onClick={() => navigate(`/projects/${project.id}`)}
                    >
                      <Card className="bg-white dark:bg-background border-gray-200 dark:border-border hover:border-purple-300 dark:hover:border-purple-500/50 transition-all duration-300 shadow-sm hover:shadow-xl overflow-hidden group">
                        {/* Project Header */}
                        <div className="h-32 bg-gradient-to-br from-purple-500 via-pink-500 to-rose-500 relative overflow-hidden">
                          <div className="absolute inset-0 bg-black/10 group-hover:bg-black/5 transition-colors" />
                          <div className="absolute top-3 right-3 flex items-center gap-2">
                            {getStatusBadge(project.status)}
                            <div className="p-1.5 bg-white/20 dark:bg-black/20 backdrop-blur-sm rounded-lg">
                              {getVisibilityIcon(project.visibility)}
                            </div>
                          </div>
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
                          <div className="flex items-start justify-between mb-3">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white line-clamp-1 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                              {project.title}
                            </h3>
                            <UserCheck className="w-5 h-5 text-purple-500" title="You are a collaborator" />
                          </div>

                          <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-2 min-h-[2.5rem]">
                            {project.summary || project.description || 'No description available'}
                          </p>

                          {/* Team Members Section */}
                          {(() => {
                            const teamInfo = getTeamDisplay(project.id)
                            if (teamInfo && teamInfo.total > 0) {
                              return (
                                <div className="mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
                                  <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                      <Users className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                                      <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                                        Team ({teamInfo.total})
                                      </span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    {/* Team Member Avatars */}
                                    <div className="flex items-center -space-x-2">
                                      {teamInfo.visibleMembers.map((member, idx) => {
                                        const memberUser = member.user || {}
                                        const memberName = memberUser.full_name || memberUser.name || 'Unknown'
                                        const initials = getInitials(memberName)
                                        const isOwner = member.role === 'Owner' || memberUser.id === project.owner_id
                                        
                                        return (
                                          <div
                                            key={member.id || idx}
                                            className="relative group"
                                            title={`${memberName}${isOwner ? ' (Owner)' : ''}`}
                                          >
                                            <div className={`w-8 h-8 rounded-full border-2 ${
                                              isOwner 
                                                ? 'border-yellow-400 dark:border-yellow-500 bg-gradient-to-br from-yellow-400 to-yellow-600' 
                                                : 'border-white dark:border-gray-800 bg-gradient-to-br from-purple-500 to-pink-600'
                                            } flex items-center justify-center text-white text-xs font-semibold shadow-md hover:scale-110 transition-transform cursor-pointer`}>
                                              {initials}
                                            </div>
                                            {isOwner && (
                                              <Crown className="absolute -top-1 -right-1 w-3 h-3 text-yellow-400" />
                                            )}
                                          </div>
                                        )
                                      })}
                                    </div>
                                    
                                    {/* Remaining Members Count */}
                                    {teamInfo.remainingCount > 0 && (
                                      <div className="w-8 h-8 rounded-full border-2 border-white dark:border-gray-800 bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-400 text-xs font-semibold shadow-md">
                                        +{teamInfo.remainingCount}
                                      </div>
                                    )}
                                  </div>
                                  
                                  {/* Team Member Names */}
                                  <div className="mt-2 flex flex-wrap gap-1">
                                    {teamInfo.visibleMembers.map((member, idx) => {
                                      const memberUser = member.user || {}
                                      const memberName = memberUser.full_name || memberUser.name || 'Unknown'
                                      const isOwner = member.role === 'Owner' || memberUser.id === project.owner_id
                                      
                                      return (
                                        <span
                                          key={member.id || idx}
                                          className={`text-xs px-2 py-0.5 rounded-full ${
                                            isOwner
                                              ? 'bg-yellow-100 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border border-yellow-300 dark:border-yellow-500/30'
                                              : 'bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-400 border border-purple-300 dark:border-purple-500/30'
                                          } font-medium`}
                                        >
                                          {memberName.split(' ')[0]}
                                          {isOwner && <Crown className="w-3 h-3 inline ml-1" />}
                                        </span>
                                      )
                                    })}
                                    {teamInfo.remainingCount > 0 && (
                                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-600 font-medium">
                                        +{teamInfo.remainingCount} more
                                      </span>
                                    )}
                                  </div>
                                </div>
                              )
                            }
                            return null
                          })()}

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

                          <Button
                            className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white shadow-md hover:shadow-lg transition-all"
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate(`/projects/${project.id}`)
                            }}
                          >
                            View Project
                            <ExternalLink className="w-4 h-4 ml-2" />
                          </Button>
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
                  <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-500/20 dark:to-pink-500/20 mb-6">
                    <UserCheck className="w-10 h-10 text-purple-500 dark:text-purple-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    No Collaborations Yet
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md mx-auto">
                    Join projects or accept invitations to start collaborating with other students.
                  </p>
                  <Button
                    onClick={() => navigate('/projects')}
                    className="bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white shadow-md"
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    Browse Projects
                  </Button>
                </motion.div>
              )}
              </TabsContent>
            </>
          )}
        </Tabs>
      </main>

      <BottomNav />
    </div>
  )
}

export default TeamsCollaborators

