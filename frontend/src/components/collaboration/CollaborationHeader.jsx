import { Bell, CheckCircle2, Clock, Circle, Users, XCircle, ArrowLeft, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import NotificationBell from '@/components/notifications/NotificationBell'
import { useNavigate, useParams } from 'react-router-dom'
import { useState } from 'react'
import { requestToJoinProject } from '@/services/projectService'
import { showSuccess, showError } from '@/lib/toast'
import { useAuth } from '@/hooks/useAuth'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'

const CollaborationHeader = ({ project, currentUserRole, isOwner, isViewer, projectId, onRefresh }) => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [showRequestModal, setShowRequestModal] = useState(false)
  const [requestMessage, setRequestMessage] = useState('I would like to join this project')
  const [requesting, setRequesting] = useState(false)
  const getStatusBadge = (status) => {
    const statusMap = {
      'ongoing': { 
        label: 'Active', 
        icon: Circle, 
        className: 'bg-green-500/20 text-green-600 dark:text-green-400 border-green-500/30' 
      },
      'pending': { 
        label: 'Pending', 
        icon: Clock, 
        className: 'bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 border-yellow-500/30' 
      },
      'completed': { 
        label: 'Completed', 
        icon: CheckCircle2, 
        className: 'bg-blue-500/20 text-blue-600 dark:text-blue-400 border-blue-500/30' 
      },
      'cancelled': { 
        label: 'Cancelled', 
        icon: XCircle, 
        className: 'bg-red-500/20 text-red-600 dark:text-red-400 border-red-500/30' 
      }
    }
    
    const statusInfo = statusMap[status] || statusMap['ongoing']
    const Icon = statusInfo.icon
    
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${statusInfo.className}`}>
        <Icon className="w-3 h-3" />
        {statusInfo.label}
      </span>
    )
  }

  const getRoleBadge = (role) => {
    const roleMap = {
      'Owner': 'bg-purple-500/20 text-purple-600 dark:text-purple-400 border-purple-500/30',
      'Mentor': 'bg-blue-500/20 text-blue-600 dark:text-blue-400 border-blue-500/30',
      'Member': 'bg-gray-500/20 text-gray-600 dark:text-gray-400 border-gray-500/30'
    }
    
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${roleMap[role] || roleMap['Member']}`}>
        <Users className="w-3 h-3" />
        {role}
      </span>
    )
  }

  const handleRequestToJoin = async () => {
    if (!project?.owner_id) {
      showError('Unable to send join request')
      return
    }

    setRequesting(true)
    try {
      await requestToJoinProject(projectId, project.owner_id, requestMessage)
      showSuccess('Join request sent successfully!')
      setShowRequestModal(false)
      setRequestMessage('I would like to join this project')
      if (onRefresh) {
        onRefresh()
      }
    } catch (error) {
      console.error('Error sending join request:', error)
      showError(error.response?.data?.message || 'Failed to send join request')
    } finally {
      setRequesting(false)
    }
  }

  return (
    <header className="sticky top-0 z-40 bg-white/80 dark:bg-background/80 backdrop-blur-lg border-b border-gray-200 dark:border-border shadow-sm">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(`/projects/${projectId}`)}
              className="flex-shrink-0 hover:bg-gray-100 dark:hover:bg-gray-800"
              title="Back to project"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-bold text-gray-900 dark:text-white truncate">
                {project?.title || 'Collaboration Workspace'}
              </h1>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                {getStatusBadge(project?.status || 'ongoing')}
                {/* Only show role badge if user is a member or owner */}
                {!isViewer && getRoleBadge(currentUserRole)}
                {isViewer && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border bg-gray-500/20 text-gray-600 dark:text-gray-400 border-gray-500/30">
                    <Users className="w-3 h-3" />
                    Viewer
                  </span>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Request to Join button - Only for viewers */}
            {isViewer && (
              <Button
                onClick={() => setShowRequestModal(true)}
                className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Request to Join
              </Button>
            )}
            <NotificationBell className="relative" />
          </div>
        </div>
      </div>

      {/* Request to Join Modal */}
      <Dialog open={showRequestModal} onOpenChange={setShowRequestModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request to Join Project</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Send a message to the project owner requesting to join this project.
            </p>
            <Textarea
              placeholder="Your message to the project owner..."
              value={requestMessage}
              onChange={(e) => setRequestMessage(e.target.value)}
              rows={4}
              className="resize-none"
            />
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setShowRequestModal(false)
                setRequestMessage('I would like to join this project')
              }}
              disabled={requesting}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleRequestToJoin}
              disabled={requesting || !requestMessage.trim()}
              className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white"
            >
              {requesting ? 'Sending...' : 'Send Request'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </header>
  )
}

export default CollaborationHeader

