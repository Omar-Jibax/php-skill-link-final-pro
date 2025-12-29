import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Send, User, Award, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { requestToJoinProject } from '@/services/projectService'
import { showSuccess, showError } from '@/lib/toast'

const RequestToJoinModal = ({ open, onClose, project, currentUser, onRequestSubmitted }) => {
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!message.trim()) {
      showError('Please provide a reason for your request')
      return
    }

    if (!project?.owner_id) {
      showError('Unable to send request: Project owner information not available')
      return
    }

    setSubmitting(true)
    try {
      await requestToJoinProject(project.id, project.owner_id, message.trim())
      showSuccess('Request sent successfully! The project owner will be notified.')
      setMessage('')
      onClose()
      if (onRequestSubmitted) {
        onRequestSubmitted()
      }
    } catch (error) {
      console.error('Error sending request:', error)
      const errorMessage = error.message || 'Failed to send request'
      
      // Handle authentication errors
      if (errorMessage.toLowerCase().includes('authentication') || errorMessage.toLowerCase().includes('unauthorized')) {
        showError('Please log in to send a join request')
        onClose()
        // Redirect to login will be handled by the parent component
        return
      }
      
      // Handle validation errors
      if (error.response?.data?.errors) {
        const validationErrors = error.response.data.errors
        const errorText = Object.values(validationErrors).flat().join(', ')
        showError(errorText || errorMessage)
      } else {
        if (errorMessage.toLowerCase().includes('already') || errorMessage.toLowerCase().includes('pending')) {
          showError('You have already sent a request to join this project')
        } else {
          showError(errorMessage)
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  const getTopSkills = () => {
    if (!currentUser?.skills || !Array.isArray(currentUser.skills)) return []
    return currentUser.skills.slice(0, 5).map(s => s.skill?.name || s.name || 'Skill')
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg">
              <User className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1">
              <DialogTitle className="text-xl font-bold">Request to Join Project</DialogTitle>
              <DialogDescription className="mt-1">
                {project?.title || 'This Project'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-lg p-3">
            <p className="text-sm text-gray-700 dark:text-gray-300">
              <Sparkles className="w-4 h-4 inline mr-1 text-blue-500" />
              Tell the project owner why you'd like to collaborate on this project.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Reason for Request <span className="text-red-500">*</span>
            </label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="I have experience in React and backend APIs and would love to contribute to this project. I'm particularly interested in the frontend development aspect..."
              rows={5}
              className="resize-none"
              required
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {message.length} characters
            </p>
          </div>

          {getTopSkills().length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Your Relevant Skills
              </label>
              <div className="flex flex-wrap gap-2">
                {getTopSkills().map((skill, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-500/20 dark:to-purple-500/20 border border-blue-200 dark:border-blue-500/30 rounded-full text-xs font-medium text-blue-700 dark:text-blue-300"
                  >
                    <Award className="w-3 h-3" />
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || !message.trim()}
              className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white"
            >
              {submitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Send Request
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default RequestToJoinModal

