import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  MessageCircle,
  UserPlus,
  CheckCircle2,
  XCircle,
  Mail,
  BookOpen,
  Clock,
  Search,
  Filter,
  User,
  Award
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import BottomNav from '@/components/layout/BottomNav'
import MentorshipRequestCard from '@/components/dashboard/MentorshipRequestCard'
import { getMentorshipRequests, acceptMentorshipRequest, declineMentorshipRequest } from '@/services/mentorshipService'
import { useAuth } from '@/hooks/useAuth'
import { showSuccess, showError } from '@/lib/toast'

const MentorshipRequests = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [requests, setRequests] = useState([])
  const [filteredRequests, setFilteredRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [processingId, setProcessingId] = useState(null)


  useEffect(() => {
    if (user?.id) {
      loadRequests()
    }
  }, [user?.id])

  useEffect(() => {
    filterRequests()
  }, [searchQuery, requests])

  const loadRequests = async () => {
    if (!user?.id) return

    setLoading(true)
    try {
      const requestsData = await getMentorshipRequests(user.id)

      // Ensure we have an array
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





      // Filter to only show requests with type 'request' and status 'pending'
      // DEBUG: COMMENTED OUT STRICT FILTERING TO SEE EVERYTHING
      /*
      const filtered = requestsArray.filter(req => 
        (req.type === 'request' || !req.type) && 
        (req.status === 'pending' || !req.status)
      ).sort((a, b) => {
      */
      const filtered = requestsArray.sort((a, b) => {
        // Sort by created_at descending (most recent first)
        const dateA = new Date(a.created_at || 0)
        const dateB = new Date(b.created_at || 0)
        return dateB - dateA
      })
      // */

      setRequests(filtered)
      setFilteredRequests(filtered)
    } catch (error) {
      console.error('Error loading mentorship requests:', error)
      setRequests([])
      setFilteredRequests([])
    } finally {
      setLoading(false)
    }
  }

  const filterRequests = () => {
    if (!searchQuery.trim()) {
      setFilteredRequests(requests)
      return
    }

    const query = searchQuery.toLowerCase()
    const filtered = requests.filter(request => {
      const sender = request.sender || request.user
      const name = sender?.full_name || sender?.email || ''
      const email = sender?.email || ''
      const message = request.message || ''

      return (
        name.toLowerCase().includes(query) ||
        email.toLowerCase().includes(query) ||
        message.toLowerCase().includes(query)
      )
    })

    setFilteredRequests(filtered)
  }

  const handleAccept = useCallback(async (requestId) => {
    setProcessingId(requestId)
    try {
      await acceptMentorshipRequest(requestId)
      showSuccess('Mentorship request accepted successfully!')
      setRequests(requests.filter((r) => r.id !== requestId))
      setFilteredRequests(filteredRequests.filter((r) => r.id !== requestId))
      await loadRequests() // Reload to get updated list
    } catch (error) {
      console.error('Error accepting request:', error)
      showError(error.message || 'Failed to accept request')
    } finally {
      setProcessingId(null)
    }
  }, [requests, filteredRequests])

  const handleDecline = useCallback(async (requestId) => {
    setProcessingId(requestId)
    try {
      await declineMentorshipRequest(requestId)
      showSuccess('Mentorship request declined')
      setRequests(requests.filter((r) => r.id !== requestId))
      setFilteredRequests(filteredRequests.filter((r) => r.id !== requestId))
    } catch (error) {
      console.error('Error declining request:', error)
      showError(error.message || 'Failed to decline request')
    } finally {
      setProcessingId(null)
    }
  }, [requests, filteredRequests])

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown'
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now - date) / 1000)

    if (diffInSeconds < 60) return 'Just now'
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-blue-900 dark:to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 dark:border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-white/70">Loading mentorship requests...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-blue-900 dark:to-slate-900 pb-20 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-700/50 shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Mentorship Requests</h1>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {requests.length} pending request{requests.length !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
            {requests.length > 0 && (
              <div className="px-4 py-2 bg-red-500/20 rounded-full border border-red-500/30">
                <span className="text-red-600 dark:text-red-400 font-semibold text-sm">
                  {requests.length} New
                </span>
              </div>
            )}
          </div>

          {/* Search Bar */}
          {requests.length > 0 && (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                type="text"
                placeholder="Search by name, email, or message..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600"
              />
            </div>
          )}
        </div>
      </header>



      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {requests.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16"
          >
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
              <MessageCircle className="w-12 h-12 text-slate-400 dark:text-slate-600" />
            </div>
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
              No pending requests
            </h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              You don't have any pending mentorship requests at the moment
            </p>
            <Button
              variant="outline"
              onClick={() => navigate('/dashboard')}
              className="border-slate-300 dark:border-slate-600"
            >
              Go to Dashboard
            </Button>
          </motion.div>
        ) : filteredRequests.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16"
          >
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
              <Search className="w-12 h-12 text-slate-400 dark:text-slate-600" />
            </div>
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
              No results found
            </h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Try adjusting your search query
            </p>
            <Button
              variant="outline"
              onClick={() => setSearchQuery('')}
              className="border-slate-300 dark:border-slate-600"
            >
              Clear Search
            </Button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {filteredRequests.map((request, index) => (
                <motion.div
                  key={request.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <MentorshipRequestCard
                    request={request}
                    onAccept={handleAccept}
                    onDecline={handleDecline}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  )
}

export default MentorshipRequests




















