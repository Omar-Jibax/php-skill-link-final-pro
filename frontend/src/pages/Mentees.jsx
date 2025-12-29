import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Users, Mail, BookOpen, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import BottomNav from '@/components/layout/BottomNav'
import { getMentees } from '@/services/mentorshipService'
import { getUserSkills } from '@/services/onboardingService'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/context/ThemeContext'
import { CheckCircle2 } from 'lucide-react'

const Mentees = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { theme } = useTheme()
  const [mentees, setMentees] = useState([])
  const [filteredMentees, setFilteredMentees] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [menteesWithSkills, setMenteesWithSkills] = useState([])

  useEffect(() => {
    loadMentees()
  }, [user])

  useEffect(() => {
    // Filter mentees based on search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      const filtered = menteesWithSkills.filter(mentee => {
        const menteeUser = mentee.user || mentee.sender || mentee.receiver
        const name = menteeUser?.full_name?.toLowerCase() || ''
        const email = menteeUser?.email?.toLowerCase() || ''
        const skills = mentee.skills?.map(s => s.skill?.name?.toLowerCase()).join(' ') || ''
        return name.includes(query) || email.includes(query) || skills.includes(query)
      })
      setFilteredMentees(filtered)
    } else {
      setFilteredMentees(menteesWithSkills)
    }
  }, [searchQuery, menteesWithSkills])

  const loadMentees = async () => {
    setLoading(true)
    try {
      const menteesData = await getMentees(user.id)
      
      // Filter to only show type='request' connections
      const filteredMentees = (menteesData || []).filter(mentee => 
        mentee.type === 'request' || (!mentee.type && mentee.status === 'accepted')
      )
      
      // Filter out the mentor themselves from the mentees list
      const menteesWithoutSelf = filteredMentees.filter(mentee => {
        const menteeUser = mentee.user || mentee.sender || mentee.receiver
        const menteeId = menteeUser?.id || mentee.user_id || mentee.target_user_id
        // Exclude if the mentee ID matches the current user's ID
        return menteeId !== user.id
      })
      
      // Load skills for each mentee
      const menteesWithDetails = await Promise.all(
        menteesWithoutSelf.map(async (mentee) => {
          try {
            // Get mentee user (could be user, sender, or receiver depending on connection structure)
            const menteeUser = mentee.user || mentee.sender || mentee.receiver
            const menteeId = menteeUser?.id || mentee.user_id
            
            if (!menteeId) {
              return { ...mentee, skills: [] }
            }

            const skills = await getUserSkills(menteeId)
            return { ...mentee, skills: skills || [] }
          } catch (error) {
            console.error(`Error loading skills for mentee:`, error)
            return { ...mentee, skills: [] }
          }
        })
      )

      setMentees(menteesWithoutSelf)
      setMenteesWithSkills(menteesWithDetails)
      setFilteredMentees(menteesWithDetails)
    } catch (error) {
      console.error('Error loading mentees:', error)
    } finally {
      setLoading(false)
    }
  }

  const getMenteeUser = (mentee) => {
    return mentee.user || mentee.sender || mentee.receiver
  }

  const getMenteeId = (mentee) => {
    const menteeUser = getMenteeUser(mentee)
    return menteeUser?.id || mentee.user_id || mentee.target_user_id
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
          <p className="text-slate-600 dark:text-white/70 transition-colors duration-300">Loading mentees...</p>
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
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">
              My Mentees
            </h1>
            <div className="w-10"></div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-white/50" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, email, or skills..."
              className="pl-10 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-white/50"
            />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Stats */}
        <div className="mb-6">
          <p className="text-sm text-slate-600 dark:text-white/70">
            Total Mentees: <span className="font-semibold text-slate-900 dark:text-white">{filteredMentees.length}</span>
          </p>
        </div>

        {/* Mentees List */}
        {filteredMentees.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMentees.map((mentee, index) => {
              const menteeUser = getMenteeUser(mentee)
              const menteeId = getMenteeId(mentee)
              
              return (
                <motion.div
                  key={mentee.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card 
                    className="bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/50 hover:shadow-xl transition-all cursor-pointer"
                    onClick={() => navigate(`/profile/${menteeId}`)}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4 mb-4">
                        <div className="relative flex-shrink-0">
                          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 p-0.5">
                            {menteeUser?.profile_photo || menteeUser?.profile_picture_url ? (
                              <img
                                src={menteeUser.profile_photo || menteeUser.profile_picture_url}
                                alt={menteeUser.full_name || 'Mentee'}
                                className="w-full h-full rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white font-bold text-xl">
                                {menteeUser?.full_name?.charAt(0)?.toUpperCase() || menteeUser?.email?.charAt(0)?.toUpperCase() || 'M'}
                              </div>
                            )}
                          </div>
                          <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-white dark:border-slate-800 flex items-center justify-center">
                            <CheckCircle2 className="w-3 h-3 text-white" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1 truncate">
                            {menteeUser?.full_name || menteeUser?.email || 'Unknown'}
                          </h3>
                          {menteeUser?.email && menteeUser?.full_name && (
                            <div className="flex items-center gap-1 text-sm text-slate-600 dark:text-white/70 mb-2">
                              <Mail className="w-3.5 h-3.5" />
                              <span className="truncate">{menteeUser.email}</span>
                            </div>
                          )}
                          {menteeUser?.university && (
                            <p className="text-xs text-slate-500 dark:text-white/50 truncate">
                              {menteeUser.university}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Skills */}
                      {mentee.skills && mentee.skills.length > 0 && (
                        <div className="mb-4">
                          <div className="flex items-center gap-1.5 mb-2">
                            <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            <span className="text-xs font-semibold text-slate-600 dark:text-white/70">
                              Skills:
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {mentee.skills.slice(0, 4).map((userSkill) => (
                              <span
                                key={userSkill.id || userSkill.skill_id}
                                className="text-xs px-2.5 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-full border border-blue-200 dark:border-blue-800"
                              >
                                {userSkill.skill?.name || 'Skill'}
                              </span>
                            ))}
                            {mentee.skills.length > 4 && (
                              <span className="text-xs px-2.5 py-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-white/70 rounded-full">
                                +{mentee.skills.length - 4}
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Connection Info */}
                      <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-white/50">
                          <span>Status: Active</span>
                          {mentee.created_at && (
                            <span>
                              Joined: {new Date(mentee.created_at).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        ) : (
          <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-slate-200 dark:border-slate-700/50">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 rounded-full bg-slate-200 dark:bg-slate-700/50 flex items-center justify-center mx-auto mb-4">
                <Users className="w-10 h-10 text-slate-500" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                {searchQuery ? 'No mentees found' : 'No mentees yet'}
              </h3>
              <p className="text-slate-600 dark:text-white/70 mb-6">
                {searchQuery 
                  ? 'Try adjusting your search query'
                  : 'Start accepting mentorship requests to build your mentee network'}
              </p>
              {searchQuery && (
                <Button
                  variant="outline"
                  onClick={() => setSearchQuery('')}
                >
                  Clear Search
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </main>

      <BottomNav />
    </div>
  )
}

export default Mentees

