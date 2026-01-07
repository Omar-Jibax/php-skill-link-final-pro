import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Send, User, Award, Sparkles, Heart, TrendingUp, CheckCircle2, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { requestToJoinProject } from '@/services/projectService'
import { showSuccess, showError } from '@/lib/toast'

const RequestToJoinModal = ({ open, onClose, project, currentUser, onRequestSubmitted }) => {
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [charCount, setCharCount] = useState(0)

  useEffect(() => {
    setCharCount(message.length)
  }, [message])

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
        
        // Check if it's a request limit error
        if (errorText.toLowerCase().includes('limit') || errorText.toLowerCase().includes('maximum')) {
          showError('This project has reached the maximum number of allowed requests and is no longer accepting new participants.')
        } else {
          showError(errorText || errorMessage)
        }
      } else {
        if (errorMessage.toLowerCase().includes('limit') || errorMessage.toLowerCase().includes('maximum')) {
          showError('This project has reached the maximum number of allowed requests and is no longer accepting new participants.')
        } else if (errorMessage.toLowerCase().includes('already') || errorMessage.toLowerCase().includes('pending')) {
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
      <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden bg-gradient-to-br from-white via-blue-50/30 to-purple-50/30 dark:from-background dark:via-blue-950/20 dark:to-purple-950/20 border-0 shadow-2xl">
        {/* Decorative Header Background */}
        <div className="relative h-32 bg-gradient-to-br from-emerald-500 via-green-500 to-teal-500 overflow-hidden">
          <div 
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
            }}
          ></div>
          
          {/* Floating Elements */}
          <motion.div
            animate={{
              y: [0, -10, 0],
              rotate: [0, 5, 0],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="absolute top-4 right-8 w-16 h-16 bg-white/20 rounded-full blur-xl"
          />
          <motion.div
            animate={{
              y: [0, 10, 0],
              rotate: [0, -5, 0],
            }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 0.5
            }}
            className="absolute bottom-4 left-8 w-20 h-20 bg-white/15 rounded-full blur-xl"
          />

          <DialogHeader className="relative z-10 px-6 pt-6 pb-4">
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="flex items-center gap-4"
            >
              <motion.div
                whileHover={{ scale: 1.1, rotate: 5 }}
                whileTap={{ scale: 0.95 }}
                className="relative p-4 bg-white/20 backdrop-blur-md rounded-2xl shadow-lg border border-white/30"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-white/30 to-transparent rounded-2xl"></div>
                <User className="w-6 h-6 text-white relative z-10" />
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full border-2 border-white shadow-lg"
                />
              </motion.div>
              <div className="flex-1">
                <DialogTitle className="text-2xl font-bold text-white drop-shadow-lg mb-1">
                  Join This Project
                </DialogTitle>
                <DialogDescription className="text-white/90 text-sm font-medium drop-shadow">
                  {project?.title || 'This Project'}
                </DialogDescription>
              </div>
            </motion.div>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-6 space-y-6">
          {/* Info Card */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="relative bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-blue-950/30 dark:via-indigo-950/30 dark:to-purple-950/30 border border-blue-200/50 dark:border-blue-500/20 rounded-xl p-4 overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-2xl"></div>
            <div className="relative flex items-start gap-3">
              <motion.div
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                className="flex-shrink-0 p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg shadow-md"
              >
                <Sparkles className="w-5 h-5 text-white" />
              </motion.div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1">
                  Make a Great First Impression
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                  Share your passion, relevant experience, and what you can bring to this project. Be specific and authentic!
                </p>
              </div>
            </div>
          </motion.div>

          {/* Message Input */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-2"
          >
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
              <Heart className="w-4 h-4 text-pink-500" />
              Your Message
              <span className="text-red-500 font-bold">*</span>
            </label>
            <div className="relative">
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="I have experience in React and backend APIs and would love to contribute to this project. I'm particularly interested in the frontend development aspect..."
                rows={6}
                className="resize-none border-2 border-gray-200 dark:border-gray-700 focus:border-emerald-500 dark:focus:border-emerald-400 rounded-xl px-4 py-3 text-sm transition-all duration-200 bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm focus:bg-white dark:focus:bg-gray-800 focus:ring-2 focus:ring-emerald-500/20"
                required
              />
              <div className="absolute bottom-3 right-3 flex items-center gap-2">
                <motion.div
                  animate={charCount > 0 ? { scale: [1, 1.1, 1] } : {}}
                  className={`text-xs font-medium px-2 py-1 rounded-md ${
                    charCount === 0
                      ? 'text-gray-400 bg-gray-100 dark:bg-gray-700'
                      : charCount < 50
                      ? 'text-amber-600 bg-amber-50 dark:bg-amber-950/30'
                      : 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30'
                  }`}
                >
                  {charCount} {charCount === 1 ? 'character' : 'characters'}
                </motion.div>
              </div>
            </div>
            {charCount > 0 && charCount < 50 && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1"
              >
                <Zap className="w-3 h-3" />
                Tip: Add more details to make your request stand out!
              </motion.p>
            )}
          </motion.div>

          {/* Skills Section */}
          {getTopSkills().length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="space-y-3"
            >
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
                <TrendingUp className="w-4 h-4 text-blue-500" />
                Your Relevant Skills
              </label>
              <div className="flex flex-wrap gap-2.5">
                {getTopSkills().map((skill, idx) => (
                  <motion.span
                    key={idx}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3 + idx * 0.05 }}
                    whileHover={{ scale: 1.05, y: -2 }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 dark:from-blue-500/20 dark:via-purple-500/20 dark:to-pink-500/20 border border-blue-300/30 dark:border-blue-500/30 rounded-full text-xs font-semibold text-blue-700 dark:text-blue-300 shadow-sm hover:shadow-md transition-all duration-200 backdrop-blur-sm"
                  >
                    <Award className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    {skill}
                  </motion.span>
                ))}
              </div>
            </motion.div>
          )}

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700"
          >
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={submitting}
              className="px-6 py-2.5 border-2 border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500 rounded-xl font-medium transition-all duration-200 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              Cancel
            </Button>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button
                type="submit"
                disabled={submitting || !message.trim()}
                className="px-8 py-2.5 bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500 hover:from-emerald-600 hover:via-green-600 hover:to-teal-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 relative overflow-hidden group"
              >
                <span className="relative z-10 flex items-center gap-2">
                  {submitting ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        className="w-4 h-4 border-2 border-white border-t-transparent rounded-full"
                      />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      Send Request
                    </>
                  )}
                </span>
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0"
                  animate={{
                    x: ['-100%', '100%'],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    repeatDelay: 1,
                  }}
                />
              </Button>
            </motion.div>
          </motion.div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default RequestToJoinModal

