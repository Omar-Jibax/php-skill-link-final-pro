import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  ArrowLeft,
  Mail,
  CheckCircle2,
  XCircle,
  Clock,
  Briefcase,
  User,
  Calendar,
  MessageSquare,
  ExternalLink,
  Sparkles,
  RefreshCw
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import BottomNav from '@/components/layout/BottomNav'
import { api } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { showSuccess, showError } from '@/lib/toast'

const ProjectInvitations = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('pending')
  const [pendingInvitations, setPendingInvitations] = useState([])
  const [acceptedInvitations, setAcceptedInvitations] = useState([])
  const [rejectedInvitations, setRejectedInvitations] = useState([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState({})

  useEffect(() => {
    loadAllInvitations()
    
    // Auto-refresh every 30 seconds to keep counts updated
    const interval = setInterval(() => {
      loadAllInvitations()
    }, 30000) // 30 seconds

    return () => clearInterval(interval)
  }, [])

  const loadAllInvitations = async () => {
    setLoading(true)
    try {
      // Load all invitations for the user at once
      const response = await api.get(`/project-invitations/receiver/${user.id}`)
      const allInvitations = response.data || response || []
      
      // Separate by status
      setPendingInvitations(allInvitations.filter(inv => inv.status === 'pending'))
      setAcceptedInvitations(allInvitations.filter(inv => inv.status === 'accepted'))
      setRejectedInvitations(allInvitations.filter(inv => inv.status === 'rejected'))
    } catch (error) {
      console.error('Error loading invitations:', error)
    } finally {
      setLoading(false)
    }
  }

  const refreshInvitations = async () => {
    await loadAllInvitations()
  }

  const handleAccept = async (invitationId) => {
    setProcessing(prev => ({ ...prev, [invitationId]: 'accepting' }))
    try {
      await api.put(`/project-invitations/${invitationId}/accept`)
      showSuccess('Invitation accepted successfully!')
      // Reload all invitations to update counts dynamically
      await loadAllInvitations()
    } catch (error) {
      console.error('Error accepting invitation:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Failed to accept invitation'
      showError(errorMessage)
    } finally {
      setProcessing(prev => ({ ...prev, [invitationId]: null }))
    }
  }

  const handleReject = async (invitationId) => {
    setProcessing(prev => ({ ...prev, [invitationId]: 'rejecting' }))
    try {
      await api.put(`/project-invitations/${invitationId}/reject`)
      showSuccess('Invitation rejected')
      // Reload all invitations to update counts dynamically
      await loadAllInvitations()
    } catch (error) {
      console.error('Error rejecting invitation:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Failed to reject invitation'
      showError(errorMessage)
    } finally {
      setProcessing(prev => ({ ...prev, [invitationId]: null }))
    }
  }

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { 
        icon: Clock, 
        color: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
        label: 'Pending'
      },
      accepted: { 
        icon: CheckCircle2, 
        color: 'bg-green-500/20 text-green-300 border-green-500/30',
        label: 'Accepted'
      },
      rejected: { 
        icon: XCircle, 
        color: 'bg-red-500/20 text-red-300 border-red-500/30',
        label: 'Rejected'
      }
    }
    
    const config = statusConfig[status] || statusConfig.pending
    const Icon = config.icon
    
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${config.color}`}>
        <Icon className="w-3 h-3" />
        {config.label}
      </span>
    )
  }

  const currentInvitations = activeTab === 'pending' ? pendingInvitations : 
                            activeTab === 'accepted' ? acceptedInvitations : 
                            rejectedInvitations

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
              <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg">
                <Mail className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">Project Invitations</h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">Manage your project invitations</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={refreshInvitations}
              disabled={loading}
              className="border-purple-200 dark:border-purple-500/30 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-500/10"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-500/10 dark:to-yellow-600/10 border-yellow-200 dark:border-yellow-500/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-yellow-600 dark:text-yellow-400 mb-1">Pending</p>
                  <p className="text-2xl font-bold text-yellow-900 dark:text-yellow-300">{pendingInvitations.length}</p>
                </div>
                <Clock className="w-8 h-8 text-yellow-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-500/10 dark:to-green-600/10 border-green-200 dark:border-green-500/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-green-600 dark:text-green-400 mb-1">Accepted</p>
                  <p className="text-2xl font-bold text-green-900 dark:text-green-300">{acceptedInvitations.length}</p>
                </div>
                <CheckCircle2 className="w-8 h-8 text-green-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-500/10 dark:to-red-600/10 border-red-200 dark:border-red-500/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-red-600 dark:text-red-400 mb-1">Rejected</p>
                  <p className="text-2xl font-bold text-red-900 dark:text-red-300">{rejectedInvitations.length}</p>
                </div>
                <XCircle className="w-8 h-8 text-red-500 opacity-50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
          <TabsList className="grid w-full grid-cols-3 bg-white dark:bg-background border border-gray-200 dark:border-border">
            <TabsTrigger 
              value="pending"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-yellow-500 data-[state=active]:to-orange-600 data-[state=active]:text-white"
            >
              <Clock className="w-4 h-4 mr-2" />
              Pending ({pendingInvitations.length})
            </TabsTrigger>
            <TabsTrigger 
              value="accepted"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-500 data-[state=active]:to-emerald-600 data-[state=active]:text-white"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Accepted ({acceptedInvitations.length})
            </TabsTrigger>
            <TabsTrigger 
              value="rejected"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-500 data-[state=active]:to-rose-600 data-[state=active]:text-white"
            >
              <XCircle className="w-4 h-4 mr-2" />
              Rejected ({rejectedInvitations.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Invitations List */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="bg-white dark:bg-background border-gray-200 dark:border-border animate-pulse">
                <CardContent className="p-6 space-y-4">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : currentInvitations.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {currentInvitations.map((invitation, index) => (
              <motion.div
                key={invitation.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ y: -2 }}
              >
                <Card className="bg-white dark:bg-background border-gray-200 dark:border-border hover:border-purple-300 dark:hover:border-purple-500/50 transition-all duration-300 shadow-sm hover:shadow-xl overflow-hidden group">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg">
                            <Briefcase className="w-5 h-5 text-white" />
                          </div>
                          <div className="flex-1">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                              {invitation.project?.title || 'Unknown Project'}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Invited by {invitation.sender?.full_name || 'Unknown User'}
                            </p>
                          </div>
                          {getStatusBadge(invitation.status)}
                        </div>

                        {invitation.message && (
                          <div className="flex items-start gap-2 mt-3 p-3 bg-gray-50 dark:bg-secondary/30 rounded-lg">
                            <MessageSquare className="w-4 h-4 text-gray-500 dark:text-gray-400 mt-0.5 flex-shrink-0" />
                            <p className="text-sm text-gray-700 dark:text-gray-300">{invitation.message}</p>
                          </div>
                        )}

                        <div className="flex items-center gap-4 mt-4 text-xs text-gray-500 dark:text-gray-400">
                          {invitation.created_at && (
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span>Received {new Date(invitation.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                            </div>
                          )}
                          {invitation.expires_at && invitation.status === 'pending' && (
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>Expires {new Date(invitation.expires_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    {invitation.status === 'pending' && (
                      <div className="flex gap-3 mt-4 pt-4 border-t border-gray-200 dark:border-border">
                        <Button
                          onClick={() => handleAccept(invitation.id)}
                          disabled={processing[invitation.id] === 'accepting'}
                          className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white shadow-md hover:shadow-lg transition-all"
                        >
                          {processing[invitation.id] === 'accepting' ? (
                            <>
                              <Clock className="w-4 h-4 mr-2 animate-spin" />
                              Accepting...
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-4 h-4 mr-2" />
                              Accept
                            </>
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => handleReject(invitation.id)}
                          disabled={processing[invitation.id] === 'rejecting'}
                          className="border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"
                        >
                          {processing[invitation.id] === 'rejecting' ? (
                            <>
                              <Clock className="w-4 h-4 mr-2 animate-spin" />
                              Rejecting...
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4 mr-2" />
                              Reject
                            </>
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => invitation.project?.id && navigate(`/projects/${invitation.project.id}`)}
                          className="border-gray-200 dark:border-border hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          <ExternalLink className="w-4 h-4 mr-2" />
                          View Project
                        </Button>
                      </div>
                    )}

                    {invitation.status === 'accepted' && invitation.project?.id && (
                      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-border">
                        <Button
                          onClick={() => navigate(`/projects/${invitation.project.id}`)}
                          className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white shadow-md"
                        >
                          <ExternalLink className="w-4 h-4 mr-2" />
                          View Project
                        </Button>
                      </div>
                    )}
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
              <Mail className="w-10 h-10 text-purple-500 dark:text-purple-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No {activeTab} Invitations
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md mx-auto">
              {activeTab === 'pending' 
                ? "You don't have any pending project invitations at the moment."
                : activeTab === 'accepted'
                ? "You haven't accepted any project invitations yet."
                : "You haven't rejected any project invitations."}
            </p>
            {activeTab === 'pending' && (
              <Button
                onClick={() => navigate('/projects')}
                className="bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white shadow-md"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Browse Projects
              </Button>
            )}
          </motion.div>
        )}
      </main>

      <BottomNav />
    </div>
  )
}

export default ProjectInvitations

