import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  Search, 
  Bell, 
  Edit, 
  User, 
  Users, 
  UserCheck, 
  BookOpen, 
  TrendingUp,
  MessageCircle,
  Calendar,
  Award,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  XCircle,
  LogOut,
  Sun,
  Moon,
  Settings
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import MentorshipRequestCard from '@/components/dashboard/MentorshipRequestCard'
import BottomNav from '@/components/layout/BottomNav'
import NotificationBell from '@/components/notifications/NotificationBell'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/context/ThemeContext'
import { getMentorshipRequests, acceptMentorshipRequest, declineMentorshipRequest, getMentees } from '@/services/mentorshipService'
import { getUserSkills } from '@/services/onboardingService'
import { getActiveSessions } from '@/services/sessionService'
import { showSuccess, showError } from '@/lib/toast'

const MentorDashboard = () => {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const [requests, setRequests] = useState([])
  const [mentees, setMentees] = useState([])
  const [skills, setSkills] = useState([])
  const [activeSessions, setActiveSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [showLogoutMenu, setShowLogoutMenu] = useState(false)
  const menuRef = useRef(null)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  useEffect(() => {
    loadData()
  }, [user])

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

  const loadData = async () => {
    setLoading(true)
    try {
      const [requestsData, menteesData, skillsData, activeSessionsData] = await Promise.all([
        getMentorshipRequests(user.id),
        getMentees(user.id),
        getUserSkills(user.id),
        getActiveSessions(user.id).catch((error) => {
          console.error('Error loading active sessions:', error)
          return []
        }), // Handle error gracefully
      ])
      
      // Ensure requestsData is an array - handle different response structures
      let requestsArray = []
      if (requestsData) {
        if (Array.isArray(requestsData)) {
          requestsArray = requestsData
        } else if (requestsData.data && Array.isArray(requestsData.data)) {
          requestsArray = requestsData.data
        } else if (typeof requestsData === 'object' && 'data' in requestsData) {
          requestsArray = Array.isArray(requestsData.data) ? requestsData.data : []
        }
      }
      
      // Filter to only show requests with type 'request' and sort by most recent
      const filteredRequests = requestsArray
        .filter(req => req.type === 'request' || (!req.type && req.status === 'pending'))
        .sort((a, b) => {
          // Sort by created_at descending (most recent first)
          const dateA = new Date(a.created_at || 0)
          const dateB = new Date(b.created_at || 0)
          return dateB - dateA
        })
        .slice(0, 5) // Show only 5 most recent requests on dashboard
      setRequests(filteredRequests)
      
      // Ensure menteesData is an array - handle different response structures
      let menteesArray = []
      if (menteesData) {
        if (Array.isArray(menteesData)) {
          menteesArray = menteesData
        } else if (menteesData.data && Array.isArray(menteesData.data)) {
          menteesArray = menteesData.data
        } else if (typeof menteesData === 'object' && 'data' in menteesData) {
          menteesArray = Array.isArray(menteesData.data) ? menteesData.data : []
        }
      }
      
      // Debug: Log raw mentees data
      console.log('MentorDashboard - Raw mentees data from API:', menteesArray)
      console.log('MentorDashboard - Mentor ID:', user.id)
      
      // Debug: Log each connection's details
      menteesArray.forEach((conn, idx) => {
        console.log(`Connection ${idx + 1}:`, {
          id: conn.id,
          user_id: conn.user_id,
          target_user_id: conn.target_user_id,
          type: conn.type,
          status: conn.status,
          hasUser: !!conn.user,
          hasTargetUser: !!conn.target_user,
          userId: conn.user?.id,
          targetUserId: conn.target_user?.id,
          userName: conn.user?.full_name,
          targetUserName: conn.target_user?.full_name
        })
      })
      
      // Backend now filters by role=mentor, so all connections should have mentor as target_user_id
      // Just do basic validation and ensure user data is present
      const filteredMentees = menteesArray.filter(connection => {
        // Safety check: ensure mentor is the target (backend should handle this, but double-check)
        const mentorIsTarget = connection.target_user_id === parseInt(user.id)
        const mentorIsNotInitiator = connection.user_id !== parseInt(user.id)
        
        if (!mentorIsTarget || !mentorIsNotInitiator) {
          console.log('Filtered out - mentor not target or is initiator:', connection.id, { 
            mentorIsTarget, 
            mentorIsNotInitiator,
            target_user_id: connection.target_user_id,
            user_id: connection.user_id,
            mentorId: user.id
          })
          return false
        }
        
        // Check if status is accepted (required)
        if (connection.status !== 'accepted') {
          console.log('Filtered out - not accepted:', connection.id, { status: connection.status })
          return false
        }
        
        // Get the mentee user (the one who initiated the request)
        // The mentee should be in connection.user (attached by backend)
        const menteeUser = connection.user || connection.sender || null
        const menteeId = menteeUser?.id || connection.user_id
        
        // Exclude if the mentee ID matches the mentor's ID (safety check)
        if (!menteeId || menteeId === parseInt(user.id)) {
          console.log('Filtered out - invalid mentee ID:', connection.id, { menteeId, mentorId: user.id })
          return false
        }
        
        // Include if we have a valid mentee ID
        const isValid = menteeId && menteeId !== parseInt(user.id)
        if (isValid) {
          console.log('Included mentee:', connection.id, { menteeId, menteeName: menteeUser?.full_name || 'Unknown' })
        }
        return isValid
      })
      
      console.log('MentorDashboard - Filtered mentees count:', filteredMentees.length)
      if (filteredMentees.length > 0) {
        console.log('MentorDashboard - Sample filtered mentee:', filteredMentees[0])
      }
      console.log('MentorDashboard - All filtered mentees:', filteredMentees)
      
      // Ensure arrays are always arrays
      const finalMentees = Array.isArray(filteredMentees) ? filteredMentees : []
      
      // Process skills data - handle different response structures
      let finalSkills = []
      if (skillsData) {
        if (Array.isArray(skillsData)) {
          finalSkills = skillsData
        } else if (skillsData.data && Array.isArray(skillsData.data)) {
          finalSkills = skillsData.data
        } else if (typeof skillsData === 'object' && 'data' in skillsData) {
          finalSkills = Array.isArray(skillsData.data) ? skillsData.data : []
        }
      }
      
      setMentees(finalMentees)
      setSkills(finalSkills)
      
      // Ensure activeSessionsData is an array - handle different response structures
      let finalActiveSessions = []
      if (activeSessionsData) {
        if (Array.isArray(activeSessionsData)) {
          finalActiveSessions = activeSessionsData
        } else if (activeSessionsData.data && Array.isArray(activeSessionsData.data)) {
          finalActiveSessions = activeSessionsData.data
        } else if (typeof activeSessionsData === 'object' && 'data' in activeSessionsData) {
          finalActiveSessions = Array.isArray(activeSessionsData.data) ? activeSessionsData.data : []
        }
      }
      setActiveSessions(finalActiveSessions)
      
      // Debug logging for active sessions
      console.log('Active Sessions Data:', {
        raw: activeSessionsData,
        processed: finalActiveSessions,
        count: finalActiveSessions.length
      })
      
      // Debug logging
      console.log('Dashboard Data Loaded:', {
        userId: user.id,
        menteesCount: finalMentees.length,
        skillsCount: finalSkills.length,
        requestsCount: filteredRequests.length,
        rawSkillsData: skillsData,
        processedSkills: finalSkills,
        skillsIsArray: Array.isArray(finalSkills),
        firstSkill: finalSkills[0],
        skillsStructure: finalSkills.length > 0 ? {
          hasId: 'id' in finalSkills[0],
          hasSkill: 'skill' in finalSkills[0],
          hasSkillName: finalSkills[0]?.skill?.name,
          skillKeys: Object.keys(finalSkills[0] || {})
        } : null
      })
    } catch (error) {
      console.error('Error loading dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAccept = useCallback(async (requestId) => {
    try {
      await acceptMentorshipRequest(requestId)
      showSuccess('Mentorship request accepted successfully!')
      setRequests(requests.filter((r) => r.id !== requestId))
      await loadData() // Reload to update mentees list
    } catch (error) {
      console.error('Error accepting request:', error)
      showError(error.message || 'Failed to accept request')
    }
  }, [requests])

  const handleDecline = useCallback(async (requestId) => {
    try {
      await declineMentorshipRequest(requestId)
      showSuccess('Mentorship request declined')
      setRequests(requests.filter((r) => r.id !== requestId))
    } catch (error) {
      console.error('Error declining request:', error)
      showError(error.message || 'Failed to decline request')
    }
  }, [requests])

  // Calculate statistics
  const stats = {
    totalMentees: mentees.length,
    pendingRequests: requests.length,
    totalSkills: skills.length,
    activeSessions: activeSessions.length,
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-blue-900 dark:to-slate-900 flex items-center justify-center transition-colors duration-300">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <div className="w-16 h-16 border-4 border-blue-500 dark:border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-white/70 transition-colors duration-300">Loading dashboard...</p>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-blue-900 dark:to-slate-900 pb-20 md:pb-0 transition-colors duration-300">
      {/* Enhanced Header */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-700/50 shadow-lg transition-colors duration-300">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-shrink-0 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg flex-shrink-0">
                <Award className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent truncate">
                MentorEd
              </h1>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Button 
                variant="ghost" 
                size="icon" 
                className="text-slate-700 dark:text-white/80 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 rounded-lg transition-all flex-shrink-0"
              >
                <Search className="w-5 h-5" />
              </Button>
              <NotificationBell className="text-slate-700 dark:text-white/80 hover:text-slate-900 dark:hover:text-white flex-shrink-0" />
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="text-slate-700 dark:text-white/80 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 rounded-lg transition-all flex-shrink-0"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? (
                  <Sun className="w-5 h-5" />
                ) : (
                  <Moon className="w-5 h-5" />
                )}
              </Button>
              <div className="relative flex-shrink-0" ref={menuRef}>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowLogoutMenu(!showLogoutMenu)}
                  className="rounded-full hover:ring-2 hover:ring-blue-500/50 transition-all"
                >
                  {user?.profile_photo || user?.profile_picture_url ? (
                    <img
                      src={user.profile_photo || user.profile_picture_url}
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
                      <User className="w-4 h-4" />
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
                      Settings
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

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Welcome Section with Gradient */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-100/50 via-indigo-100/50 to-purple-100/50 dark:from-blue-600/20 dark:via-indigo-600/20 dark:to-purple-600/20 backdrop-blur-sm border border-blue-200/50 dark:border-white/10 p-8 shadow-2xl transition-colors duration-300"
        >
          <div className="absolute inset-0 opacity-30" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.03'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
          }}></div>
          <div className="relative">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-3 transition-colors duration-300">
              Welcome back,{' '}
              <span className="bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">
                {user?.full_name?.split(' ')[0] || 'Mentor'}!
              </span>
            </h2>
            <p className="text-lg text-slate-700 dark:text-white/80 mb-6 transition-colors duration-300">
              Here's your mentorship overview and insights for today.
            </p>
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-2 px-4 py-2 bg-white/80 dark:bg-white/10 rounded-lg backdrop-blur-sm border border-blue-200/50 dark:border-white/20 transition-colors duration-300">
                <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span className="text-slate-900 dark:text-white/90 text-sm font-medium">
                  {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-600/20 dark:to-blue-700/20 border-blue-200 dark:border-blue-500/30 backdrop-blur-sm hover:shadow-xl transition-all cursor-pointer group">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/20 dark:bg-blue-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400 opacity-50" />
                </div>
                <div className="space-y-1">
                  <p className="text-3xl font-bold text-slate-900 dark:text-white">{stats.totalMentees}</p>
                  <p className="text-sm text-slate-600 dark:text-white/70">Active Mentees</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-600/20 dark:to-purple-700/20 border-purple-200 dark:border-purple-500/30 backdrop-blur-sm hover:shadow-xl transition-all cursor-pointer group">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-purple-500/20 dark:bg-purple-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <MessageCircle className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                  </div>
                  {stats.pendingRequests > 0 && (
                    <span className="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center text-white text-xs font-bold animate-pulse">
                      {stats.pendingRequests}
                    </span>
                  )}
                </div>
                <div className="space-y-1">
                  <p className="text-3xl font-bold text-slate-900 dark:text-white">{stats.pendingRequests}</p>
                  <p className="text-sm text-slate-600 dark:text-white/70">Pending Requests</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-600/20 dark:to-indigo-700/20 border-indigo-200 dark:border-indigo-500/30 backdrop-blur-sm hover:shadow-xl transition-all cursor-pointer group">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-indigo-500/20 dark:bg-indigo-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <BookOpen className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-3xl font-bold text-slate-900 dark:text-white">{stats.totalSkills}</p>
                  <p className="text-sm text-slate-600 dark:text-white/70">Expertise Areas</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card 
              className="bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-600/20 dark:to-emerald-700/20 border-emerald-200 dark:border-emerald-500/30 backdrop-blur-sm hover:shadow-xl transition-all cursor-pointer group"
              onClick={() => navigate('/sessions')}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/20 dark:bg-emerald-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <UserCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-3xl font-bold text-slate-900 dark:text-white">{stats.activeSessions}</p>
                  <p className="text-sm text-slate-600 dark:text-white/70">Active Sessions</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Mentorship Requests Section */}
        {requests.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2 transition-colors duration-300">
                  <MessageCircle className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                  Mentorship Requests
                </h3>
                <p className="text-slate-600 dark:text-white/60 transition-colors duration-300">Review and respond to new mentorship requests</p>
              </div>
              <div className="px-4 py-2 bg-red-500/20 rounded-full border border-red-500/30">
                <span className="text-red-400 font-semibold text-sm">{requests.length} New</span>
              </div>
            </div>
            <div className="space-y-4">
              {requests.map((request, index) => (
                <motion.div
                  key={request.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 + index * 0.1 }}
                >
                  <MentorshipRequestCard
                    request={request}
                    onAccept={handleAccept}
                    onDecline={handleDecline}
                  />
                </motion.div>
              ))}
            </div>
          </motion.section>
        )}

        {/* My Mentees Section - Always Display */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="w-full"
        >
          <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2 transition-colors duration-300">
                  <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                  My Mentees
                </h3>
                <p className="text-slate-600 dark:text-white/60 transition-colors duration-300">Students you're currently mentoring</p>
              </div>
            {mentees.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/mentees')}
                className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
              >
                View All
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            )}
          </div>
          {mentees.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {mentees.map((connection, index) => {
                // Since we filtered for connections where mentor is target_user_id,
                // the mentee is the user who initiated (user_id)
                const menteeUser = connection.user || connection.sender
                const menteeId = menteeUser?.id || connection.user_id
                
                // Safety check: skip if this is somehow the mentor
                if (menteeId === parseInt(user.id)) {
                  return null
                }
                
                const profilePhoto = menteeUser?.profile_photo || menteeUser?.profile_picture_url
                const fullName = menteeUser?.full_name
                
                return (
                <motion.div
                  key={connection.id || menteeId}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.8 + index * 0.05 }}
                  whileHover={{ scale: 1.05, y: -5 }}
                  className="group cursor-pointer"
                  onClick={() => {
                    navigate(`/profile/${menteeId}`)
                  }}
                >
                  <Card className="bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/50 backdrop-blur-sm hover:border-blue-500/50 hover:shadow-xl transition-all">
                    <CardContent className="p-4 flex flex-col items-center text-center">
                      <div className="relative mb-3">
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 p-0.5 group-hover:scale-110 transition-transform">
                          {(() => {
                            
                            if (profilePhoto) {
                              return (
                                <img
                                  src={profilePhoto}
                                  alt={fullName || 'Mentee'}
                                  className="w-full h-full rounded-full object-cover"
                                />
                              )
                            }
                            return (
                              <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white font-bold text-lg">
                                {fullName?.charAt(0)?.toUpperCase() || menteeUser?.email?.charAt(0)?.toUpperCase() || 'M'}
                              </div>
                            )
                          })()}
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-white dark:border-slate-800 flex items-center justify-center">
                          <CheckCircle2 className="w-3 h-3 text-white" />
                        </div>
                      </div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate w-full transition-colors duration-300">
                        {fullName || menteeUser?.email || 'Unknown'}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-white/60 mt-1 transition-colors duration-300">Active</p>
                    </CardContent>
                  </Card>
                </motion.div>
                )
              })}
            </div>
          ) : (
            <Card className="bg-white/50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-700/50 backdrop-blur-sm transition-colors duration-300">
              <CardContent className="p-12 text-center">
                <div className="w-20 h-20 rounded-full bg-slate-200 dark:bg-slate-700/50 flex items-center justify-center mx-auto mb-4 transition-colors duration-300">
                  <Users className="w-10 h-10 text-slate-500" />
                </div>
                <h4 className="text-xl font-semibold text-slate-900 dark:text-white mb-2 transition-colors duration-300">No mentees yet</h4>
                <p className="text-slate-600 dark:text-white/60 mb-6 transition-colors duration-300">Start accepting mentorship requests to build your mentee network</p>
                <Button
                  onClick={() => navigate('/browse-mentors')}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                >
                  Browse Students
                </Button>
              </CardContent>
            </Card>
          )}
        </motion.section>

        {/* My Expertise Section - Always Display */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="w-full"
        >
          <Card className="bg-gradient-to-br from-white/80 to-slate-50/80 dark:from-slate-800/50 dark:to-slate-900/50 border-slate-200 dark:border-slate-700/50 backdrop-blur-sm transition-colors duration-300">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div>
                    <CardTitle className="text-slate-900 dark:text-white text-xl transition-colors duration-300">My Expertise</CardTitle>
                    <p className="text-sm text-slate-600 dark:text-white/60 mt-1 transition-colors duration-300">Skills and knowledge areas you mentor in</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/profile/edit')}
                  className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-500/10"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {(() => {
                // Debug: Log skills before rendering
                console.log('Rendering My Expertise Section:', {
                  skillsLength: skills.length,
                  skills: skills,
                  skillsIsArray: Array.isArray(skills),
                  firstSkill: skills[0]
                })
                return null
              })()}
              {skills.length > 0 ? (
                <div className="flex flex-wrap gap-3">
                  {skills.map((userSkill, index) => {
                    // Handle different skill data structures
                    const skillName = userSkill.skill?.name || 
                                     userSkill.skill_name || 
                                     userSkill.name || 
                                     'Unknown Skill'
                    const skillId = userSkill.id || userSkill.skill_id || `skill-${index}`
                    
                    return (
                      <motion.div
                        key={skillId}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 1 + index * 0.05 }}
                        whileHover={{ scale: 1.05 }}
                        className="group"
                      >
                        <div className="px-5 py-2.5 bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-blue-600/30 dark:to-indigo-600/30 border border-blue-300 dark:border-blue-500/30 rounded-full hover:border-blue-400 dark:hover:border-blue-400/50 hover:bg-gradient-to-r hover:from-blue-200 hover:to-indigo-200 dark:hover:from-blue-600/40 dark:hover:to-indigo-600/40 transition-all cursor-pointer shadow-lg hover:shadow-blue-500/20">
                          <span className="text-sm font-medium text-slate-900 dark:text-white flex items-center gap-2 transition-colors duration-300">
                            <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            {skillName}
                          </span>
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="w-16 h-16 rounded-full bg-slate-200 dark:bg-slate-700/50 flex items-center justify-center mx-auto mb-4 transition-colors duration-300">
                    <Sparkles className="w-8 h-8 text-slate-500" />
                  </div>
                  <h4 className="text-lg font-semibold text-slate-900 dark:text-white mb-2 transition-colors duration-300">No expertise added yet</h4>
                  <p className="text-slate-600 dark:text-white/60 mb-6 transition-colors duration-300">Add your skills and knowledge areas to help students find you</p>
                  <Button
                    onClick={() => navigate('/profile/edit')}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Add Expertise
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.section>
      </main>

      <BottomNav />
    </div>
  )
}

export default MentorDashboard
