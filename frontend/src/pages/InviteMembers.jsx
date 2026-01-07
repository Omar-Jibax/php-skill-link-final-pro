import { useState, useEffect, useMemo, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ArrowLeft, 
  Search, 
  Filter, 
  X, 
  User, 
  Check, 
  UserPlus, 
  Sparkles,
  Award,
  GraduationCap,
  Mail,
  MapPin,
  Star,
  TrendingUp,
  Users,
  Briefcase,
  SlidersHorizontal
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { getUsers, sendProjectInvitation, getProject, getProjectSkills, getProjectMembers } from '@/services/projectService'
import { getUserSkills } from '@/services/skillService'
import { useAuth } from '@/hooks/useAuth'
import { showSuccess, showError, showWarning } from '@/lib/toast'
import BottomNav from '@/components/layout/BottomNav'

const InviteMembers = () => {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const [users, setUsers] = useState([])
  const [project, setProject] = useState(null)
  const [projectSkills, setProjectSkills] = useState([])
  const [projectMembers, setProjectMembers] = useState([])
  const [invitedUsers, setInvitedUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState({})
  const [showFilters, setShowFilters] = useState(false)
  const [skillFilter, setSkillFilter] = useState(null)
  const [roleFilter, setRoleFilter] = useState('all')

  useEffect(() => {
    if (projectId) {
      loadProject()
      loadProjectSkills()
      loadProjectMembers()
    }
    // Load all users immediately on mount
    loadUsers()
  }, [projectId])

  useEffect(() => {
    // Debounce search queries, but load immediately if search is cleared
    const debounceTimer = setTimeout(() => {
      loadUsers()
    }, searchQuery ? 300 : 0)

    return () => clearTimeout(debounceTimer)
  }, [searchQuery, skillFilter, roleFilter, projectMembers, project])

  const loadProject = async () => {
    try {
      const data = await getProject(projectId)
      // Ensure we're using the actual project data from API
      if (data && typeof data === 'object') {
        setProject(data)
      } else {
        console.error('Invalid project data received:', data)
        showError('Failed to load project information')
      }
    } catch (error) {
      console.error('Error loading project:', error)
      showError('Failed to load project information. Please try again.')
    }
  }

  const loadProjectSkills = async () => {
    try {
      const data = await getProjectSkills(projectId)
      // Ensure we're using the actual project skills data from API
      if (Array.isArray(data)) {
        setProjectSkills(data)
      } else if (data && Array.isArray(data.data)) {
        setProjectSkills(data.data)
      } else {
        console.warn('Invalid project skills data format:', data)
        setProjectSkills([])
      }
    } catch (error) {
      console.error('Error loading project skills:', error)
      // Don't show error to user - just use empty array for skills
      setProjectSkills([])
    }
  }

  const loadProjectMembers = async () => {
    try {
      const data = await getProjectMembers(projectId)
      // Ensure we're using the actual project members data from API
      if (Array.isArray(data)) {
        setProjectMembers(data)
      } else if (data && Array.isArray(data.data)) {
        setProjectMembers(data.data)
      } else {
        console.warn('Invalid project members data format:', data)
        setProjectMembers([])
      }
    } catch (error) {
      console.error('Error loading project members:', error)
      // Don't show error to user - just use empty array for members
      setProjectMembers([])
    }
  }

  // Check if current user is the project owner
  const isOwner = useMemo(() => {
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
  }, [project?.owner_id, user?.id])

  const loadUsers = async () => {
    setLoading(true)
    try {
      const filters = {
        exclude: user?.id,
      }
      // Only add search filter if there's a search query
      if (searchQuery && searchQuery.trim()) {
        filters.search = searchQuery.trim()
      }
      const data = await getUsers(filters)
      
      // Ensure data is an array
      let usersList = []
      if (Array.isArray(data)) {
        usersList = data
      } else if (data && Array.isArray(data.data)) {
        usersList = data.data
      } else if (data && data.users && Array.isArray(data.users)) {
        usersList = data.users
      } else {
        console.warn('Invalid users data format:', data)
        usersList = []
      }
      
      // Get list of existing member user IDs (including owner)
      const existingMemberIds = new Set()
      
      // Add owner ID
      if (project?.owner_id) {
        const ownerId = project.owner_id
        existingMemberIds.add(String(ownerId))
        existingMemberIds.add(Number(ownerId))
      }
      
      // Add existing project member user IDs
      projectMembers.forEach(member => {
        const memberUserId = member.user_id || member.user?.id
        if (memberUserId) {
          existingMemberIds.add(String(memberUserId))
          existingMemberIds.add(Number(memberUserId))
        }
      })
      
      // Filter out the project owner and existing members from the list
      const filteredData = usersList.filter(u => {
        if (!u?.id) return true
        
        const userId = u.id
        const userIdStr = String(userId)
        const userIdNum = Number(userId)
        
        // Check if user is owner or already a member
        if (existingMemberIds.has(userIdStr) || existingMemberIds.has(userIdNum)) {
          return false
        }
        
        // Additional check: compare with owner_id directly
        if (project?.owner_id) {
          const ownerId = project.owner_id
          const ownerNum = Number(ownerId)
          const userNum = Number(userId)
          
          if (!isNaN(ownerNum) && !isNaN(userNum) && ownerNum === userNum) {
            return false
          }
          
          if (String(ownerId) === String(userId)) {
            return false
          }
        }
        
        return true
      })
      
      // Fetch skills for each user (using real API data)
      const usersWithSkills = await Promise.all(
        filteredData.map(async (u) => {
          try {
            // Fetch user skills using the service (real API call)
            const skills = await getUserSkills(u.id)
            
            // Ensure skills is an array
            const skillsArray = Array.isArray(skills) ? skills : []
            
            // Calculate match percentage based on project skills (real data)
            let matchScore = 0
            if (projectSkills.length > 0 && skillsArray.length > 0) {
              const matchingSkills = skillsArray.filter(us => {
                const userSkillId = us.skill_id || us.skill?.id || us.id
                return projectSkills.some(ps => {
                  const projectSkillId = ps.skill_id || ps.skill?.id || ps.id
                  return userSkillId === projectSkillId
                })
              })
              matchScore = Math.round((matchingSkills.length / projectSkills.length) * 100)
            } else if (projectSkills.length === 0) {
              matchScore = 50 // Default if project has no skills
            } else {
              matchScore = 30 // Low match if user has no skills
            }
            
            return {
              ...u,
              skills: skillsArray,
              matchPercentage: matchScore,
            }
          } catch (error) {
            console.error(`Error loading skills for user ${u.id}:`, error)
            // Return user data even if skills fail to load
            return {
              ...u,
              skills: [],
              matchPercentage: 30,
            }
          }
        })
      )
      
      // Sort by match percentage
      usersWithSkills.sort((a, b) => b.matchPercentage - a.matchPercentage)
      setUsers(usersWithSkills)
    } catch (error) {
      console.error('Error loading users:', error)
      showError('Failed to load users. Please try again.')
      setUsers([])
    } finally {
      setLoading(false)
    }
  }

  const handleInvite = useCallback(async (userId) => {
    // Frontend validation: Check if user is trying to invite themselves (the owner)
    if (isOwner && project?.owner_id) {
      const ownerId = project.owner_id
      const targetUserId = userId
      
      // Compare IDs (handle type mismatches)
      const ownerNum = Number(ownerId)
      const targetUserNum = Number(targetUserId)
      
      let isSelf = false
      if (!isNaN(ownerNum) && !isNaN(targetUserNum)) {
        isSelf = ownerNum === targetUserNum
      } else {
        isSelf = String(ownerId) === String(targetUserId)
      }
      
      if (isSelf) {
        showWarning(
          `Action not allowed\nYou are the owner of "${project.title || 'this project'}". Owners can directly manage members without sending invitations.`
        )
        return
      }
    }
    
    setSending(prev => ({ ...prev, [userId]: true }))
    try {
      await sendProjectInvitation(projectId, userId)
      setInvitedUsers([...invitedUsers, userId])
      showSuccess('Invitation sent successfully!')
    } catch (error) {
      console.error('Error sending invitation:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Failed to send invitation'
      const validationErrors = error.response?.data?.errors
      
      if (validationErrors) {
        const errorText = Object.values(validationErrors).flat().join(', ')
        // Check for specific error messages
        if (errorText.toLowerCase().includes('owner') || errorText.toLowerCase().includes('yourself') || errorText.toLowerCase().includes('action not allowed')) {
          showWarning(errorText || `You are the owner of "${project?.title || 'this project'}". Owners can directly manage members without sending invitations.`)
        } else {
          showError(errorText || errorMessage)
        }
      } else {
        // Check for owner-related errors in the main message
        if (errorMessage.toLowerCase().includes('owner') || errorMessage.toLowerCase().includes('yourself') || errorMessage.toLowerCase().includes('action not allowed')) {
          showWarning(errorMessage || `You are the owner of "${project?.title || 'this project'}". Owners can directly manage members without sending invitations.`)
        } else {
          showError(errorMessage)
        }
      }
    } finally {
      setSending(prev => ({ ...prev, [userId]: false }))
    }
  }, [projectId, invitedUsers, isOwner, project])

  const filteredUsers = useMemo(() => {
    let filtered = [...users]
    
    // Filter by skill
    if (skillFilter) {
      filtered = filtered.filter(u => 
        u.skills?.some(s => s.skill_id === skillFilter || s.skill?.id === skillFilter)
      )
    }
    
    // Filter by role
    if (roleFilter !== 'all') {
      filtered = filtered.filter(u => {
        const roleLevel = u.role?.role_level
        if (roleFilter === 'student') return roleLevel === 3
        if (roleFilter === 'mentor') return roleLevel === 2
        return true
      })
    }
    
    return filtered
  }, [users, skillFilter, roleFilter])

  const getMatchColor = (percentage) => {
    if (percentage >= 80) return 'text-green-600 dark:text-green-400'
    if (percentage >= 60) return 'text-blue-600 dark:text-blue-400'
    if (percentage >= 40) return 'text-yellow-600 dark:text-yellow-400'
    return 'text-gray-600 dark:text-gray-400'
  }

  const getMatchBgColor = (percentage) => {
    if (percentage >= 80) return 'bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/30'
    if (percentage >= 60) return 'bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30'
    if (percentage >= 40) return 'bg-yellow-50 dark:bg-yellow-500/10 border-yellow-200 dark:border-yellow-500/30'
    return 'bg-gray-50 dark:bg-gray-500/10 border-gray-200 dark:border-gray-500/30'
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-background dark:via-background dark:to-background pb-20 md:pb-0">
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
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">Invite Members</h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {project?.title || 'Find collaborators for your project'}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowFilters(!showFilters)}
              className={`text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-all hover:scale-110 ${
                showFilters ? 'bg-blue-100 dark:bg-blue-500/20' : ''
              }`}
              title="Toggle filters"
            >
              <SlidersHorizontal className="w-5 h-5" />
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
              placeholder="Search by name, email, skills, or university..."
              className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 pl-12 pr-4 py-6 text-base shadow-sm focus:shadow-md transition-shadow"
            />
          </div>
        </div>

        {/* Owner Info Message */}
        {isOwner && project && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <Card className="bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-blue-900 dark:text-blue-300 mb-1">
                      Project Owner
                    </p>
                    <p className="text-sm text-blue-700 dark:text-blue-400">
                      You are the owner of "{project.title}". Owners can directly manage members without sending invitations.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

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
                  {/* Role Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Role
                    </label>
                    <div className="flex gap-2 flex-wrap">
                      {['all', 'student', 'mentor'].map((role) => (
                        <button
                          key={role}
                          onClick={() => setRoleFilter(role)}
                          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                            roleFilter === role
                              ? 'bg-blue-500 text-white shadow-md'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                          }`}
                        >
                          {role.charAt(0).toUpperCase() + role.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Skills Filter */}
                  {projectSkills.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Filter by Skill
                      </label>
                      <div className="flex gap-2 flex-wrap">
                        <button
                          onClick={() => setSkillFilter(null)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            !skillFilter
                              ? 'bg-blue-500 text-white'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                          }`}
                        >
                          All Skills
                        </button>
                        {projectSkills.map((ps) => (
                          <button
                            key={ps.skill_id || ps.id}
                            onClick={() => setSkillFilter(ps.skill_id || ps.skill?.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                              skillFilter === (ps.skill_id || ps.skill?.id)
                                ? 'bg-blue-500 text-white'
                                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                            }`}
                          >
                            {ps.skill?.name || 'Unknown'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results Count */}
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {filteredUsers.length} {filteredUsers.length === 1 ? 'person' : 'people'} found
          </p>
          {invitedUsers.length > 0 && (
            <p className="text-sm text-green-600 dark:text-green-400 font-medium">
              {invitedUsers.length} {invitedUsers.length === 1 ? 'invitation sent' : 'invitations sent'}
            </p>
          )}
        </div>

        {/* Users List */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="bg-white dark:bg-background border-gray-200 dark:border-border animate-pulse">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-gray-200 dark:bg-gray-700" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredUsers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredUsers.map((userItem, index) => {
              const isInvited = invitedUsers.includes(userItem.id)
              const isSending = sending[userItem.id]
              
              return (
                <motion.div
                  key={userItem.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ y: -4 }}
                >
                  <Card className="bg-white dark:bg-background border-gray-200 dark:border-border hover:border-blue-300 dark:hover:border-blue-500/50 transition-all duration-300 shadow-sm hover:shadow-xl overflow-hidden group">
                    <CardContent className="p-6">
                      {/* User Header */}
                      <div className="flex items-start gap-4 mb-4">
                        <div className="relative">
                          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-xl font-bold border-4 border-white dark:border-background shadow-lg">
                            {userItem.profile_picture_url ? (
                              <img
                                src={userItem.profile_picture_url}
                                alt={userItem.full_name}
                                className="w-full h-full rounded-full object-cover"
                              />
                            ) : (
                              <User className="w-8 h-8" />
                            )}
                          </div>
                          {userItem.is_online && (
                            <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full border-2 border-white dark:border-background" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-1 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                            {userItem.full_name || 'Unknown User'}
                          </h3>
                          {userItem.role && (
                            <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1">
                              <Briefcase className="w-3 h-3" />
                              {userItem.role.name || 'Student'}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Match Score */}
                      <div className={`mb-4 p-3 rounded-lg border ${getMatchBgColor(userItem.matchPercentage)}`}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-gray-600 dark:text-gray-400">Match Score</span>
                          <span className={`text-lg font-bold ${getMatchColor(userItem.matchPercentage)}`}>
                            {userItem.matchPercentage}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${userItem.matchPercentage}%` }}
                            transition={{ delay: 0.3, duration: 0.5 }}
                            className={`h-2 rounded-full ${
                              userItem.matchPercentage >= 80 ? 'bg-green-500' :
                              userItem.matchPercentage >= 60 ? 'bg-blue-500' :
                              userItem.matchPercentage >= 40 ? 'bg-yellow-500' :
                              'bg-gray-400'
                            }`}
                          />
                        </div>
                      </div>

                      {/* User Info */}
                      <div className="space-y-2 mb-4">
                        {userItem.email && (
                          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                            <Mail className="w-4 h-4" />
                            <span className="truncate">{userItem.email}</span>
                          </div>
                        )}
                        {userItem.university && (
                          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                            <GraduationCap className="w-4 h-4" />
                            <span className="truncate">{userItem.university}</span>
                          </div>
                        )}
                      </div>

                      {/* Skills */}
                      {userItem.skills && userItem.skills.length > 0 && (
                        <div className="mb-4">
                          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Skills</p>
                          <div className="flex flex-wrap gap-1.5">
                            {userItem.skills.slice(0, 3).map((skill) => (
                              <span
                                key={skill.skill_id || skill.id}
                                className="px-2 py-0.5 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded text-xs font-medium text-blue-700 dark:text-blue-300"
                              >
                                {skill.skill?.name || skill.name}
                              </span>
                            ))}
                            {userItem.skills.length > 3 && (
                              <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-xs font-medium text-gray-600 dark:text-gray-400">
                                +{userItem.skills.length - 3}
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Invite Button */}
                      <Button
                        onClick={() => !isInvited && handleInvite(userItem.id)}
                        disabled={isInvited || isSending}
                        className={`w-full transition-all ${
                          isInvited
                            ? 'bg-green-500 hover:bg-green-600 text-white'
                            : 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-md hover:shadow-lg'
                        }`}
                      >
                        {isSending ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                            Sending...
                          </>
                        ) : isInvited ? (
                          <>
                            <Check className="w-4 h-4 mr-2" />
                            Invited
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-4 h-4 mr-2" />
                            Invite to Project
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16"
          >
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-500/20 dark:to-purple-500/20 mb-6">
              <Users className="w-10 h-10 text-blue-500 dark:text-blue-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No Users Found
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md mx-auto">
              {searchQuery
                ? 'Try adjusting your search or filters to find collaborators.'
                : 'No users available to invite at the moment.'}
            </p>
            {searchQuery && (
              <Button
                onClick={() => setSearchQuery('')}
                variant="outline"
                className="border-gray-200 dark:border-border"
              >
                Clear Search
              </Button>
            )}
          </motion.div>
        )}
      </main>

      <BottomNav />
    </div>
  )
}

export default InviteMembers

