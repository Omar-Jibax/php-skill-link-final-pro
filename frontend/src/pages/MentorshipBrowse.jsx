import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Menu, Bell, Search, User, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import BottomNav from '@/components/layout/BottomNav'
import { getUsers } from '@/services/projectService'
import { getMentorshipRequests, getMentees } from '@/services/mentorshipService'
import { useAuth } from '@/hooks/useAuth'

const MentorshipBrowse = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilters, setActiveFilters] = useState([])
  const [mentors, setMentors] = useState([])
  const [myMentors, setMyMentors] = useState([])
  const [pendingRequests, setPendingRequests] = useState([])
  const [loading, setLoading] = useState(true)

  const filters = ['UI/UX', 'AI', 'Available']

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      searchMentors()
    }, 300)

    return () => clearTimeout(debounceTimer)
  }, [searchQuery])

  const loadData = async () => {
    setLoading(true)
    try {
      // Load my mentors and pending requests
      const [mentorsData, requestsData] = await Promise.all([
        getMentees(user.id),
        getMentorshipRequests(user.id),
      ])
      setMyMentors(mentorsData)
      setPendingRequests(requestsData)
      await searchMentors()
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const searchMentors = async () => {
    try {
      const users = await getUsers({ search: searchQuery, role: 'mentor' })
      setMentors(users)
    } catch (error) {
      console.error('Error searching mentors:', error)
    }
  }

  const toggleFilter = (filter) => {
    setActiveFilters(
      activeFilters.includes(filter)
        ? activeFilters.filter((f) => f !== filter)
        : [...activeFilters, filter]
    )
  }

  const handleViewMentor = (mentorId) => {
    navigate(`/mentors/${mentorId}`)
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20 md:pb-0 transition-colors duration-300">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">
                Mentorship Hub
              </h1>
            </div>
            <Button variant="ghost" size="icon" className="text-slate-600 dark:text-slate-300 relative hover:bg-slate-100 dark:hover:bg-slate-800">
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-900" />
            </Button>
          </div>

          <Tabs defaultValue="mentorship" className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              <TabsTrigger
                value="mentorship"
                className="rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 font-medium transition-all"
              >
                Mentorship
              </TabsTrigger>
              <TabsTrigger
                value="home"
                className="rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 font-medium transition-all"
              >
                Home
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        {/* Find Your Mentor Section */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Search className="w-5 h-5 text-blue-500" />
              Find Your Mentor
            </h2>
            <Button
              variant="link"
              className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 p-0 h-auto font-medium"
              onClick={() => navigate('/mentors')}
            >
              Browse All &rarr;
            </Button>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-800">
            {/* Search Bar */}
            <div className="mb-6">
              <div className="relative group">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, skill, or university..."
                  className="pl-12 h-12 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all rounded-xl"
                />
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-2.5">
              {filters.map((filter) => (
                <Button
                  key={filter}
                  variant={activeFilters.includes(filter) ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => toggleFilter(filter)}
                  className={`rounded-full px-4 h-9 font-medium transition-all ${activeFilters.includes(filter)
                    ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/30 border-transparent'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-500 hover:text-blue-500 dark:hover:text-blue-400 bg-transparent'
                    }`}
                >
                  {filter}
                </Button>
              ))}
            </div>
          </div>
        </section>

        {/* My Mentors Section */}
        {myMentors.length > 0 && (
          <section>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
              <User className="w-5 h-5 text-indigo-500" />
              My Mentors
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {myMentors.map((connection) => {
                const isUserInitiator = connection.user_id === user.id
                const mentor = isUserInitiator ? connection.target_user : connection.user

                if (!mentor) return null

                return (
                  <motion.div
                    key={connection.id}
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Card
                      className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 cursor-pointer hover:shadow-lg hover:border-blue-500/30 dark:hover:border-blue-500/30 transition-all group overflow-hidden relative"
                      onClick={() => handleViewMentor(mentor.id)}
                    >
                      <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                      <CardContent className="p-5">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-full p-0.5 bg-gradient-to-br from-blue-500 to-indigo-500">
                            <div className="w-full h-full rounded-full overflow-hidden bg-white dark:bg-slate-950">
                              {mentor.profile_photo_url || mentor.profile_picture_url ? (
                                <img
                                  src={mentor.profile_photo_url || mentor.profile_picture_url}
                                  alt={mentor.full_name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-800">
                                  <User className="w-6 h-6 text-slate-400" />
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-slate-900 dark:text-white truncate text-lg group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                              {mentor.full_name}
                            </h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400 truncate mb-1">
                              {mentor.headline || mentor.role?.name || (typeof mentor.role === 'string' ? mentor.role : 'Mentor')}
                            </p>
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300">
                              {connection.sessions_completed || 0} Sessions
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          </section>
        )}

        {/* Pending Requests Section */}
        {pendingRequests.length > 0 && (
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Pending Requests</h2>
            <div className="space-y-3">
              {pendingRequests.map((request) => {
                const isUserInitiator = request.user_id === user.id
                // Pending requests in this view:
                // If I sent it, I want to see the Mentor (target_user)
                // If I received it, I want to see the Student (user)
                // BUT this is "Pending Requests" section on Mentorship Browse.
                // Usually "Find Your Mentor" page implies I am the student looking for mentors.
                // So I probably want to see requests I SENT that are pending.
                // If I am the mentor, I would see "Requests for me" elsewhere (e.g. Dashboard).

                const otherUser = isUserInitiator ? request.target_user : request.user
                if (!otherUser) return null

                return (
                  <Card key={request.id} className="bg-white dark:bg-slate-900 border-amber-200 dark:border-amber-900/30 overflow-hidden">
                    <CardContent className="p-5">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 flex-shrink-0">
                          {otherUser.profile_photo_url || otherUser.profile_picture_url ? (
                            <img
                              src={otherUser.profile_photo_url || otherUser.profile_picture_url}
                              alt={otherUser.full_name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <User className="w-6 h-6 text-slate-400" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-slate-900 dark:text-white truncate">
                            {otherUser.full_name}
                          </h3>
                          <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                            {otherUser.headline || otherUser.role?.name || (typeof otherUser.role === 'string' ? otherUser.role : 'User')}
                          </p>
                        </div>
                        <div className="px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-xs font-semibold border border-amber-200 dark:border-amber-900/50">
                          Pending
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </section>
        )}

        {/* Suggested Mentors */}
        {mentors.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Menu className="w-5 h-5 text-emerald-500" />
                Suggested Mentors
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {mentors.slice(0, 5).map((mentor) => (
                <motion.div
                  key={mentor.id}
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card
                    className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 cursor-pointer hover:shadow-lg hover:border-emerald-500/30 dark:hover:border-emerald-500/30 transition-all group overflow-hidden"
                    onClick={() => handleViewMentor(mentor.id)}
                  >
                    <CardContent className="p-5">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-full p-0.5 bg-gradient-to-br from-emerald-500 to-teal-500 flex-shrink-0">
                          <div className="w-full h-full rounded-full overflow-hidden bg-white dark:bg-slate-950">
                            {mentor.profile_photo_url || mentor.profile_picture_url ? (
                              <img
                                src={mentor.profile_photo_url || mentor.profile_picture_url}
                                alt={mentor.full_name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-800">
                                <User className="w-6 h-6 text-slate-400" />
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-slate-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                            {mentor.full_name}
                          </h3>
                          <p className="text-sm text-slate-500 dark:text-slate-400 truncate mb-1">
                            {mentor.headline || mentor.role?.name || (typeof mentor.role === 'string' ? mentor.role : 'Mentor')}
                          </p>
                          {mentor.university && (
                            <p className="text-xs text-slate-400 dark:text-slate-500 truncate flex items-center gap-1">
                              <span>🎓</span> {mentor.university}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </section>
        )}
      </main>

      <BottomNav />
    </div>
  )
}

export default MentorshipBrowse

