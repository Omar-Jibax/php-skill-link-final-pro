import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Search, User, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { getUsers, sendProjectInvitation } from '@/services/projectService'
import { useAuth } from '@/hooks/useAuth'

const InviteTeamMembers = ({ projectId, onClose, onInviteSent }) => {
  const { user } = useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const [suggestedUsers, setSuggestedUsers] = useState([])
  const [invitedUsers, setInvitedUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    loadSuggestedUsers()
  }, [searchQuery])

  const loadSuggestedUsers = async () => {
    setLoading(true)
    try {
      // Get users that match search or are suggested based on project skills
      const users = await getUsers({ search: searchQuery, exclude: user.id })
      // Calculate match percentage (mock calculation - replace with actual algorithm)
      const usersWithMatch = users.map((u) => ({
        ...u,
        matchPercentage: Math.floor(Math.random() * 20) + 75, // 75-95% match
      }))
      setSuggestedUsers(usersWithMatch)
    } catch (error) {
      console.error('Error loading suggested users:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleInvite = useCallback(async (userId) => {
    try {
      await sendProjectInvitation(projectId, userId)
      setInvitedUsers([...invitedUsers, userId])
    } catch (error) {
      console.error('Error sending invitation:', error)
      alert(error.message || 'Failed to send invitation')
    }
  }, [projectId, invitedUsers])

  const handleSendAll = async () => {
    setSending(true)
    try {
      const pendingInvites = suggestedUsers.filter(
        (u) => !invitedUsers.includes(u.id) && u.inviteStatus !== 'invited'
      )
      
      for (const user of pendingInvites) {
        await handleInvite(user.id)
      }
      
      if (onInviteSent) {
        onInviteSent()
      }
      onClose()
    } catch (error) {
      console.error('Error sending invitations:', error)
      alert(error.message || 'Failed to send invitations')
    } finally {
      setSending(false)
    }
  }

  const pendingCount = suggestedUsers.filter(
    (u) => invitedUsers.includes(u.id) || u.inviteStatus === 'invited'
  ).length

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-background rounded-lg w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h2 className="text-xl font-semibold text-white">Invite Team Members</h2>
            <div className="flex items-center gap-2">
              <span className="text-sm text-white/70">All</span>
              <Button variant="ghost" size="icon" onClick={onClose} className="text-white">
                <X className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="p-4 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/50" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, email, or skill..."
                className="bg-background border-border text-white placeholder:text-white/50 pl-10"
              />
            </div>
          </div>

          {/* Suggested Collaborators */}
          <div className="flex-1 overflow-y-auto p-4">
            <h3 className="text-lg font-semibold text-white mb-4">Suggested Collaborators</h3>
            {loading ? (
              <div className="text-center text-white/70 py-8">Loading...</div>
            ) : suggestedUsers.length > 0 ? (
              <div className="space-y-3">
                {suggestedUsers.map((suggestedUser) => {
                  const isInvited = invitedUsers.includes(suggestedUser.id) || suggestedUser.inviteStatus === 'invited'
                  
                  return (
                    <Card key={suggestedUser.id} className="bg-card/50 border-border/50">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                              {suggestedUser.profile_photo ? (
                                <img
                                  src={suggestedUser.profile_photo}
                                  alt={suggestedUser.full_name}
                                  className="w-full h-full rounded-full object-cover"
                                />
                              ) : (
                                <User className="w-6 h-6 text-primary" />
                              )}
                            </div>
                            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-white truncate">
                              {suggestedUser.full_name || 'Unknown User'}
                            </h4>
                            <p className="text-sm text-white/70 truncate">
                              {suggestedUser.role || suggestedUser.skills?.[0]?.name || 'No role specified'}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white">
                              {suggestedUser.matchPercentage}%
                            </span>
                            <Button
                              size="sm"
                              variant={isInvited ? 'outline' : 'default'}
                              onClick={() => !isInvited && handleInvite(suggestedUser.id)}
                              disabled={isInvited}
                              className={
                                isInvited
                                  ? 'border-white/20 text-white/70 cursor-not-allowed'
                                  : ''
                              }
                            >
                              {isInvited ? (
                                <>
                                  <Check className="w-4 h-4 mr-1" />
                                  Invited
                                </>
                              ) : (
                                'Invite'
                              )}
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            ) : (
              <div className="text-center text-white/70 py-8">
                No collaborators found
              </div>
            )}
          </div>

          {/* Footer */}
          {pendingCount > 0 && (
            <div className="p-4 border-t border-border">
              <Button
                onClick={handleSendAll}
                disabled={sending}
                className="w-full"
                size="lg"
              >
                {sending ? 'Sending...' : `Send Invitations (${pendingCount})`}
              </Button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default InviteTeamMembers

