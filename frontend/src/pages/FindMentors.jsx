import { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Search, 
  Filter, 
  X, 
  Star, 
  MapPin, 
  Briefcase, 
  GraduationCap, 
  Clock, 
  Users, 
  Award,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  SlidersHorizontal,
  BookOpen,
  TrendingUp,
  MessageCircle,
  UserCheck,
  ChevronDown,
  ChevronUp
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import BottomNav from '@/components/layout/BottomNav'
import { getUsers } from '@/services/projectService'
import { getUserSkills } from '@/services/onboardingService'
import { sendMentorshipRequest } from '@/services/mentorshipService'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/context/ThemeContext'
import { api } from '@/lib/api'
import { showSuccess, showError } from '@/lib/toast'

const FindMentors = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { theme } = useTheme()
  const [searchQuery, setSearchQuery] = useState('')
  const [mentors, setMentors] = useState([])
  const [allMentors, setAllMentors] = useState([])
  const [loading, setLoading] = useState(true)
  const [showFilters, setShowFilters] = useState(false)
  const [sortBy, setSortBy] = useState('relevance')
  const [selectedSkills, setSelectedSkills] = useState([])
  const [availableSkills, setAvailableSkills] = useState([])
  const [userSkills, setUserSkills] = useState([])
  const [availabilityFilter, setAvailabilityFilter] = useState('all')
  const [ratingFilter, setRatingFilter] = useState('all')
  const [expandedMentor, setExpandedMentor] = useState(null)

  useEffect(() => {
    loadData()
  }, [user])

  const loadData = async () => {
    setLoading(true)
    try {
      // Load user skills for matching
      const skills = await getUserSkills(user.id)
      setUserSkills(skills)
      
      // Extract unique skills for filter
      const skillNames = [...new Set(skills.map(s => s.skill?.name).filter(Boolean))]
      setAvailableSkills(skillNames)

      // Load all mentors
      await loadMentors()
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadMentors = async () => {
    try {
      const users = await getUsers({ role: 'mentor' })
      
      // Filter to only show actual mentors (exclude admins, students, etc.)
      const actualMentors = users.filter(user => {
        // Check if role is an object with name
        if (user.role && typeof user.role === 'object') {
          const roleName = user.role.name?.toLowerCase()
          return roleName === 'mentor'
        }
        // Check if role is a string
        if (typeof user.role === 'string') {
          return user.role.toLowerCase() === 'mentor'
        }
        // Check by role_level (mentor is typically level 2)
        if (user.role?.role_level === 2) {
          return true
        }
        // If role_id exists, check if it's a mentor role (typically role_id 2)
        // This is a fallback - adjust based on your role IDs
        return false
      })
      
      // Load skills for each mentor and calculate match scores
      const mentorsWithDetails = await Promise.all(
        actualMentors.map(async (mentor) => {
          try {
            const mentorSkills = await getUserSkills(mentor.id)
            
            // Calculate match percentage based on common skills
            let matchScore = 0
            if (userSkills.length > 0 && mentorSkills.length > 0) {
              const userSkillIds = new Set(userSkills.map(s => s.skill_id || s.skill?.id))
              const mentorSkillIds = new Set(mentorSkills.map(s => s.skill_id || s.skill?.id))
              const commonSkills = [...userSkillIds].filter(id => mentorSkillIds.has(id))
              matchScore = Math.round((commonSkills.length / userSkills.length) * 100)
            }

            // Get mentee count (accepted connections)
            let menteeCount = 0
            try {
              const connectionsResponse = await api.get(`/connections/accepted/${mentor.id}`)
              menteeCount = (connectionsResponse.data || connectionsResponse || []).length
            } catch (e) {
              // Ignore errors
            }

            return {
              ...mentor,
              skills: mentorSkills,
              matchPercentage: matchScore,
              menteeCount,
              rating: mentor.rating || 4.5 + Math.random() * 0.5, // Mock rating for now
              isOnline: mentor.is_online || false,
              verified: mentor.is_verified || mentor.verified || false
            }
          } catch (error) {
            console.error(`Error loading mentor ${mentor.id}:`, error)
            return {
              ...mentor,
              skills: [],
              matchPercentage: 0,
              menteeCount: 0,
              rating: 4.0,
              isOnline: false,
              verified: false
            }
          }
        })
      )

      setAllMentors(mentorsWithDetails)
      setMentors(mentorsWithDetails)
    } catch (error) {
      console.error('Error loading mentors:', error)
    }
  }

  // Filter and sort mentors
  const filteredMentors = useMemo(() => {
    let filtered = [...allMentors]

    // Ensure only mentors are shown (double-check filter)
    filtered = filtered.filter(mentor => {
      // Check if role is an object with name
      if (mentor.role && typeof mentor.role === 'object') {
        const roleName = mentor.role.name?.toLowerCase()
        return roleName === 'mentor'
      }
      // Check if role is a string
      if (typeof mentor.role === 'string') {
        return mentor.role.toLowerCase() === 'mentor'
      }
      // Check by role_level (mentor is typically level 2)
      if (mentor.role?.role_level === 2) {
        return true
      }
      // If no role info, exclude to be safe
      return false
    })

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(mentor => 
        mentor.full_name?.toLowerCase().includes(query) ||
        mentor.headline?.toLowerCase().includes(query) ||
        mentor.university?.toLowerCase().includes(query) ||
        (mentor.role?.name || (typeof mentor.role === 'string' ? mentor.role : '')).toLowerCase().includes(query) ||
        mentor.skills?.some(s => s.skill?.name?.toLowerCase().includes(query))
      )
    }

    // Skills filter
    if (selectedSkills.length > 0) {
      filtered = filtered.filter(mentor =>
        mentor.skills?.some(s => 
          selectedSkills.includes(s.skill?.name || s.skill_id)
        )
      )
    }

    // Availability filter
    if (availabilityFilter === 'online') {
      filtered = filtered.filter(m => m.isOnline)
    } else if (availabilityFilter === 'verified') {
      filtered = filtered.filter(m => m.verified)
    }

    // Rating filter
    if (ratingFilter !== 'all') {
      const minRating = parseFloat(ratingFilter)
      filtered = filtered.filter(m => m.rating >= minRating)
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'relevance':
          return b.matchPercentage - a.matchPercentage
        case 'rating':
          return b.rating - a.rating
        case 'mentees':
          return b.menteeCount - a.menteeCount
        case 'name':
          return (a.full_name || '').localeCompare(b.full_name || '')
        default:
          return 0
      }
    })

    return filtered
  }, [allMentors, searchQuery, selectedSkills, availabilityFilter, ratingFilter, sortBy])

  const toggleSkillFilter = (skillName) => {
    setSelectedSkills(prev =>
      prev.includes(skillName)
        ? prev.filter(s => s !== skillName)
        : [...prev, skillName]
    )
  }

  const handleRequestMentorship = async (mentorId) => {
    try {
      await sendMentorshipRequest(mentorId, 'I would like to connect with you for mentorship')
      showSuccess('Mentorship request sent successfully!')
    } catch (error) {
      console.error('Error sending request:', error)
      showError(error.message || 'Failed to send mentorship request')
    }
  }

  const handleViewProfile = (mentorId) => {
    navigate(`/mentors/${mentorId}`)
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
          <p className="text-slate-600 dark:text-white/70 transition-colors duration-300">Loading mentors...</p>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-blue-900 dark:to-slate-900 pb-20 md:pb-0 transition-colors duration-300">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-700/50 shadow-lg transition-colors duration-300">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between mb-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="text-slate-700 dark:text-white/80 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <ArrowRight className="w-5 h-5 rotate-180" />
            </Button>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">
              Find Mentors
            </h1>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowFilters(!showFilters)}
              className={`text-slate-700 dark:text-white/80 hover:bg-slate-100 dark:hover:bg-white/10 ${showFilters ? 'bg-blue-100 dark:bg-blue-900/30' : ''}`}
            >
              <SlidersHorizontal className="w-5 h-5" />
            </Button>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-white/50" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, skill, or university..."
              className="pl-10 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-white/50"
            />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Filters Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-slate-200 dark:border-slate-700 transition-colors duration-300">
                <CardContent className="p-6 space-y-6">
                  {/* Sort By */}
                  <div>
                    <label className="text-sm font-semibold text-slate-900 dark:text-white mb-2 block">
                      Sort By
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {['relevance', 'rating', 'mentees', 'name'].map((option) => (
                        <Button
                          key={option}
                          variant={sortBy === option ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setSortBy(option)}
                          className="capitalize"
                        >
                          {option}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Skills Filter */}
                  {availableSkills.length > 0 && (
                    <div>
                      <label className="text-sm font-semibold text-slate-900 dark:text-white mb-2 block">
                        Filter by Skills
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {availableSkills.slice(0, 10).map((skill) => (
                          <Button
                            key={skill}
                            variant={selectedSkills.includes(skill) ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => toggleSkillFilter(skill)}
                            className="capitalize"
                          >
                            {skill}
                            {selectedSkills.includes(skill) && (
                              <X className="w-3 h-3 ml-1" />
                            )}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Availability Filter */}
                  <div>
                    <label className="text-sm font-semibold text-slate-900 dark:text-white mb-2 block">
                      Availability
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {['all', 'online', 'verified'].map((option) => (
                        <Button
                          key={option}
                          variant={availabilityFilter === option ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setAvailabilityFilter(option)}
                          className="capitalize"
                        >
                          {option}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Rating Filter */}
                  <div>
                    <label className="text-sm font-semibold text-slate-900 dark:text-white mb-2 block">
                      Minimum Rating
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {['all', '4.0', '4.5', '4.8'].map((option) => (
                        <Button
                          key={option}
                          variant={ratingFilter === option ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setRatingFilter(option)}
                        >
                          {option === 'all' ? 'All' : `${option}+ ⭐`}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Clear Filters */}
                  {(selectedSkills.length > 0 || availabilityFilter !== 'all' || ratingFilter !== 'all') && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSelectedSkills([])
                        setAvailabilityFilter('all')
                        setRatingFilter('all')
                        setSortBy('relevance')
                      }}
                      className="w-full"
                    >
                      Clear All Filters
                    </Button>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results Count */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-600 dark:text-white/70">
            Found <span className="font-semibold text-slate-900 dark:text-white">{filteredMentors.length}</span> mentors
          </p>
          {selectedSkills.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 dark:text-white/50">Active filters:</span>
              {selectedSkills.map(skill => (
                <span
                  key={skill}
                  className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Mentors Grid */}
        {filteredMentors.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMentors.map((mentor, index) => (
              <motion.div
                key={mentor.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:shadow-xl transition-all duration-300 h-full flex flex-col group cursor-pointer"
                  onClick={() => handleViewProfile(mentor.id)}
                >
                  <CardContent className="p-6 flex flex-col h-full">
                    {/* Header with Photo and Badges */}
                    <div className="flex items-start gap-4 mb-4">
                      <div className="relative flex-shrink-0">
                        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 p-0.5 group-hover:scale-105 transition-transform">
                          {mentor.profile_photo || mentor.profile_picture_url ? (
                            <img
                              src={mentor.profile_photo || mentor.profile_picture_url}
                              alt={mentor.full_name}
                              className="w-full h-full rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white font-bold text-2xl">
                              {mentor.full_name?.charAt(0)?.toUpperCase() || 'M'}
                            </div>
                          )}
                        </div>
                        {mentor.isOnline && (
                          <div className="absolute bottom-0 right-0 w-5 h-5 bg-green-500 rounded-full border-2 border-white dark:border-slate-800"></div>
                        )}
                        {mentor.verified && (
                          <div className="absolute -top-1 -right-1 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center border-2 border-white dark:border-slate-800">
                            <CheckCircle2 className="w-4 h-4 text-white" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          {mentor.full_name}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-white/70 truncate">
                          {mentor.headline || (mentor.role?.name || (typeof mentor.role === 'string' ? mentor.role : null)) || 'Mentor'}
                        </p>
                        {mentor.university && (
                          <div className="flex items-center gap-1 mt-1 text-xs text-slate-500 dark:text-white/50">
                            <GraduationCap className="w-3 h-3" />
                            <span className="truncate">{mentor.university}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Rating and Match Score */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {mentor.rating?.toFixed(1) || '4.5'}
                        </span>
                      </div>
                      {mentor.matchPercentage > 0 && (
                        <div className="px-3 py-1 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full">
                          <span className="text-xs font-semibold text-white">
                            {mentor.matchPercentage}% Match
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Skills Preview */}
                    {mentor.skills && mentor.skills.length > 0 && (
                      <div className="mb-4">
                        <div className="flex flex-wrap gap-1.5">
                          {mentor.skills.slice(0, 3).map((userSkill) => (
                            <span
                              key={userSkill.id || userSkill.skill_id}
                              className="text-xs px-2 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-full"
                            >
                              {userSkill.skill?.name || 'Skill'}
                            </span>
                          ))}
                          {mentor.skills.length > 3 && (
                            <span className="text-xs px-2 py-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-white/70 rounded-full">
                              +{mentor.skills.length - 3}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Stats */}
                    <div className="flex items-center gap-4 mt-auto pt-4 border-t border-slate-200 dark:border-slate-700">
                      <div className="flex items-center gap-1 text-xs text-slate-600 dark:text-white/70">
                        <Users className="w-4 h-4" />
                        <span>{mentor.menteeCount || 0} Mentees</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-slate-600 dark:text-white/70">
                        <Award className="w-4 h-4" />
                        <span>{mentor.skills?.length || 0} Skills</span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2 mt-4" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewProfile(mentor.id)}
                        className="flex-1"
                      >
                        View Profile
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleRequestMentorship(mentor.id)}
                        className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                      >
                        <MessageCircle className="w-4 h-4 mr-1" />
                        Connect
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-slate-200 dark:border-slate-700">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center mx-auto mb-4">
                <Search className="w-10 h-10 text-slate-500" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                No mentors found
              </h3>
              <p className="text-slate-600 dark:text-white/70 mb-6">
                Try adjusting your search or filters to find more mentors
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedSkills([])
                  setAvailabilityFilter('all')
                  setRatingFilter('all')
                }}
              >
                Clear Filters
              </Button>
            </CardContent>
          </Card>
        )}
      </main>

      <BottomNav />
    </div>
  )
}

export default FindMentors

