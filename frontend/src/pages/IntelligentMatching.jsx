import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ArrowLeft,
  Search, 
  Filter, 
  Sparkles,
  TrendingUp,
  Users,
  Heart,
  Briefcase,
  Zap,
  UserPlus,
  MessageCircle,
  Star,
  Award,
  Target,
  BarChart3,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Globe,
  GraduationCap,
  Mail
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import BottomNav from '@/components/layout/BottomNav'
import { findCollaborators, getTopMatches } from '@/services/matchingService'
import { getProjects } from '@/services/projectService'
import { useAuth } from '@/hooks/useAuth'
import { showSuccess, showError, showInfo } from '@/lib/toast'
import { api } from '@/lib/api'

const IntelligentMatching = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('all')
  const [skillMatches, setSkillMatches] = useState([])
  const [interestMatches, setInterestMatches] = useState([])
  const [projectMatches, setProjectMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [recalculating, setRecalculating] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [minScore, setMinScore] = useState(0)
  const [collaboratingUserId, setCollaboratingUserId] = useState(null)
  const [collaborationSuccess, setCollaborationSuccess] = useState(null)

  useEffect(() => {
    loadMatches()
  }, [activeTab])

  const loadMatches = async () => {
    setLoading(true)
    try {
      if (activeTab === 'all' || activeTab === 'skills') {
        const skillData = await getTopMatches(user.id, 'skill', 50)
        setSkillMatches(skillData || [])
      }
      if (activeTab === 'all' || activeTab === 'interests') {
        const interestData = await getTopMatches(user.id, 'interest', 50)
        setInterestMatches(interestData || [])
      }
      if (activeTab === 'all' || activeTab === 'projects') {
        // For project matches, we'll use projects where user has matching skills
        const projects = await getProjects()
        setProjectMatches(projects || [])
      }
    } catch (error) {
      console.error('Error loading matches:', error)
    } finally {
      setLoading(false)
    }
  }

  const recalculateMatches = async () => {
    setRecalculating(true)
    try {
      // Recalculate skill matches
      await api.post(`/matches/calculate-skills/${user.id}`)
      // Recalculate interest matches
      await api.post(`/matches/calculate-interests/${user.id}`)
      // Reload matches
      await loadMatches()
      showSuccess('Matches recalculated successfully!')
    } catch (error) {
      console.error('Error recalculating matches:', error)
      showError('Failed to recalculate matches. Please try again.')
    } finally {
      setRecalculating(false)
    }
  }

  const allMatches = useMemo(() => {
    let matches = []
    
    if (activeTab === 'all' || activeTab === 'skills') {
      matches = matches.concat(skillMatches.map(m => ({ 
        ...m, 
        matchType: 'skill',
        score: m.score || m.match_percentage || 0,
        matched_user: m.matched_user || m.user || m
      })))
    }
    if (activeTab === 'all' || activeTab === 'interests') {
      matches = matches.concat(interestMatches.map(m => ({ 
        ...m, 
        matchType: 'interest',
        score: m.score || m.match_percentage || 0,
        matched_user: m.matched_user || m.user || m
      })))
    }
    
    // Remove duplicates and sort by score
    const uniqueMatches = matches.reduce((acc, match) => {
      const matchedUser = match.matched_user || match.user || match
      const matchedUserId = matchedUser?.id || match.id
      if (!acc[matchedUserId]) {
        acc[matchedUserId] = match
      } else if ((match.score || 0) > (acc[matchedUserId].score || 0)) {
        acc[matchedUserId] = match
      }
      return acc
    }, {})
    
    let result = Object.values(uniqueMatches)
    
    // Filter by search query
    if (searchQuery) {
      result = result.filter(match => {
        const matchedUser = match.matched_user || match.user || match
        const name = matchedUser?.full_name || ''
        const email = matchedUser?.email || ''
        const university = matchedUser?.university || ''
        return name.toLowerCase().includes(searchQuery.toLowerCase()) ||
               email.toLowerCase().includes(searchQuery.toLowerCase()) ||
               university.toLowerCase().includes(searchQuery.toLowerCase())
      })
    }
    
    // Filter by minimum score
    result = result.filter(match => (match.score || 0) >= minScore)
    
    // Sort by score descending
    result.sort((a, b) => (b.score || 0) - (a.score || 0))
    
    return result
  }, [skillMatches, interestMatches, activeTab, searchQuery, minScore])

  const getMatchColor = (score) => {
    if (score >= 80) return 'from-green-500 to-emerald-600'
    if (score >= 60) return 'from-blue-500 to-cyan-600'
    if (score >= 40) return 'from-yellow-500 to-orange-600'
    return 'from-gray-400 to-gray-500'
  }

  const getMatchBadgeColor = (score) => {
    if (score >= 80) return 'bg-green-500/20 text-green-300 border-green-500/30'
    if (score >= 60) return 'bg-blue-500/20 text-blue-300 border-blue-500/30'
    if (score >= 40) return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'
    return 'bg-gray-500/20 text-gray-300 border-gray-500/30'
  }

  const getMatchTypeIcon = (type) => {
    switch (type) {
      case 'skill':
        return <Award className="w-4 h-4" />
      case 'interest':
        return <Heart className="w-4 h-4" />
      case 'project':
        return <Briefcase className="w-4 h-4" />
      default:
        return <Star className="w-4 h-4" />
    }
  }

  const handleStartCollaboration = async (matchedUserId) => {
    if (collaboratingUserId) return // Prevent multiple clicks
    
    setCollaboratingUserId(matchedUserId)
    showInfo('Starting collaboration...')
    
    try {
      // Get matched user info for project title
      const matchedUser = allMatches.find(m => {
        const user = m.matched_user || m.user || m
        return (user.id || user.user_id) === matchedUserId
      })
      const matchedUserName = matchedUser?.matched_user?.full_name || 
                             matchedUser?.user?.full_name || 
                             matchedUser?.full_name || 
                             'Collaborator'
      
      // Check if collaboration project already exists
      const { getProjects, createProject, sendProjectInvitation } = await import('@/services/projectService')
      const allProjects = await getProjects()
      
      // Find existing collaboration project where both users are members
      let existingProject = null
      for (const project of allProjects) {
        try {
          const { getProjectMembers } = await import('@/services/projectService')
          const members = await getProjectMembers(project.id)
          const hasCurrentUser = members.some(m => {
            const memberId = m.user_id || m.user?.id
            return memberId === user.id || memberId === parseInt(user.id)
          })
          const hasMatchedUser = members.some(m => {
            const memberId = m.user_id || m.user?.id
            return memberId === matchedUserId || memberId === parseInt(matchedUserId)
          })
          
          if (hasCurrentUser && hasMatchedUser) {
            existingProject = project
            break
          }
        } catch (error) {
          // Continue checking other projects
          console.error(`Error checking project ${project.id}:`, error)
        }
      }
      
      let projectId
      
      if (existingProject) {
        // Use existing collaboration project
        projectId = existingProject.id
        showSuccess('Opening existing collaboration...')
      } else {
        // Create new collaboration project automatically
        showInfo('Creating collaboration project...')
        
        const projectData = {
          owner_id: user.id,
          title: `Collaboration with ${matchedUserName}`,
          description: `This is a collaboration project between ${user.full_name || user.name || 'You'} and ${matchedUserName}. Let's work together!`,
          status: 'ongoing',
          visibility: 'private'
        }
        
        const newProject = await createProject(projectData)
        projectId = newProject.id || newProject.data?.id
        
        // Send invitation to matched user
        try {
          await sendProjectInvitation(projectId, matchedUserId, `Let's collaborate on "${projectData.title}"!`)
        } catch (inviteError) {
          console.error('Error sending invitation:', inviteError)
          // Continue even if invitation fails
        }
        
        showSuccess('Collaboration project created!')
      }
      
      // Show success state briefly
      setCollaborationSuccess(matchedUserId)
      
      // Navigate to collaboration workspace
      setTimeout(() => {
        navigate(`/collaboration/${projectId}`)
      }, 500)
    } catch (error) {
      console.error('Error starting collaboration:', error)
      showError('Failed to start collaboration. Please try again.')
      setCollaboratingUserId(null)
      setCollaborationSuccess(null)
    }
  }

  const handleViewProfile = (userId) => {
    navigate(`/matches/${userId}`)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-background dark:via-background dark:to-background pb-20 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-background/80 backdrop-blur-lg border-b border-gray-200 dark:border-border shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between mb-4">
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
              <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">Intelligent Matching</h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">Find your perfect collaborators</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={recalculateMatches}
              disabled={recalculating}
              className="border-blue-200 dark:border-blue-500/30 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${recalculating ? 'animate-spin' : ''}`} />
              {recalculating ? 'Updating...' : 'Refresh Matches'}
            </Button>
          </div>

          {/* Search and Filter */}
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search matches by name, email, or university..."
                className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 pl-10 pr-4 py-2"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">Min Score:</span>
              <Input
                type="number"
                min="0"
                max="100"
                value={minScore}
                onChange={(e) => setMinScore(parseInt(e.target.value) || 0)}
                className="w-20 bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-white py-2"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-500/10 dark:to-blue-600/10 border-blue-200 dark:border-blue-500/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-blue-600 dark:text-blue-400 mb-1">Skill Matches</p>
                  <p className="text-2xl font-bold text-blue-900 dark:text-blue-300">{skillMatches.length}</p>
                </div>
                <Award className="w-8 h-8 text-blue-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-pink-50 to-pink-100 dark:from-pink-500/10 dark:to-pink-600/10 border-pink-200 dark:border-pink-500/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-pink-600 dark:text-pink-400 mb-1">Interest Matches</p>
                  <p className="text-2xl font-bold text-pink-900 dark:text-pink-300">{interestMatches.length}</p>
                </div>
                <Heart className="w-8 h-8 text-pink-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-500/10 dark:to-purple-600/10 border-purple-200 dark:border-purple-500/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-purple-600 dark:text-purple-400 mb-1">Total Matches</p>
                  <p className="text-2xl font-bold text-purple-900 dark:text-purple-300">{allMatches.length}</p>
                </div>
                <Users className="w-8 h-8 text-purple-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-500/10 dark:to-green-600/10 border-green-200 dark:border-green-500/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-green-600 dark:text-green-400 mb-1">Avg Match Score</p>
                  <p className="text-2xl font-bold text-green-900 dark:text-green-300">
                    {(() => {
                      if (allMatches.length === 0) return '0%'
                      
                      const validScores = allMatches
                        .map(m => {
                          const score = m.score || m.match_percentage || 0
                          const numScore = typeof score === 'number' ? score : parseFloat(score)
                          return isNaN(numScore) ? 0 : numScore
                        })
                        .filter(score => score > 0)
                      
                      if (validScores.length === 0) return '0%'
                      
                      const average = validScores.reduce((sum, score) => sum + score, 0) / validScores.length
                      const rounded = Math.round(average)
                      
                      return isNaN(rounded) ? '0%' : `${rounded}%`
                    })()}
                  </p>
                </div>
                <TrendingUp className="w-8 h-8 text-green-500 opacity-50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Match Type Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
          <TabsList className="grid w-full grid-cols-4 bg-white dark:bg-background border border-gray-200 dark:border-border">
            <TabsTrigger 
              value="all"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              All Matches
            </TabsTrigger>
            <TabsTrigger 
              value="skills"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-cyan-600 data-[state=active]:text-white"
            >
              <Award className="w-4 h-4 mr-2" />
              Skills
            </TabsTrigger>
            <TabsTrigger 
              value="interests"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-500 data-[state=active]:to-rose-600 data-[state=active]:text-white"
            >
              <Heart className="w-4 h-4 mr-2" />
              Interests
            </TabsTrigger>
            <TabsTrigger 
              value="projects"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-indigo-600 data-[state=active]:text-white"
            >
              <Briefcase className="w-4 h-4 mr-2" />
              Projects
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Matches Grid */}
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
        ) : allMatches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {allMatches.map((match, index) => {
              const matchedUser = match.matched_user || match.user || match
              const score = match.score || match.match_percentage || 0
              
              return (
                <motion.div
                  key={matchedUser?.id || index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ y: -4 }}
                >
                  <Card className="bg-white dark:bg-background border-gray-200 dark:border-border hover:border-blue-300 dark:hover:border-blue-500/50 transition-all duration-300 shadow-sm hover:shadow-xl overflow-hidden group">
                    {/* Match Score Badge */}
                    <div className={`h-2 bg-gradient-to-r ${getMatchColor(score)}`} />
                    
                    <CardContent className="p-6">
                      {/* User Header */}
                      <div className="flex items-start gap-4 mb-4">
                        <div className="relative">
                          <div className={`w-16 h-16 rounded-full bg-gradient-to-br ${getMatchColor(score)} flex items-center justify-center text-white text-xl font-bold border-4 border-white dark:border-background shadow-lg`}>
                            {matchedUser?.profile_picture_url ? (
                              <img
                                src={matchedUser.profile_picture_url}
                                alt={matchedUser.full_name}
                                className="w-full h-full rounded-full object-cover"
                              />
                            ) : (
                              <Users className="w-8 h-8" />
                            )}
                          </div>
                          <div className={`absolute -top-1 -right-1 w-6 h-6 rounded-full bg-gradient-to-br ${getMatchColor(score)} border-2 border-white dark:border-background flex items-center justify-center text-white text-xs font-bold shadow-md`}>
                            {Math.round(score)}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-1 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                            {matchedUser?.full_name || 'Unknown User'}
                          </h3>
                          <div className="flex items-center gap-2 mb-2">
                            {getMatchTypeIcon(match.matchType)}
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${getMatchBadgeColor(score)}`}>
                              {match.matchType === 'skill' ? 'Skill Match' : 'Interest Match'}
                            </span>
                          </div>
                          {matchedUser?.role && (
                            <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1">
                              <Briefcase className="w-3 h-3" />
                              {matchedUser.role.name || 'Student'}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Match Score Progress */}
                      <div className="mb-4">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-gray-600 dark:text-gray-400">Compatibility Score</span>
                          <span className={`text-sm font-bold ${score >= 80 ? 'text-green-600 dark:text-green-400' : score >= 60 ? 'text-blue-600 dark:text-blue-400' : 'text-yellow-600 dark:text-yellow-400'}`}>
                            {Math.round(score)}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${score}%` }}
                            transition={{ delay: 0.3, duration: 0.5 }}
                            className={`h-2.5 rounded-full bg-gradient-to-r ${getMatchColor(score)}`}
                          />
                        </div>
                      </div>

                      {/* User Info */}
                      <div className="space-y-2 mb-4">
                        {matchedUser?.email && (
                          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                            <Mail className="w-4 h-4" />
                            <span className="truncate">{matchedUser.email}</span>
                          </div>
                        )}
                        {matchedUser?.university && (
                          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                            <GraduationCap className="w-4 h-4" />
                            <span className="truncate">{matchedUser.university}</span>
                          </div>
                        )}
                      </div>

                      {/* Common Skills */}
                      {match.common_skills && match.common_skills.length > 0 && (
                        <div className="mb-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Award className="w-4 h-4 text-blue-500" />
                            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                              Common Skills ({match.common_skills.length})
                            </h4>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {match.common_skills.slice(0, 5).map((commonSkill, idx) => (
                              <motion.span
                                key={idx}
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: idx * 0.05 }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-500/20 dark:to-blue-600/20 border border-blue-200 dark:border-blue-500/30 rounded-full text-xs font-medium text-blue-700 dark:text-blue-300 shadow-sm hover:shadow-md transition-shadow"
                                title={`You: Level ${commonSkill.user_level || 'N/A'}, Them: Level ${commonSkill.matched_user_level || 'N/A'}`}
                              >
                                <Star className="w-3 h-3" />
                                {commonSkill.skill?.name || 'Unknown Skill'}
                                <span className="ml-1 text-blue-500 dark:text-blue-400 font-bold">
                                  ({commonSkill.user_level || '?'}↔{commonSkill.matched_user_level || '?'})
                                </span>
                              </motion.span>
                            ))}
                            {match.common_skills.length > 5 && (
                              <span className="inline-flex items-center px-3 py-1.5 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-full text-xs font-medium text-gray-600 dark:text-gray-400">
                                +{match.common_skills.length - 5} more
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Common Interests */}
                      {match.common_interests && match.common_interests.length > 0 && (
                        <div className="mb-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Heart className="w-4 h-4 text-pink-500" />
                            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                              Common Interests ({match.common_interests.length})
                            </h4>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {match.common_interests.slice(0, 5).map((commonInterest, idx) => (
                              <motion.span
                                key={idx}
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: idx * 0.05 }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-pink-50 to-pink-100 dark:from-pink-500/20 dark:to-pink-600/20 border border-pink-200 dark:border-pink-500/30 rounded-full text-xs font-medium text-pink-700 dark:text-pink-300 shadow-sm hover:shadow-md transition-shadow"
                                title={`You: Level ${commonInterest.user_interest_level || 'N/A'}, Them: Level ${commonInterest.matched_user_interest_level || 'N/A'}`}
                              >
                                <Heart className="w-3 h-3" />
                                {commonInterest.skill?.name || 'Unknown Interest'}
                                <span className="ml-1 text-pink-500 dark:text-pink-400 font-bold">
                                  ({commonInterest.user_interest_level || '?'}↔{commonInterest.matched_user_interest_level || '?'})
                                </span>
                              </motion.span>
                            ))}
                            {match.common_interests.length > 5 && (
                              <span className="inline-flex items-center px-3 py-1.5 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-full text-xs font-medium text-gray-600 dark:text-gray-400">
                                +{match.common_interests.length - 5} more
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Show matched user's skills if no common skills/interests but match type is skill/interest */}
                      {(!match.common_skills || match.common_skills.length === 0) && 
                       (!match.common_interests || match.common_interests.length === 0) && 
                       matchedUser?.skills && matchedUser.skills.length > 0 && (
                        <div className="mb-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Sparkles className="w-4 h-4 text-purple-500" />
                            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                              Their Skills ({matchedUser.skills.length})
                            </h4>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {matchedUser.skills.slice(0, 5).map((skill, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-purple-50 dark:bg-purple-500/20 border border-purple-200 dark:border-purple-500/30 rounded-full text-xs font-medium text-purple-700 dark:text-purple-300"
                              >
                                {skill.skill?.name || 'Unknown Skill'}
                              </span>
                            ))}
                            {matchedUser.skills.length > 5 && (
                              <span className="inline-flex items-center px-3 py-1.5 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-full text-xs font-medium text-gray-600 dark:text-gray-400">
                                +{matchedUser.skills.length - 5} more
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleStartCollaboration(matchedUser?.id)}
                          disabled={collaboratingUserId === matchedUser?.id || collaborationSuccess === matchedUser?.id}
                          className={`flex-1 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                            collaborationSuccess === matchedUser?.id ? 'bg-green-500 hover:bg-green-600' : ''
                          }`}
                          size="sm"
                        >
                          {collaborationSuccess === matchedUser?.id ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 mr-2" />
                              Redirecting...
                            </>
                          ) : collaboratingUserId === matchedUser?.id ? (
                            <>
                              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                              Starting...
                            </>
                          ) : (
                            <>
                              <Zap className="w-4 h-4 mr-2" />
                              Collaborate
                            </>
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => handleViewProfile(matchedUser?.id)}
                          className="border-gray-200 dark:border-border hover:bg-gray-50 dark:hover:bg-gray-800"
                          size="sm"
                        >
                          View Profile
                        </Button>
                      </div>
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
              <Sparkles className="w-10 h-10 text-blue-500 dark:text-blue-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No Matches Found
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md mx-auto">
              {searchQuery || minScore > 0
                ? 'Try adjusting your search or filters to find more matches.'
                : 'Add more skills and interests to your profile to find better matches!'}
            </p>
            <Button
              onClick={() => navigate('/skills-interests')}
              className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-md"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Manage Skills & Interests
            </Button>
          </motion.div>
        )}
      </main>

      <BottomNav />
    </div>
  )
}

export default IntelligentMatching

