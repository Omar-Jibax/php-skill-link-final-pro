import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, UserPlus, Edit, Briefcase, Users, Award, MapPin, GraduationCap, Sparkles, Linkedin, Github, Globe, Mail, Calendar, Code, Heart, CheckCircle2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getUsers } from '@/services/projectService'
import { getUserSkills, getUserInterests, getUserSocialLinks } from '@/services/onboardingService'
import { getProjects } from '@/services/projectService'
import { getProjectTasks } from '@/services/taskService'
import { useAuth } from '@/hooks/useAuth'
import { api } from '@/lib/api'

const UserProfile = () => {
  const { userId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user: currentUser, checkAuth } = useAuth()
  const [profile, setProfile] = useState(null)
  const [skills, setSkills] = useState([])
  const [interests, setInterests] = useState([])
  const [projects, setProjects] = useState([])
  const [socialLinks, setSocialLinks] = useState([])
  const [connectionsCount, setConnectionsCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [imageError, setImageError] = useState(false)
  const [photoVersion, setPhotoVersion] = useState(0) // Track photo changes for cache busting
  const [connectionStatus, setConnectionStatus] = useState(null) // null, 'pending', 'accepted', 'none'
  const [connecting, setConnecting] = useState(false)
  const isOwnProfile = !userId || userId === currentUser?.id?.toString()
  const prevLocationRef = useRef(location.pathname)
  const refreshProcessedRef = useRef(null)

  const loadProfile = useCallback(async () => {
    setLoading(true)
    try {
      const targetUserId = userId || currentUser?.id
      if (!targetUserId) {
        setLoading(false)
        return
      }
      
      // Load user profile from server using the correct endpoint
      let userProfile
      try {
        const response = await api.get(`/users/${targetUserId}`)
        userProfile = response.data?.data || response.data || response
      } catch (error) {
        console.error('Error fetching user by ID, trying fallback:', error)
        // Fallback to getUsers if direct endpoint fails
        const users = await getUsers()
        userProfile = users.find(u => u.id === parseInt(targetUserId)) || users[0]
      }
      
      if (!userProfile) {
        console.error('User profile not found')
        setLoading(false)
        return
      }
      
      // Merge with currentUser data if it's own profile (to ensure photo is up-to-date)
      if (isOwnProfile && currentUser) {
        const currentPhotoUrl = currentUser.profile_photo || currentUser.profile_picture_url
        const serverPhotoUrl = userProfile.profile_photo || userProfile.profile_picture_url
        
        // Prioritize currentUser photo (most recent) over server data
        const finalPhotoUrl = currentPhotoUrl || serverPhotoUrl
        console.log('Loading profile - Photo URLs:', { currentPhotoUrl, serverPhotoUrl, finalPhotoUrl })
        
        const profileData = {
          ...userProfile,
          ...currentUser,
          profile_photo: finalPhotoUrl,
          profile_picture_url: finalPhotoUrl
        }
        console.log('Setting profile with photo:', profileData.profile_photo)
        setProfile(profileData)
        setImageError(false)
        // Increment photo version to force image refresh
        if (finalPhotoUrl) {
          setPhotoVersion(prev => prev + 1)
        }
      } else {
        console.log('Loading profile - Photo URL:', userProfile.profile_photo || userProfile.profile_picture_url)
        setProfile(userProfile)
        setImageError(false)
        // Increment photo version to force image refresh
        if (userProfile.profile_photo || userProfile.profile_picture_url) {
          setPhotoVersion(prev => prev + 1)
        }
      }

      // Load user data
      const [skillsData, interestsData, allProjectsData, linksData, connectionsResponse, membershipsResponse] = await Promise.all([
        getUserSkills(targetUserId),
        getUserInterests(targetUserId),
        getProjects(), // Get all projects
        getUserSocialLinks(targetUserId).catch(() => []),
        api.get(`/connections/accepted/${targetUserId}`).catch(() => ({ data: [] })),
        api.get(`/project-members/user/${targetUserId}`).catch(() => ({ data: [] })),
      ])

      // Get projects where user is owner
      const ownedProjects = allProjectsData.filter(p => {
        const ownerId = p.owner_id || p.owner?.id
        return ownerId === targetUserId || ownerId === parseInt(targetUserId)
      })

      // Get projects where user is a member (but not owner)
      const memberships = membershipsResponse.data || membershipsResponse || []
      const memberProjectIds = new Set(
        memberships
          .filter(m => {
            const project = m.project || {}
            const projectOwnerId = project.owner_id || project.owner?.id
            return projectOwnerId !== targetUserId && projectOwnerId !== parseInt(targetUserId)
          })
          .map(m => m.project_id)
      )
      const memberProjects = allProjectsData.filter(p => memberProjectIds.has(p.id))

      // Combine owned and member projects
      const allUserProjects = [...ownedProjects, ...memberProjects]
      
      // Remove duplicates (in case user is both owner and member somehow)
      const uniqueProjects = allUserProjects.filter((project, index, self) =>
        index === self.findIndex(p => p.id === project.id)
      )

      // Load tasks for all projects to determine completion
      const projectsWithTasks = await Promise.all(
        uniqueProjects.map(async (project) => {
          try {
            const projectTasks = await getProjectTasks(project.id).catch(() => [])
            const tasks = Array.isArray(projectTasks) ? projectTasks : []
            
            // Normalize task status
            const normalizeStatus = (status) => {
              if (!status) return ''
              const normalized = String(status).toLowerCase().trim()
              if (normalized === 'done' || normalized === 'completed' || normalized === 'complete') return 'done'
              if (normalized === 'in_progress' || normalized === 'inprogress' || normalized === 'in progress') return 'in_progress'
              if (normalized === 'todo' || normalized === 'to do' || normalized === 'to_do') return 'todo'
              return normalized
            }
            
            // Check if project is completed:
            // 1. Project status is 'completed'
            // 2. OR all tasks are done (if there are tasks)
            const projectStatus = project.status?.toLowerCase() || ''
            const isStatusCompleted = projectStatus === 'completed' || projectStatus === 'done' || projectStatus === 'finished'
            
            let isTasksCompleted = false
            if (tasks.length > 0) {
              const completedTasks = tasks.filter(t => normalizeStatus(t.status) === 'done')
              isTasksCompleted = completedTasks.length === tasks.length && tasks.length > 0
            }
            
            return {
              ...project,
              tasks: tasks,
              isCompleted: isStatusCompleted || isTasksCompleted
            }
          } catch (error) {
            console.error(`Error loading tasks for project ${project.id}:`, error)
            // If we can't load tasks, just check status
            const projectStatus = project.status?.toLowerCase() || ''
            return {
              ...project,
              tasks: [],
              isCompleted: projectStatus === 'completed' || projectStatus === 'done' || projectStatus === 'finished'
            }
          }
        })
      )

      setSkills(skillsData)
      setInterests(interestsData)
      setProjects(projectsWithTasks)
      setSocialLinks(linksData)
      
      // Debug: Log project completion status
      console.log('User Profile - Projects loaded:', projectsWithTasks.length)
      const completedProjects = projectsWithTasks.filter(p => p.isCompleted)
      console.log('Completed projects count:', completedProjects.length)
      console.log('Completed projects:', completedProjects.map(p => ({ id: p.id, title: p.title, status: p.status, tasksCompleted: p.tasks?.filter(t => {
        const status = String(t.status || '').toLowerCase().trim()
        return status === 'done' || status === 'completed'
      }).length || 0, totalTasks: p.tasks?.length || 0 })))
      
      // Calculate total connections count
      const connections = connectionsResponse.data || connectionsResponse || []
      setConnectionsCount(connections.length)
      
      // Check connection status if viewing another user's profile
      if (!isOwnProfile && currentUser) {
        try {
          const allConnectionsResponse = await api.get(`/connections/user/${currentUser.id}`)
          let allConnections = []
          if (allConnectionsResponse && typeof allConnectionsResponse === 'object') {
            if ('data' in allConnectionsResponse && allConnectionsResponse.data) {
              allConnections = Array.isArray(allConnectionsResponse.data) ? allConnectionsResponse.data : []
            } else if (Array.isArray(allConnectionsResponse)) {
              allConnections = allConnectionsResponse
            }
          }
          
          // Find connection to this user (check both directions)
          // Connection can exist where:
          // 1. Current user is initiator (user_id = currentUser.id, target_user_id = targetUserId)
          // 2. Current user is target (user_id = targetUserId, target_user_id = currentUser.id)
          const connectionToUser = allConnections.find(conn => {
            const connUserId = conn.user_id || conn.user?.id
            const targetId = conn.target_user_id || conn.target_user?.id
            const profileUserId = parseInt(targetUserId)
            const currentUserId = currentUser.id
            
            // Check if connection is between current user and profile user
            return (connUserId === currentUserId && targetId === profileUserId) ||
                   (connUserId === profileUserId && targetId === currentUserId)
          })
          
          if (connectionToUser) {
            setConnectionStatus(connectionToUser.status) // 'pending', 'accepted', 'rejected'
          } else {
            setConnectionStatus('none')
          }
        } catch (error) {
          console.error('Error checking connection status:', error)
          setConnectionStatus('none')
        }
      }
    } catch (error) {
      console.error('Error loading profile:', error)
      // Don't set profile to null on error, keep existing profile if available
    } finally {
      setLoading(false)
    }
  }, [userId, currentUser, isOwnProfile])

  // Initial load and reload when userId changes
  useEffect(() => {
    loadProfile()
  }, [loadProfile])

  // Reload profile when navigating back from edit page or when location state indicates refresh
  useEffect(() => {
    const refreshTimestamp = location.state?.timestamp
    const shouldRefresh = (location.pathname === '/profile' && prevLocationRef.current === '/profile/edit') ||
                         (location.state?.refresh === true && refreshTimestamp !== refreshProcessedRef.current)
    
    if (shouldRefresh) {
      // Mark this refresh as processed to prevent duplicate refreshes
      if (refreshTimestamp) {
        refreshProcessedRef.current = refreshTimestamp
      }
      
      // Refresh auth first to get latest user data
      checkAuth().then(() => {
        // Then reload profile with updated data
        loadProfile()
      }).catch(() => {
        // If checkAuth fails, still try to load profile
        loadProfile()
      })
    }
    prevLocationRef.current = location.pathname
  }, [location.pathname, location.state, loadProfile, checkAuth])

  // Reset image error when profile changes
  useEffect(() => {
    setImageError(false)
  }, [profile?.profile_photo, profile?.profile_picture_url])

  // Update profile photo when currentUser changes (e.g., after photo upload)
  useEffect(() => {
    if (isOwnProfile && currentUser && profile) {
      const currentPhotoUrl = currentUser.profile_photo || currentUser.profile_picture_url
      const profilePhotoUrl = profile.profile_photo || profile.profile_picture_url
      
      // If currentUser has a newer photo, update the profile
      if (currentPhotoUrl && currentPhotoUrl !== profilePhotoUrl) {
        console.log('Updating profile photo from currentUser:', currentPhotoUrl)
        setProfile(prev => ({
          ...prev,
          profile_photo: currentPhotoUrl,
          profile_picture_url: currentPhotoUrl
        }))
        setImageError(false)
        setPhotoVersion(prev => prev + 1)
      }
    }
  }, [currentUser?.profile_photo, currentUser?.profile_picture_url, isOwnProfile, profile])

  const getSocialIcon = (platform) => {
    const platformLower = platform?.toLowerCase()
    switch (platformLower) {
      case 'linkedin':
        return <Linkedin className="w-5 h-5" />
      case 'github':
        return <Github className="w-5 h-5" />
      default:
        return <Globe className="w-5 h-5" />
    }
  }

  const handleConnect = async () => {
    if (!currentUser) {
      // Redirect to login if not authenticated
      navigate('/login')
      return
    }

    // Don't allow connecting if already connected or pending
    if (connectionStatus === 'accepted' || connectionStatus === 'pending') {
      return
    }

    setConnecting(true)
    try {
      // Send connection request
      await api.post('/connections', {
        target_user_id: parseInt(userId),
        type: 'request',
        status: 'pending',
        message: `I would like to connect with you.`
      })
      
      // Update connection status
      setConnectionStatus('pending')
      
      // Show success message
      console.log('Connection request sent successfully')
    } catch (error) {
      console.error('Error sending connection request:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Failed to send connection request'
      
      // Handle specific error cases
      if (errorMessage.toLowerCase().includes('already') || errorMessage.toLowerCase().includes('duplicate')) {
        // Connection already exists, update status
        setConnectionStatus('pending')
      } else {
        alert(errorMessage)
      }
    } finally {
      setConnecting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-400">Loading profile...</p>
        </motion.div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <p className="text-slate-600 dark:text-slate-400">Profile not found</p>
            <Button onClick={() => navigate(-1)} className="mt-4">Go Back</Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Header Navigation */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-slate-200 dark:border-slate-700 shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            {isOwnProfile && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate('/profile/edit')}
                className="hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Edit className="w-5 h-5" />
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 max-w-6xl">
        {/* Profile Header Card */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="border-0 shadow-xl bg-white dark:bg-slate-800 overflow-hidden mb-6">
            {/* Banner */}
            <div className="h-48 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 relative">
              <div className="absolute inset-0 bg-black/10"></div>
            </div>

            {/* Profile Content */}
            <CardContent className="p-6 pt-0">
              <div className="flex flex-col md:flex-row gap-6">
                {/* Profile Picture */}
                <div className="flex-shrink-0 -mt-20 md:-mt-24">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, type: "spring" }}
                    className="relative"
                  >
                    <div className="w-32 h-32 md:w-40 md:h-40 rounded-full bg-gradient-to-br from-blue-400 via-indigo-500 to-purple-600 p-1 shadow-2xl">
                      <div className="w-full h-full rounded-full bg-white dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                        {(profile.profile_photo || profile.profile_picture_url) && !imageError ? (
                          <img
                            src={`${profile.profile_photo || profile.profile_picture_url}${(profile.profile_photo || profile.profile_picture_url).includes('?') ? '&' : '?'}v=${photoVersion}`}
                            alt={profile.full_name}
                            className="w-full h-full object-cover"
                            key={`photo-${profile.id}-${profile.profile_photo || profile.profile_picture_url || ''}-v${photoVersion}`}
                            onError={(e) => {
                              console.error('Image load error:', e.target.src)
                              console.error('Profile photo URLs:', {
                                profile_photo: profile.profile_photo,
                                profile_picture_url: profile.profile_picture_url
                              })
                              setImageError(true)
                            }}
                            onLoad={() => {
                              console.log('Image loaded successfully:', profile.profile_photo || profile.profile_picture_url)
                              setImageError(false)
                            }}
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900 dark:to-indigo-900 flex items-center justify-center">
                            <UserPlus className="w-16 h-16 md:w-20 md:h-20 text-blue-600 dark:text-blue-400" />
                          </div>
                        )}
                      </div>
                    </div>
                    {isOwnProfile && (
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => navigate('/profile/edit')}
                        className="absolute bottom-0 right-0 w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg flex items-center justify-center hover:from-blue-600 hover:to-indigo-700 transition-all border-2 border-white dark:border-slate-800"
                      >
                        <Edit className="w-4 h-4" />
                      </motion.button>
                    )}
                  </motion.div>
                </div>

                {/* Profile Info */}
                <div className="flex-1 pt-4 md:pt-8">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div className="flex-1">
                      <motion.h1
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 }}
                        className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-2"
                      >
                        {profile.full_name}
                      </motion.h1>
                      
                      {profile.headline && (
                        <motion.p
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.4 }}
                          className="text-lg text-slate-600 dark:text-slate-400 mb-3"
                        >
                          {profile.headline}
                        </motion.p>
                      )}

                      <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 dark:text-slate-400 mb-4">
                        {profile.university && (
                          <div className="flex items-center gap-2">
                            <GraduationCap className="w-4 h-4" />
                            <span>{profile.university}</span>
                          </div>
                        )}
                        {profile.email && (
                          <div className="flex items-center gap-2">
                            <Mail className="w-4 h-4" />
                            <span>{profile.email}</span>
                          </div>
                        )}
                      </div>

                      {/* Social Links */}
                      {socialLinks.length > 0 && (
                        <div className="flex gap-3 mb-4">
                          {socialLinks.map((link) => (
                            <motion.a
                              key={link.id}
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center hover:from-blue-600 hover:to-indigo-700 transition-all shadow-md"
                            >
                              {getSocialIcon(link.platform)}
                            </motion.a>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    {!isOwnProfile && (
                      <div className="flex gap-3">
                        {connectionStatus === 'accepted' ? (
                          <Button
                            disabled
                            className="bg-green-600 hover:bg-green-700 text-white shadow-md cursor-not-allowed"
                          >
                            <CheckCircle2 className="w-4 h-4 mr-2" />
                            Connected
                          </Button>
                        ) : connectionStatus === 'pending' ? (
                          <Button
                            disabled
                            variant="outline"
                            className="border-yellow-300 text-yellow-700 bg-yellow-50 cursor-not-allowed"
                          >
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Pending
                          </Button>
                        ) : (
                          <Button
                            onClick={handleConnect}
                            disabled={connecting || !currentUser}
                            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {connecting ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Connecting...
                              </>
                            ) : (
                              <>
                                <UserPlus className="w-4 h-4 mr-2" />
                                Connect
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Bio */}
              {profile.bio && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700"
                >
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {profile.bio}
                  </p>
                </motion.div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Statistics Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6"
        >
          <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
            <CardContent className="p-6 text-center">
              <Briefcase className="w-8 h-8 mx-auto mb-2 opacity-90" />
              <p className="text-3xl font-bold mb-1">{projects.length}</p>
              <p className="text-sm opacity-90">Projects</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-500 to-pink-600 text-white">
            <CardContent className="p-6 text-center">
              <Users className="w-8 h-8 mx-auto mb-2 opacity-90" />
              <p className="text-3xl font-bold mb-1">{skills.length}</p>
              <p className="text-sm opacity-90">Skills</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg bg-gradient-to-br from-green-500 to-emerald-600 text-white">
            <CardContent className="p-6 text-center">
              <Heart className="w-8 h-8 mx-auto mb-2 opacity-90" />
              <p className="text-3xl font-bold mb-1">{interests.length}</p>
              <p className="text-sm opacity-90">Interests</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg bg-gradient-to-br from-cyan-500 to-teal-600 text-white">
            <CardContent className="p-6 text-center">
              <UserPlus className="w-8 h-8 mx-auto mb-2 opacity-90" />
              <p className="text-3xl font-bold mb-1">{connectionsCount}</p>
              <p className="text-sm opacity-90">Connections</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg bg-gradient-to-br from-orange-500 to-red-600 text-white">
            <CardContent className="p-6 text-center">
              <Award className="w-8 h-8 mx-auto mb-2 opacity-90" />
              <p className="text-3xl font-bold mb-1">
                {projects.filter(p => p.isCompleted === true).length}
              </p>
              <p className="text-sm opacity-90">Completed</p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Tabs Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="border-0 shadow-xl bg-white dark:bg-slate-800">
            <CardContent className="p-0">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-3 bg-slate-100 dark:bg-slate-700/50 rounded-none rounded-t-lg p-0 h-14">
                  <TabsTrigger 
                    value="overview" 
                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 font-medium transition-all"
                  >
                    Overview
                  </TabsTrigger>
                  <TabsTrigger 
                    value="skills" 
                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 font-medium transition-all"
                  >
                    Skills & Interests
                  </TabsTrigger>
                  <TabsTrigger 
                    value="projects" 
                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 font-medium transition-all"
                  >
                    Projects
                  </TabsTrigger>
                </TabsList>

                {/* Overview Tab */}
                <TabsContent value="overview" className="p-6 m-0 space-y-6">
                  {profile.bio && (
                    <div>
                      <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-blue-600" />
                        About
                      </h3>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {profile.bio}
                      </p>
                    </div>
                  )}

                  {/* Quick Stats */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                      <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">Total Projects</p>
                      <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">{projects.length}</p>
                    </div>
                    <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                      <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">Skills Mastered</p>
                      <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">{skills.length}</p>
                    </div>
                  </div>
                </TabsContent>

                {/* Skills & Interests Tab */}
                <TabsContent value="skills" className="p-6 m-0 space-y-6">
                  {/* Skills */}
                  {skills.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                        <Code className="w-5 h-5 text-blue-600" />
                        Technical Skills
                      </h3>
                      <div className="flex flex-wrap gap-3">
                        {skills.map((userSkill, index) => (
                          <motion.span
                            key={userSkill.id}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: index * 0.05 }}
                            className="px-4 py-2 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-200 dark:border-blue-800 rounded-full text-sm font-medium text-blue-700 dark:text-blue-300 shadow-sm hover:shadow-md transition-all cursor-default"
                          >
                            {userSkill.skill?.name || 'Unknown'}
                          </motion.span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Interests */}
                  {interests.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                        <Heart className="w-5 h-5 text-pink-600" />
                        Interests
                      </h3>
                      <div className="flex flex-wrap gap-3">
                        {interests.map((interest, index) => (
                          <motion.span
                            key={interest.id}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: index * 0.05 }}
                            className="px-4 py-2 bg-gradient-to-r from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20 border border-pink-200 dark:border-pink-800 rounded-full text-sm font-medium text-pink-700 dark:text-pink-300 shadow-sm hover:shadow-md transition-all cursor-default"
                          >
                            {interest.skill?.name || interest.name || 'Unknown'}
                          </motion.span>
                        ))}
                      </div>
                    </div>
                  )}

                  {skills.length === 0 && interests.length === 0 && (
                    <div className="text-center py-12">
                      <Code className="w-16 h-16 mx-auto text-slate-400 mb-4" />
                      <p className="text-slate-600 dark:text-slate-400">No skills or interests added yet</p>
                      {isOwnProfile && (
                        <Button 
                          onClick={() => navigate('/skills-interests')}
                          className="mt-4 bg-gradient-to-r from-blue-600 to-indigo-600"
                        >
                          Add Skills & Interests
                        </Button>
                      )}
                    </div>
                  )}
                </TabsContent>

                {/* Projects Tab */}
                <TabsContent value="projects" className="p-6 m-0">
                  {projects.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {projects.map((project, index) => (
                        <motion.div
                          key={project.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                        >
                          <Card
                            className="border-0 shadow-md hover:shadow-xl transition-all cursor-pointer bg-gradient-to-br from-white to-slate-50 dark:from-slate-700 dark:to-slate-800"
                            onClick={() => navigate(`/projects/${project.id}`)}
                          >
                            <CardContent className="p-6">
                              <div className="w-full h-32 bg-gradient-to-br from-blue-400 via-indigo-500 to-purple-600 rounded-lg mb-4 flex items-center justify-center">
                                <Briefcase className="w-12 h-12 text-white opacity-90" />
                              </div>
                              <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-2 line-clamp-2">
                                {project.title}
                              </h3>
                              {project.description && (
                                <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 mb-3">
                                  {project.description}
                                </p>
                              )}
                              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-500">
                                <span className="capitalize">{project.status || 'active'}</span>
                                {project.created_at && (
                                  <span>{new Date(project.created_at).toLocaleDateString()}</span>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <Briefcase className="w-16 h-16 mx-auto text-slate-400 mb-4" />
                      <p className="text-slate-600 dark:text-slate-400 mb-4">No projects yet</p>
                      {isOwnProfile && (
                        <Button 
                          onClick={() => navigate('/projects/create')}
                          className="bg-gradient-to-r from-blue-600 to-indigo-600"
                        >
                          Create Your First Project
                        </Button>
                      )}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  )
}

export default UserProfile
