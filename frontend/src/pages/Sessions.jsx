import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Plus, 
  Calendar, 
  Clock, 
  MapPin, 
  Video, 
  Edit, 
  Trash2, 
  CheckCircle2, 
  XCircle,
  PlayCircle,
  ArrowLeft,
  Filter,
  Search
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import BottomNav from '@/components/layout/BottomNav'
import { 
  getSessionsByMentor, 
  getActiveSessions, 
  getUpcomingSessions,
  deleteSession 
} from '@/services/sessionService'
import { getMentees } from '@/services/mentorshipService'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/context/ThemeContext'
import { showSuccess, showError, showWarning } from '@/lib/toast'
import CreateSessionModal from '@/components/sessions/CreateSessionModal'
import EditSessionModal from '@/components/sessions/EditSessionModal'
import { useConfirmation } from '@/components/ui/ConfirmationDialog'

const Sessions = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { theme } = useTheme()
  const { showConfirm, ConfirmationDialog } = useConfirmation()
  const [sessions, setSessions] = useState([])
  const [mentees, setMentees] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('all') // all, active, upcoming
  const [searchQuery, setSearchQuery] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingSession, setEditingSession] = useState(null)
  const [filterStatus, setFilterStatus] = useState('all')

  useEffect(() => {
    loadData()
  }, [user, activeTab])

  const loadData = async () => {
    setLoading(true)
    try {
      const [menteesData] = await Promise.all([
        getMentees(user.id),
      ])
      setMentees(menteesData || [])

      await loadSessions()
    } catch (error) {
      console.error('Error loading data:', error)
      showError('Failed to load sessions')
    } finally {
      setLoading(false)
    }
  }

  const loadSessions = async () => {
    try {
      let sessionsData = []
      
      if (activeTab === 'active') {
        sessionsData = await getActiveSessions(user.id)
      } else if (activeTab === 'upcoming') {
        sessionsData = await getUpcomingSessions(user.id)
      } else {
        sessionsData = await getSessionsByMentor(user.id)
      }

      // Sort by start_time (most recent first)
      sessionsData.sort((a, b) => {
        const dateA = new Date(a.start_time || 0)
        const dateB = new Date(b.start_time || 0)
        return dateB - dateA
      })

      setSessions(sessionsData || [])
    } catch (error) {
      console.error('Error loading sessions:', error)
      showError('Failed to load sessions')
    }
  }

  const handleDelete = async (sessionId) => {
    const confirmed = await showConfirm({
      title: 'Delete Session?',
      message: 'Are you sure you want to delete this session? This action cannot be undone.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'danger'
    })

    if (!confirmed) {
      return
    }

    try {
      await deleteSession(sessionId)
      showSuccess('Session deleted successfully')
      await loadSessions()
    } catch (error) {
      console.error('Error deleting session:', error)
      showError(error.message || 'Failed to delete session')
    }
  }

  const handleCreateSuccess = () => {
    setShowCreateModal(false)
    loadSessions()
  }

  const handleEditSuccess = () => {
    setEditingSession(null)
    loadSessions()
  }

  const getStatusBadge = (status) => {
    const badges = {
      scheduled: { bg: 'bg-blue-100 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-300', icon: Calendar },
      in_progress: { bg: 'bg-green-100 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-300', icon: PlayCircle },
      completed: { bg: 'bg-purple-100 dark:bg-purple-900/20', text: 'text-purple-700 dark:text-purple-300', icon: CheckCircle2 },
      cancelled: { bg: 'bg-red-100 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-300', icon: XCircle },
    }
    const badge = badges[status] || badges.scheduled
    const Icon = badge.icon

    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${badge.bg} ${badge.text}`}>
        <Icon className="w-3 h-3" />
        {status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
      </span>
    )
  }

  const getPlatformIcon = (platform) => {
    return <Video className="w-4 h-4" />
  }

  const filteredSessions = sessions.filter(session => {
    if (filterStatus !== 'all' && session.status !== filterStatus) {
      return false
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      const title = session.title?.toLowerCase() || ''
      const menteeName = session.mentee?.full_name?.toLowerCase() || ''
      const menteeEmail = session.mentee?.email?.toLowerCase() || ''
      return title.includes(query) || menteeName.includes(query) || menteeEmail.includes(query)
    }
    
    return true
  })

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-blue-900 dark:to-slate-900 flex items-center justify-center transition-colors duration-300">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <div className="w-16 h-16 border-4 border-blue-500 dark:border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-white/70 transition-colors duration-300">Loading sessions...</p>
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
              My Sessions
            </h1>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowCreateModal(true)}
              className="text-slate-700 dark:text-white/80 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <Plus className="w-5 h-5" />
            </Button>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-4">
            {['all', 'active', 'upcoming'].map((tab) => (
              <Button
                key={tab}
                variant={activeTab === tab ? 'default' : 'outline'}
                size="sm"
                onClick={() => setActiveTab(tab)}
                className="capitalize"
              >
                {tab}
              </Button>
            ))}
          </div>

          {/* Search and Filter */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-white/50" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sessions..."
                className="pl-9 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-white"
            >
              <option value="all">All Status</option>
              <option value="scheduled">Scheduled</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-slate-200 dark:border-slate-700">
            <CardContent className="p-4">
              <p className="text-sm text-slate-600 dark:text-white/70 mb-1">Total</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{sessions.length}</p>
            </CardContent>
          </Card>
          <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-slate-200 dark:border-slate-700">
            <CardContent className="p-4">
              <p className="text-sm text-slate-600 dark:text-white/70 mb-1">Active</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                {sessions.filter(s => s.status === 'in_progress').length}
              </p>
            </CardContent>
          </Card>
          <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-slate-200 dark:border-slate-700">
            <CardContent className="p-4">
              <p className="text-sm text-slate-600 dark:text-white/70 mb-1">Scheduled</p>
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {sessions.filter(s => s.status === 'scheduled').length}
              </p>
            </CardContent>
          </Card>
          <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-slate-200 dark:border-slate-700">
            <CardContent className="p-4">
              <p className="text-sm text-slate-600 dark:text-white/70 mb-1">Completed</p>
              <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                {sessions.filter(s => s.status === 'completed').length}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Sessions List */}
        {filteredSessions.length > 0 ? (
          <div className="space-y-4">
            {filteredSessions.map((session, index) => (
              <motion.div
                key={session.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/50 hover:shadow-xl transition-all">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                              {session.title}
                            </h3>
                            {session.description && (
                              <p className="text-sm text-slate-600 dark:text-white/70 line-clamp-2 mb-2">
                                {session.description}
                              </p>
                            )}
                          </div>
                          {getStatusBadge(session.status)}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                          <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-white/70">
                            <Calendar className="w-4 h-4" />
                            <span>
                              {new Date(session.start_time).toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-white/70">
                            <Clock className="w-4 h-4" />
                            <span>
                              {new Date(session.start_time).toLocaleTimeString('en-US', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })} - {new Date(session.end_time).toLocaleTimeString('en-US', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                          {session.mentee && (
                            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-white/70">
                              <span className="font-semibold">Mentee:</span>
                              <span>{session.mentee.full_name || session.mentee.email || 'Not assigned'}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-white/70">
                            {getPlatformIcon(session.meeting_platform)}
                            <span className="capitalize">{session.meeting_platform?.replace('-', ' ') || 'Zoom'}</span>
                            {session.meeting_link && (
                              <a
                                href={session.meeting_link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 dark:text-blue-400 hover:underline ml-2"
                              >
                                Join
                              </a>
                            )}
                          </div>
                        </div>

                        {session.location && (
                          <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-white/70 mb-4">
                            <MapPin className="w-4 h-4" />
                            <span>{session.location}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingSession(session)}
                          className="border-slate-300 dark:border-slate-600"
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(session.id)}
                          className="border-red-300 dark:border-red-600 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                        >
                          <Trash2 className="w-4 h-4 mr-1" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-slate-200 dark:border-slate-700/50">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 rounded-full bg-slate-200 dark:bg-slate-700/50 flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-10 h-10 text-slate-500" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                {searchQuery || filterStatus !== 'all' ? 'No sessions found' : 'No sessions yet'}
              </h3>
              <p className="text-slate-600 dark:text-white/70 mb-6">
                {searchQuery || filterStatus !== 'all'
                  ? 'Try adjusting your search or filters'
                  : 'Create your first mentorship session to get started'}
              </p>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create Session
              </Button>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Create Session Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <CreateSessionModal
            mentees={mentees}
            onClose={() => setShowCreateModal(false)}
            onSuccess={handleCreateSuccess}
          />
        )}
      </AnimatePresence>

      {/* Edit Session Modal */}
      <AnimatePresence>
        {editingSession && (
          <EditSessionModal
            session={editingSession}
            mentees={mentees}
            onClose={() => setEditingSession(null)}
            onSuccess={handleEditSuccess}
          />
        )}
      </AnimatePresence>

      {/* Confirmation Dialog */}
      <ConfirmationDialog />

      <BottomNav />
    </div>
  )
}

export default Sessions


















