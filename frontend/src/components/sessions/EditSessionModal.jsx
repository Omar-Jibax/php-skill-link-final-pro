import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Calendar, Clock, Video, MapPin, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { updateSession } from '@/services/sessionService'
import { showSuccess, showError, showWarning } from '@/lib/toast'

const EditSessionModal = ({ session, mentees, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    mentee_id: '',
    start_time: '',
    end_time: '',
    meeting_platform: 'zoom',
    meeting_link: '',
    location: '',
    notes: '',
    status: 'scheduled'
  })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (session) {
      // Format datetime for input fields (YYYY-MM-DDTHH:mm)
      // datetime-local input expects local time without timezone
      // CRITICAL: We must match what's displayed using toLocaleTimeString()
      // The backend may return times in different formats (with/without timezone)
      // So we need to ensure consistent interpretation
      const formatDateTime = (dateString) => {
        if (!dateString) return ''
        
        // Parse the date string - JavaScript will handle timezone conversion
        // If string has 'Z' or timezone offset, it's treated as UTC and converted to local
        // If string has no timezone (MySQL DATETIME), it's treated as local time
        const date = new Date(dateString)
        
        // Check if date is valid
        if (isNaN(date.getTime())) {
          console.error('Invalid date string:', dateString)
          return ''
        }
        
        // IMPORTANT: Use the same Date object that toLocaleTimeString() uses
        // This ensures the edit form shows the exact same time as the display
        // Extract local time components (getHours/getMinutes return local time)
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')
        const hours = String(date.getHours()).padStart(2, '0')
        const minutes = String(date.getMinutes()).padStart(2, '0')
        
        return `${year}-${month}-${day}T${hours}:${minutes}`
      }

      setFormData({
        title: session.title || '',
        description: session.description || '',
        mentee_id: session.mentee_id || '',
        start_time: formatDateTime(session.start_time),
        end_time: formatDateTime(session.end_time),
        meeting_platform: session.meeting_platform || 'zoom',
        meeting_link: session.meeting_link || '',
        location: session.location || '',
        notes: session.notes || '',
        status: session.status || 'scheduled'
      })
    }
  }, [session])

  // Convert datetime-local format (YYYY-MM-DDTHH:mm) to MySQL DATETIME format (YYYY-MM-DD HH:mm:ss)
  // This preserves the local time without timezone conversion
  const formatDateTimeForBackend = (datetimeLocal) => {
    if (!datetimeLocal) return ''
    // datetime-local format: "2026-01-07T21:50"
    // MySQL DATETIME format: "2026-01-07 21:50:00"
    return datetimeLocal.replace('T', ' ') + ':00'
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.title || !formData.start_time || !formData.end_time) {
      showWarning('Please fill in all required fields')
      return
    }

    // Parse as local time for validation
    const startTime = new Date(formData.start_time)
    const endTime = new Date(formData.end_time)

    if (endTime <= startTime) {
      showWarning('End time must be after start time')
      return
    }

    setLoading(true)
    try {
      const sessionData = {
        ...formData,
        mentee_id: formData.mentee_id || null,
        // Format as MySQL DATETIME (local time, no timezone conversion)
        start_time: formatDateTimeForBackend(formData.start_time),
        end_time: formatDateTimeForBackend(formData.end_time),
      }

      await updateSession(session.id, sessionData)
      showSuccess('Session updated successfully!')
      onSuccess()
    } catch (error) {
      console.error('Error updating session:', error)
      showError(error.message || 'Failed to update session')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  // Get minimum datetime for end_time (start_time + 15 minutes)
  const getMinEndDateTime = () => {
    if (!formData.start_time) return ''
    const start = new Date(formData.start_time)
    start.setMinutes(start.getMinutes() + 15)
    const year = start.getFullYear()
    const month = String(start.getMonth() + 1).padStart(2, '0')
    const day = String(start.getDate()).padStart(2, '0')
    const hours = String(start.getHours()).padStart(2, '0')
    const minutes = String(start.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day}T${hours}:${minutes}`
  }

  if (!session) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        >
          <Card className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 shadow-2xl">
            <CardHeader className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700">
              <CardTitle className="text-xl font-bold text-slate-900 dark:text-white">
                Edit Session
              </CardTitle>
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </Button>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Title */}
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Session Title <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={formData.title}
                    onChange={(e) => handleChange('title', e.target.value)}
                    placeholder="e.g., JavaScript Fundamentals Session"
                    required
                    className="bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Description
                  </label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => handleChange('description', e.target.value)}
                    placeholder="What will this session cover?"
                    rows={3}
                    className="bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600"
                  />
                </div>

                {/* Mentee Selection */}
                {mentees.length > 0 && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                      Assign to Mentee (Optional)
                    </label>
                    <select
                      value={formData.mentee_id}
                      onChange={(e) => handleChange('mentee_id', e.target.value)}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-md text-slate-900 dark:text-white"
                    >
                      <option value="">Select a mentee (optional)</option>
                      {mentees.map((mentee) => {
                        const menteeUser = mentee.user || mentee.sender || mentee.receiver
                        const menteeId = menteeUser?.id || mentee.user_id
                        const menteeName = menteeUser?.full_name || menteeUser?.email || 'Unknown'
                        return (
                          <option key={mentee.id} value={menteeId}>
                            {menteeName}
                          </option>
                        )
                      })}
                    </select>
                  </div>
                )}

                {/* Date and Time */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                      <Calendar className="w-4 h-4 inline mr-1" />
                      Start Time <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Calendar
                        className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 cursor-pointer hover:text-slate-600 dark:hover:text-slate-300 transition-colors z-10"
                        onClick={(e) => {
                          e.preventDefault()
                          const input = e.currentTarget.nextElementSibling
                          if (input && input.showPicker) {
                            input.showPicker()
                          } else {
                            input?.focus()
                            input?.click()
                          }
                        }}
                      />
                      <Input
                        type="datetime-local"
                        value={formData.start_time}
                        onChange={(e) => handleChange('start_time', e.target.value)}
                        required
                        className="bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600 pl-10 cursor-pointer"
                        onClick={(e) => {
                          if (e.target.showPicker) {
                            e.target.showPicker()
                          }
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                      <Clock className="w-4 h-4 inline mr-1" />
                      End Time <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Clock
                        className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 cursor-pointer hover:text-slate-600 dark:hover:text-slate-300 transition-colors z-10"
                        onClick={(e) => {
                          e.preventDefault()
                          const input = e.currentTarget.nextElementSibling
                          if (input && input.showPicker) {
                            input.showPicker()
                          } else {
                            input?.focus()
                            input?.click()
                          }
                        }}
                      />
                      <Input
                        type="datetime-local"
                        value={formData.end_time}
                        onChange={(e) => handleChange('end_time', e.target.value)}
                        min={getMinEndDateTime()}
                        required
                        className="bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600 pl-10 cursor-pointer"
                        onClick={(e) => {
                          if (e.target.showPicker) {
                            e.target.showPicker()
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Status */}
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => handleChange('status', e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-md text-slate-900 dark:text-white"
                  >
                    <option value="scheduled">Scheduled</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                {/* Meeting Platform */}
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    <Video className="w-4 h-4 inline mr-1" />
                    Meeting Platform
                  </label>
                  <select
                    value={formData.meeting_platform}
                    onChange={(e) => handleChange('meeting_platform', e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-md text-slate-900 dark:text-white"
                  >
                    <option value="zoom">Zoom</option>
                    <option value="google-meet">Google Meet</option>
                    <option value="microsoft-teams">Microsoft Teams</option>
                    <option value="in-person">In Person</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                {/* Meeting Link */}
                {formData.meeting_platform !== 'in-person' && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                      Meeting Link (Optional)
                    </label>
                    <Input
                      type="url"
                      value={formData.meeting_link}
                      onChange={(e) => handleChange('meeting_link', e.target.value)}
                      placeholder="https://zoom.us/j/..."
                      className="bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600"
                    />
                  </div>
                )}

                {/* Location */}
                {formData.meeting_platform === 'in-person' && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                      <MapPin className="w-4 h-4 inline mr-1" />
                      Location
                    </label>
                    <Input
                      value={formData.location}
                      onChange={(e) => handleChange('location', e.target.value)}
                      placeholder="e.g., Room 101, Building A"
                      className="bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600"
                    />
                  </div>
                )}

                {/* Notes */}
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    <FileText className="w-4 h-4 inline mr-1" />
                    Notes (Optional)
                  </label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => handleChange('notes', e.target.value)}
                    placeholder="Additional notes or agenda items..."
                    rows={3}
                    className="bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600"
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    className="flex-1 border-slate-300 dark:border-slate-600"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                  >
                    {loading ? 'Updating...' : 'Update Session'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

export default EditSessionModal
























