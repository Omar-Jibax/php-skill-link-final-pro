import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  UserPlus, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  User, 
  Award, 
  Calendar,
  MessageSquare,
  ExternalLink,
  AlertCircle,
  Sparkles
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { api } from '@/lib/api'
import { showSuccess, showError } from '@/lib/toast'
import { useNavigate } from 'react-router-dom'

const ProjectRequestsPanel = ({ projectId, onRequestUpdate, ownerId: propOwnerId }) => {
  const navigate = useNavigate()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [processingId, setProcessingId] = useState(null)
  const [confirmDialog, setConfirmDialog] = useState({
    open: false,
    type: null, // 'accept' or 'reject'
    requestId: null,
    senderId: null,
    senderName: null
  })

  useEffect(() => {
    loadRequests()
  }, [projectId])

  const loadRequests = async () => {
    setLoading(true)
    try {
      const response = await api.get(`/project-invitations/project/${projectId}`)
      
      // Handle different response structures
      let allInvitations = []
      if (Array.isArray(response)) {
        // Response is directly an array
        allInvitations = response
      } else if (response?.data) {
        // Response has data property
        if (Array.isArray(response.data)) {
          allInvitations = response.data
        } else if (response.data?.data && Array.isArray(response.data.data)) {
          // Nested data structure
          allInvitations = response.data.data
        }
      } else if (response?.success && response?.data) {
        // Standard API response format
        allInvitations = Array.isArray(response.data) ? response.data : []
      }
      
      // Debug: Log the raw data to see what we're getting
      console.log('=== PROJECT REQUESTS DEBUG ===')
      console.log('Project ID:', projectId)
      console.log('Owner ID (prop):', propOwnerId)
      console.log('Raw response:', response)
      console.log('All invitations (parsed):', allInvitations)
      console.log('Invitations count:', allInvitations.length)
      console.log('Response structure:', { 
        isArray: Array.isArray(response),
        hasData: !!response.data, 
        isDataArray: Array.isArray(response.data),
        responseKeys: Object.keys(response || {}),
        firstInvitation: allInvitations[0]
      })
      
      // Filter to show only requests (where sender is not the owner)
      // A request is when a student (non-owner) requests to join
      // Logic: 
      // - Request: sender_id = student, receiver_id = project owner (owner receives the request)
      // - Invitation: sender_id = project owner, receiver_id = student (owner sends the invitation)
      // So on the project page (viewed by owner), we want invitations where receiver_id = project owner
      const projectRequests = allInvitations.filter(inv => {
        // Must be pending
        if (inv.status !== 'pending') {
          console.log('Skipping non-pending invitation:', inv.id, inv.status)
          return false
        }
        
        // Get owner_id from project object, or use prop as fallback
        const ownerId = inv.project?.owner_id ?? propOwnerId
        const senderId = inv.sender_id
        const receiverId = inv.receiver_id
        
        // Debug log
        console.log('Checking invitation:', {
          id: inv.id,
          sender_id: senderId,
          receiver_id: receiverId,
          project_owner_id: ownerId,
          has_project: !!inv.project,
          project_keys: inv.project ? Object.keys(inv.project) : null
        })
        
        // Primary method: Check if receiver_id is the project owner
        // If receiver_id = owner_id, then it's a request (student requesting owner)
        // If sender_id = owner_id, then it's an invitation (owner inviting student)
        if (ownerId !== undefined && ownerId !== null && receiverId !== undefined && receiverId !== null) {
          const ownerIdNum = Number(ownerId)
          const receiverIdNum = Number(receiverId)
          
          if (!isNaN(ownerIdNum) && !isNaN(receiverIdNum)) {
            const isRequest = receiverIdNum === ownerIdNum
            console.log(`Invitation ${inv.id}: receiver(${receiverIdNum}) === owner(${ownerIdNum}) = ${isRequest} (isRequest)`)
            return isRequest
          }
          
          // Fallback to string comparison
          const isRequest = String(receiverId) === String(ownerId)
          console.log(`Invitation ${inv.id}: receiver(${receiverId}) === owner(${ownerId}) = ${isRequest} (isRequest)`)
          return isRequest
        }
        
        // Fallback method: If project data is missing, check if sender is not the owner
        // This is less reliable but better than nothing
        if (ownerId !== undefined && ownerId !== null && senderId !== undefined && senderId !== null) {
          const ownerIdNum = Number(ownerId)
          const senderIdNum = Number(senderId)
          
          if (!isNaN(ownerIdNum) && !isNaN(senderIdNum)) {
            const isRequest = senderIdNum !== ownerIdNum
            console.log(`Invitation ${inv.id} (fallback): sender(${senderIdNum}) !== owner(${ownerIdNum}) = ${isRequest}`)
            return isRequest
          }
          
          // Fallback to string comparison
          const isRequest = String(senderId) !== String(ownerId)
          console.log(`Invitation ${inv.id} (fallback): sender(${senderId}) !== owner(${ownerId}) = ${isRequest}`)
          return isRequest
        }
        
        // If we can't determine, skip it
        console.warn('Cannot determine if invitation is a request (missing project or receiver data):', {
          id: inv.id,
          has_owner_id: ownerId !== undefined && ownerId !== null,
          has_receiver_id: receiverId !== undefined && receiverId !== null,
          has_sender_id: senderId !== undefined && senderId !== null
        })
        return false
      })
      
      setRequests(projectRequests)
    } catch (error) {
      console.error('Error loading requests:', error)
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        response: error.response
      })
      setRequests([])
    } finally {
      setLoading(false)
    }
  }

  const handleAcceptClick = (requestId, senderId, senderName) => {
    setConfirmDialog({
      open: true,
      type: 'accept',
      requestId,
      senderId,
      senderName
    })
  }

  const handleRejectClick = (requestId, senderName) => {
    setConfirmDialog({
      open: true,
      type: 'reject',
      requestId,
      senderId: null,
      senderName
    })
  }

  const handleConfirm = async () => {
    const { type, requestId, senderId, senderName } = confirmDialog
    
    setProcessingId(requestId)
    setConfirmDialog({ open: false, type: null, requestId: null, senderId: null, senderName: null })

    try {
      if (type === 'accept') {
        await api.put(`/project-invitations/${requestId}/accept`)
        showSuccess(`${senderName} has been added to the project!`)
        
        // Send system message to chat (if chat exists)
        try {
          await api.post(`/projects/${projectId}/messages`, {
            message: `${senderName} joined the collaboration.`,
            type: 'system'
          })
        } catch (chatError) {
          // Chat might not be implemented yet, ignore
          console.log('Chat message not sent:', chatError)
        }
      } else if (type === 'reject') {
        await api.put(`/project-invitations/${requestId}/reject`)
        showSuccess('Request rejected')
      }
      
      await loadRequests()
      if (onRequestUpdate) onRequestUpdate()
    } catch (error) {
      console.error(`Error ${type === 'accept' ? 'accepting' : 'rejecting'} request:`, error)
      showError(`Failed to ${type === 'accept' ? 'accept' : 'reject'} request`)
    } finally {
      setProcessingId(null)
    }
  }

  const handleCancel = () => {
    setConfirmDialog({ open: false, type: null, requestId: null, senderId: null, senderName: null })
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getRequesterSkills = (requester) => {
    if (!requester?.skills || !Array.isArray(requester.skills)) return []
    return requester.skills.slice(0, 5).map(s => s.skill?.name || s.name || 'Skill')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (requests.length === 0) {
    return (
      <div className="text-center py-12">
        <UserPlus className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          No Pending Requests
        </h3>
        <p className="text-gray-500 dark:text-gray-400 mb-4">
          All join requests have been reviewed.
        </p>
      </div>
    )
  }

  return (
    <>
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-blue-500" />
          Join Requests ({requests.length})
        </h3>
      </div>

      {requests.map((request, idx) => {
        const requester = request.sender || request.sender_user || {}
        const requesterName = requester.full_name || requester.name || 'Unknown User'
        const requesterSkills = getRequesterSkills(requester)
        const isProcessing = processingId === request.id

        return (
          <motion.div
            key={request.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
          >
            <Card className="hover:shadow-md transition-shadow border-l-4 border-l-blue-500">
              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  {/* Requester Avatar */}
                  <div className="relative flex-shrink-0">
                    {requester.profile_picture_url ? (
                      <img
                        src={requester.profile_picture_url}
                        alt={requesterName}
                        className="w-12 h-12 rounded-full object-cover border-2 border-blue-200 dark:border-blue-500/30"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold text-lg border-2 border-blue-200 dark:border-blue-500/30">
                        {requesterName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-blue-500 rounded-full border-2 border-white dark:border-background"></div>
                  </div>

                  {/* Request Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 className="font-semibold text-gray-900 dark:text-white text-lg mb-1">
                          {requesterName}
                        </h4>
                        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                          <Calendar className="w-4 h-4" />
                          <span>Requested {formatDate(request.created_at)}</span>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-yellow-100 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 rounded-full text-xs font-medium border border-yellow-200 dark:border-yellow-500/30">
                        <Clock className="w-3 h-3" />
                        Pending
                      </span>
                    </div>

                    {/* Request Message */}
                    {request.message && (
                      <div className="mb-3 p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-border">
                        <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                          {request.message}
                        </p>
                      </div>
                    )}

                    {/* Requester Skills */}
                    {requesterSkills.length > 0 && (
                      <div className="mb-3">
                        <div className="flex items-center gap-2 mb-2">
                          <Award className="w-4 h-4 text-blue-500" />
                          <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                            Relevant Skills
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {requesterSkills.map((skill, skillIdx) => (
                            <span
                              key={skillIdx}
                              className="px-2 py-1 bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded text-xs font-medium"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-200 dark:border-border">
                      <Button
                        onClick={() => navigate(`/profile/${requester.id || request.sender_id}`)}
                        variant="outline"
                        size="sm"
                        className="flex-1"
                      >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        View Profile
                      </Button>
                      <Button
                        onClick={() => handleRejectClick(request.id, requesterName)}
                        variant="outline"
                        size="sm"
                        disabled={isProcessing}
                        className="border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Reject
                      </Button>
                      <Button
                        onClick={() => handleAcceptClick(request.id, requester.id || request.sender_id, requesterName)}
                        size="sm"
                        disabled={isProcessing}
                        className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white"
                      >
                        {isProcessing ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Processing...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-4 h-4 mr-2" />
                            Accept
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )
      })}
    </div>

    {/* Beautiful Confirmation Dialog */}
    <Dialog open={confirmDialog.open} onOpenChange={handleCancel}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
              className={`p-3 rounded-full ${
                confirmDialog.type === 'accept'
                  ? 'bg-gradient-to-br from-green-500 to-emerald-600'
                  : 'bg-gradient-to-br from-red-500 to-rose-600'
              }`}
            >
              {confirmDialog.type === 'accept' ? (
                <CheckCircle2 className="w-6 h-6 text-white" />
              ) : (
                <XCircle className="w-6 h-6 text-white" />
              )}
            </motion.div>
            <div className="flex-1">
              <DialogTitle className="text-xl font-bold">
                {confirmDialog.type === 'accept' ? 'Accept Request?' : 'Reject Request?'}
              </DialogTitle>
              <DialogDescription className="mt-1">
                {confirmDialog.senderName}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-4">
          <div className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-border">
            {confirmDialog.type === 'accept' ? (
              <>
                <Sparkles className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm text-gray-700 dark:text-gray-300 font-medium mb-1">
                    Accept {confirmDialog.senderName}'s request to join this project?
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    They will be added as a team member and gain access to the collaboration workspace.
                  </p>
                </div>
              </>
            ) : (
              <>
                <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm text-gray-700 dark:text-gray-300 font-medium mb-1">
                    Reject {confirmDialog.senderName}'s request to join this project?
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    This action cannot be undone. The requester will be notified.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={processingId === confirmDialog.requestId}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={processingId === confirmDialog.requestId}
            className={`flex-1 ${
              confirmDialog.type === 'accept'
                ? 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white'
                : 'bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white'
            }`}
          >
            {processingId === confirmDialog.requestId ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Processing...
              </>
            ) : (
              <>
                {confirmDialog.type === 'accept' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Accept Request
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject Request
                  </>
                )}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  )
}

export default ProjectRequestsPanel

