import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  X, 
  Calendar, 
  ChevronDown, 
  User, 
  ArrowLeft,
  Save,
  CheckCircle2,
  Clock,
  Circle,
  Flag,
  Sparkles,
  Users,
  FileText,
  AlertCircle,
  Trash2
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getTask, updateTask, assignTask, deleteTask } from '@/services/taskService'
import { getProjectMembers, getProject } from '@/services/projectService'
import { useAuth } from '@/hooks/useAuth'
import { showSuccess, showError } from '@/lib/toast'
import { useConfirmation } from '@/components/ui/ConfirmationDialog'
import BottomNav from '@/components/layout/BottomNav'

const TaskDetails = () => {
  const { projectId, taskId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [task, setTask] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [showStatusDropdown, setShowStatusDropdown] = useState(false)
  const [showPriorityDropdown, setShowPriorityDropdown] = useState(false)
  const [showAssigneeDropdown, setShowAssigneeDropdown] = useState(false)
  const [projectMembers, setProjectMembers] = useState([])
  const [loadingMembers, setLoadingMembers] = useState(false)
  
  const statusRef = useRef(null)
  const priorityRef = useRef(null)
  const assigneeRef = useRef(null)

  const { register, handleSubmit, setValue, watch } = useForm()
  const { showConfirm, ConfirmationDialog } = useConfirmation()

  const watchedStatus = watch('status')
  const watchedPriority = watch('priority')

  useEffect(() => {
    loadTask()
  }, [taskId])

  // Load project members when projectId is available or when task is loaded
  useEffect(() => {
    const actualProjectId = projectId || task?.project_id || task?.project?.id
    if (actualProjectId && !loading) {
      console.log('Loading members for project:', actualProjectId)
      loadProjectMembers(actualProjectId)
    }
  }, [projectId, task?.project_id, task?.project?.id, loading])

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showStatusDropdown && statusRef.current && !statusRef.current.contains(event.target)) {
        setShowStatusDropdown(false)
      }
      if (showPriorityDropdown && priorityRef.current && !priorityRef.current.contains(event.target)) {
        setShowPriorityDropdown(false)
      }
      if (showAssigneeDropdown && assigneeRef.current && !assigneeRef.current.contains(event.target)) {
        setShowAssigneeDropdown(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showStatusDropdown, showPriorityDropdown, showAssigneeDropdown])

  const loadTask = async () => {
    setLoading(true)
    setError(null)
    try {
      console.log('Loading task with ID:', taskId, 'Project ID:', projectId)
      
      if (!taskId || taskId === 'undefined' || taskId === 'null') {
        throw new Error('Invalid task ID')
      }
      
      const taskData = await getTask(taskId)
      
      // Get project ID from task data if not in URL params
      const actualProjectId = projectId || taskData?.project_id || taskData?.data?.project_id || taskData?.project?.id
      
      // Load project members for assignee dropdown
      if (actualProjectId) {
        loadProjectMembers(actualProjectId)
      }
      
      console.log('Task data received:', taskData)
      
      // Handle response format - backend returns { success: true, data: {...} }
      let task = null
      if (taskData) {
        if (taskData.data && typeof taskData.data === 'object') {
          task = taskData.data
        } else if (taskData.id) {
          task = taskData
        } else if (typeof taskData === 'object' && 'id' in taskData) {
          task = taskData
        }
      }
      
      if (!task || !task.id) {
        console.error('Task data is invalid:', { taskData, task })
        throw new Error('Task not found or invalid task data')
      }
      
      console.log('Task loaded successfully:', task)
      
      setTask(task)
      
      // Normalize status
      const normalizeStatus = (status) => {
        if (!status) return 'todo'
        const normalized = String(status).toLowerCase().trim()
        if (normalized === 'todo' || normalized === 'to do' || normalized === 'to_do') return 'todo'
        if (normalized === 'in_progress' || normalized === 'inprogress' || normalized === 'in progress') return 'in_progress'
        if (normalized === 'done' || normalized === 'completed' || normalized === 'complete') return 'done'
        return normalized
      }
      
      // Helper function to safely convert date to YYYY-MM-DD format
      const formatDateForInput = (dateValue) => {
        if (!dateValue) return ''
        
        try {
          const date = new Date(dateValue)
          // Check if date is valid
          if (isNaN(date.getTime())) {
            console.warn('Invalid date value:', dateValue)
            return ''
          }
          return date.toISOString().split('T')[0]
        } catch (error) {
          console.warn('Error formatting date:', dateValue, error)
          return ''
        }
      }
      
      // Set form values
      setValue('title', task.title || '')
      setValue('description', task.description || '')
      setValue('status', normalizeStatus(task.status))
      setValue('priority', (task.priority || 'medium').toLowerCase())
      setValue('start_date', formatDateForInput(task.start_date))
      setValue('due_date', formatDateForInput(task.due_date))
    } catch (error) {
      console.error('Error loading task:', error)
      setError(error.message || 'Failed to load task. Please try again.')
      showError(error.message || 'Task not found')
    } finally {
      setLoading(false)
    }
  }

  const onSubmit = async (data) => {
    // Show confirmation before updating
    const confirmed = await showConfirm({
      title: 'Update Task?',
      message: `Are you sure you want to update this task? All changes will be saved and applied immediately.`,
      confirmText: 'Update Task',
      cancelText: 'Cancel',
      type: 'info'
    })

    if (!confirmed) {
      return
    }

    setSaving(true)
    try {
      await updateTask(taskId, data)
      await loadTask()
      showSuccess('Task updated successfully!')
    } catch (error) {
      console.error('Error updating task:', error)
      showError(error.message || 'Failed to update task')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    // Show confirmation before deleting
    const confirmed = await showConfirm({
      title: 'Delete Task?',
      message: `Are you sure you want to delete "${task?.title || 'this task'}"? This action cannot be undone and will permanently remove the task and all its associated data.`,
      confirmText: 'Delete Task',
      cancelText: 'Cancel',
      type: 'danger'
    })

    if (!confirmed) {
      return
    }

    setSaving(true)
    try {
      await deleteTask(taskId)
      showSuccess('Task deleted successfully!')
      navigate(`/projects/${projectId}/tasks`)
    } catch (error) {
      console.error('Error deleting task:', error)
      showError(error.message || 'Failed to delete task')
    } finally {
      setSaving(false)
    }
  }

  const loadProjectMembers = async (projectIdToLoad = null) => {
    const actualProjectId = projectIdToLoad || projectId || task?.project_id || task?.project?.id
    
    if (!actualProjectId) {
      console.warn('No project ID available to load members')
      return
    }
    
    setLoadingMembers(true)
    try {
      console.log('Loading project members for project:', actualProjectId)
      const membersResponse = await getProjectMembers(actualProjectId)
      console.log('Project members response:', membersResponse)
      
      // Handle different response formats
      let members = []
      if (Array.isArray(membersResponse)) {
        members = membersResponse
      } else if (membersResponse?.data && Array.isArray(membersResponse.data)) {
        members = membersResponse.data
      } else if (membersResponse?.members && Array.isArray(membersResponse.members)) {
        members = membersResponse.members
      }
      
      console.log('Parsed project members:', members)
      console.log('Members count:', members.length)
      
      // Fetch project to get owner information
      try {
        const projectData = await getProject(actualProjectId)
        const projectOwnerId = projectData?.owner_id || projectData?.owner?.id
        
        // Check if owner is already in members list
        const ownerInMembers = members.some(m => {
          const memberUserId = m.user?.id || m.user_id || m.id
          return memberUserId === projectOwnerId || parseInt(memberUserId) === parseInt(projectOwnerId)
        })
        
        // If owner is not in members, add them
        if (projectOwnerId && !ownerInMembers && projectData?.owner) {
          const owner = projectData.owner
          members.unshift({
            id: `owner_${projectOwnerId}`,
            project_id: actualProjectId,
            user_id: projectOwnerId,
            user: {
              id: owner.id || projectOwnerId,
              full_name: owner.full_name || owner.name,
              profile_photo: owner.profile_photo || owner.profile_picture_url,
              email: owner.email
            },
            role: 'Owner'
          })
          console.log('Added project owner to members list')
        }
      } catch (projectError) {
        console.warn('Could not fetch project to get owner:', projectError)
      }
      
      // Ensure each member has the correct structure
      const formattedMembers = members.map(member => {
        // Handle different member structures
        if (member.user) {
          return member
        } else if (member.user_id || member.id) {
          // If member is a user object itself
          return {
            user_id: member.id || member.user_id,
            user: member,
            role: member.role || 'Member'
          }
        }
        return member
      }).filter(member => {
        // Filter out members without valid user data
        const hasUser = member.user || (member.user_id && member.id)
        if (!hasUser) {
          console.warn('Filtering out invalid member:', member)
        }
        return hasUser
      })
      
      console.log('Formatted members:', formattedMembers)
      console.log('Final members count:', formattedMembers.length)
      setProjectMembers(formattedMembers)
    } catch (error) {
      console.error('Error loading project members:', error)
      console.error('Error details:', error.response?.data || error.message)
      setProjectMembers([])
      showError('Failed to load project members')
    } finally {
      setLoadingMembers(false)
    }
  }

  const handleAssigneeChange = async (assigneeIds) => {
    try {
      await assignTask(taskId, assigneeIds)
      await loadTask()
      showSuccess('Assignee updated successfully!')
      setShowAssigneeDropdown(false)
    } catch (error) {
      console.error('Error updating assignee:', error)
      showError(error.message || 'Failed to update assignee')
    }
  }

  const statusOptions = [
    { value: 'todo', label: 'To Do', icon: Circle, color: 'bg-slate-500', lightColor: 'bg-slate-50 dark:bg-slate-900/50', textColor: 'text-slate-700 dark:text-slate-300' },
    { value: 'in_progress', label: 'In Progress', icon: Clock, color: 'bg-blue-500', lightColor: 'bg-blue-50 dark:bg-blue-900/50', textColor: 'text-blue-700 dark:text-blue-300' },
    { value: 'done', label: 'Done', icon: CheckCircle2, color: 'bg-emerald-500', lightColor: 'bg-emerald-50 dark:bg-emerald-900/50', textColor: 'text-emerald-700 dark:text-emerald-300' }
  ]

  const priorityOptions = [
    { value: 'low', label: 'Low', color: 'bg-emerald-500', lightColor: 'bg-emerald-50 dark:bg-emerald-900/50', textColor: 'text-emerald-700 dark:text-emerald-300' },
    { value: 'medium', label: 'Medium', color: 'bg-amber-500', lightColor: 'bg-amber-50 dark:bg-amber-900/50', textColor: 'text-amber-700 dark:text-amber-300' },
    { value: 'high', label: 'High', color: 'bg-red-500', lightColor: 'bg-red-50 dark:bg-red-900/50', textColor: 'text-red-700 dark:text-red-300' }
  ]

  const getStatusConfig = (status) => {
    return statusOptions.find(s => s.value === status) || statusOptions[0]
  }

  const getPriorityConfig = (priority) => {
    return priorityOptions.find(p => p.value === priority) || priorityOptions[1]
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center pb-20 md:pb-0">
        <div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"
          />
          <p className="text-gray-600 dark:text-gray-300 font-medium">Loading task details...</p>
        </div>
      </div>
    )
  }

  if (error || !task) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 pb-20 md:pb-0">
        <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-gray-200 dark:border-slate-700 shadow-sm">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Task Details</h1>
              <div className="w-10" />
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center text-center max-w-md mx-auto"
          >
            <div className="w-20 h-20 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-6">
              <AlertCircle className="w-10 h-10 text-red-600 dark:text-red-400" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Task Not Found</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8">
              {error || 'The task you are looking for does not exist or has been deleted.'}
            </p>
            <div className="flex gap-4">
              <Button
                variant="outline"
                onClick={() => navigate(-1)}
                className="border-gray-300 dark:border-slate-700"
              >
                Go Back
              </Button>
              <Button
                onClick={() => navigate(`/projects/${projectId}/tasks`)}
                className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white"
              >
                View All Tasks
              </Button>
            </div>
          </motion.div>
        </main>
        <BottomNav />
      </div>
    )
  }

  const currentStatus = getStatusConfig(watchedStatus || task.status)
  const currentPriority = getPriorityConfig(watchedPriority || task.priority)
  const StatusIcon = currentStatus.icon

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 pb-20 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-gray-200 dark:border-slate-700 shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h1 className="text-lg font-bold text-gray-900 dark:text-white">Task Details</h1>
            </div>
            <div className="flex items-center gap-3">
              <Button
                onClick={handleDelete}
                disabled={saving}
                variant="outline"
                className="border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:border-red-400 dark:hover:border-red-600 transition-all"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>
              <Button
                onClick={handleSubmit(onSubmit)}
                disabled={saving}
                className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl transition-all"
              >
                <Save className="w-4 h-4 mr-2" />
                {saving ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 max-w-4xl">
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-6"
        >
          {/* Main Task Card */}
          <Card className="border-0 shadow-xl bg-white dark:bg-slate-800/90 backdrop-blur-sm overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 text-white pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white/20 rounded-xl backdrop-blur-sm">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <CardTitle className="text-2xl font-bold mb-1">Task Information</CardTitle>
                  <p className="text-sm text-white/90">Manage your task details and settings</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Task Title */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Task Title
                </label>
                <Input
                  {...register('title')}
                  className="h-12 bg-gray-50 dark:bg-slate-900/50 border-2 border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all rounded-xl"
                  placeholder="Enter task title..."
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Description
                </label>
                <Textarea
                  {...register('description')}
                  className="min-h-[140px] bg-gray-50 dark:bg-slate-900/50 border-2 border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all rounded-xl resize-none"
                  placeholder="Describe the task details..."
                />
              </div>

              {/* Status and Priority */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Status */}
                <div className="relative" ref={statusRef}>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Status
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowStatusDropdown(!showStatusDropdown)
                      setShowPriorityDropdown(false)
                      setShowAssigneeDropdown(false)
                    }}
                    className={`w-full h-12 bg-white dark:bg-slate-900 border-2 ${currentStatus.lightColor} border-${currentStatus.color.replace('bg-', '')} rounded-xl px-4 text-left flex items-center justify-between hover:shadow-lg transition-all group`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 ${currentStatus.color} rounded-lg shadow-md`}>
                        <StatusIcon className="w-4 h-4 text-white" />
                      </div>
                      <span className={`font-semibold ${currentStatus.textColor}`}>{currentStatus.label}</span>
                    </div>
                    <ChevronDown className={`w-5 h-5 ${currentStatus.textColor} transition-transform ${showStatusDropdown ? 'rotate-180' : ''}`} />
                  </button>
                  <AnimatePresence>
                    {showStatusDropdown && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute z-50 w-full mt-2 bg-white dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden"
                      >
                        {statusOptions.map((status) => {
                          const Icon = status.icon
                          return (
                            <button
                              key={status.value}
                              type="button"
                              onClick={() => {
                                setValue('status', status.value)
                                setShowStatusDropdown(false)
                              }}
                              className={`w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors ${
                                watchedStatus === status.value ? status.lightColor : ''
                              }`}
                            >
                              <div className={`p-1.5 ${status.color} rounded-lg`}>
                                <Icon className="w-4 h-4 text-white" />
                              </div>
                              <span className={`font-medium ${status.textColor}`}>{status.label}</span>
                              {watchedStatus === status.value && (
                                <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 ml-auto" />
                              )}
                            </button>
                          )
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Priority */}
                <div className="relative" ref={priorityRef}>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                    <Flag className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Priority
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPriorityDropdown(!showPriorityDropdown)
                      setShowStatusDropdown(false)
                      setShowAssigneeDropdown(false)
                    }}
                    className={`w-full h-12 bg-white dark:bg-slate-900 border-2 ${currentPriority.lightColor} border-${currentPriority.color.replace('bg-', '')} rounded-xl px-4 text-left flex items-center justify-between hover:shadow-lg transition-all`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 ${currentPriority.color} rounded-lg shadow-md`}>
                        <Flag className="w-4 h-4 text-white" />
                      </div>
                      <span className={`font-semibold ${currentPriority.textColor}`}>{currentPriority.label}</span>
                    </div>
                    <ChevronDown className={`w-5 h-5 ${currentPriority.textColor} transition-transform ${showPriorityDropdown ? 'rotate-180' : ''}`} />
                  </button>
                  <AnimatePresence>
                    {showPriorityDropdown && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute z-50 w-full mt-2 bg-white dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden"
                      >
                        {priorityOptions.map((priority) => (
                          <button
                            key={priority.value}
                            type="button"
                            onClick={() => {
                              setValue('priority', priority.value)
                              setShowPriorityDropdown(false)
                            }}
                            className={`w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors ${
                              watchedPriority === priority.value ? priority.lightColor : ''
                            }`}
                          >
                            <div className={`p-1.5 ${priority.color} rounded-lg`}>
                              <Flag className="w-4 h-4 text-white" />
                            </div>
                            <span className={`font-medium ${priority.textColor}`}>{priority.label}</span>
                            {watchedPriority === priority.value && (
                              <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 ml-auto" />
                            )}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Start Date
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                    <Input
                      type="date"
                      {...register('start_date')}
                      className="h-12 pl-12 bg-gray-50 dark:bg-slate-900/50 border-2 border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all rounded-xl"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Due Date
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                    <Input
                      type="date"
                      {...register('due_date')}
                      className="h-12 pl-12 bg-gray-50 dark:bg-slate-900/50 border-2 border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all rounded-xl"
                    />
                  </div>
                </div>
              </div>

              {/* Assignee */}
              <div className="relative" ref={assigneeRef}>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Assignee
                </label>
                <button
                  type="button"
                  onClick={() => {
                    console.log('Assignee dropdown clicked. Current members:', projectMembers.length, projectMembers)
                    setShowAssigneeDropdown(!showAssigneeDropdown)
                    setShowStatusDropdown(false)
                    setShowPriorityDropdown(false)
                    // Reload members if dropdown is empty (in case of error)
                    if (!showAssigneeDropdown && projectMembers.length === 0 && !loadingMembers) {
                      console.log('Reloading project members...')
                      loadProjectMembers()
                    }
                  }}
                  className="w-full h-12 bg-white dark:bg-slate-900 border-2 border-gray-200 dark:border-slate-700 rounded-xl px-4 text-left flex items-center justify-between hover:border-blue-500 hover:shadow-lg transition-all"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {task.assignees && task.assignees.length > 0 && task.assignees[0]?.user?.profile_photo ? (
                      <img
                        src={task.assignees[0].user.profile_photo}
                        alt={task.assignees[0].user.full_name}
                        className="w-10 h-10 rounded-full object-cover border-2 border-blue-500/30 flex-shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0 border-2 border-blue-500/30">
                        <User className="w-5 h-5 text-white" />
                      </div>
                    )}
                    <span className="font-medium text-gray-900 dark:text-white truncate">
                      {task.assignees && task.assignees.length > 0 
                        ? task.assignees.map(a => a.user?.full_name || 'Unknown').join(', ')
                        : 'Unassigned'}
                    </span>
                  </div>
                  <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform flex-shrink-0 ${showAssigneeDropdown ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {showAssigneeDropdown && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute z-50 w-full mt-2 bg-white dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden"
                    >
                      <div 
                        className="max-h-[60vh] overflow-y-auto overscroll-contain custom-scrollbar pb-2"
                        style={{ 
                          scrollBehavior: 'smooth',
                          minHeight: '200px'
                        }}
                      >
                        {/* Unassigned Option */}
                        <button
                          type="button"
                          onClick={() => {
                            handleAssigneeChange([])
                          }}
                          className="w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors border-b border-gray-200 dark:border-slate-700"
                        >
                          <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-slate-700 flex items-center justify-center flex-shrink-0">
                            <User className="w-5 h-5 text-gray-400" />
                          </div>
                          <span className="font-medium text-gray-900 dark:text-white">Unassigned</span>
                        </button>
                      {loadingMembers ? (
                        <div className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                          <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                          <p className="text-sm">Loading members...</p>
                        </div>
                      ) : projectMembers.length > 0 ? (
                        projectMembers.map((member, index) => {
                          // Handle different member structures
                          const memberUser = member.user || member
                          const memberId = memberUser?.id || member.user_id || member.id
                          const memberName = memberUser?.full_name || memberUser?.name || member.full_name || member.name || 'Unknown User'
                          const memberPhoto = memberUser?.profile_photo || memberUser?.profile_picture_url || member.profile_photo
                          
                          if (!memberId) {
                            console.warn('Member without ID:', member)
                            return null
                          }
                          
                          // Check if this member is assigned to the task
                          const isAssigned = task.assignees?.some(a => {
                            const assigneeId = a.user?.id || a.user_id || a.id
                            return assigneeId === memberId || assigneeId === parseInt(memberId)
                          })
                          
                          return (
                            <button
                              key={memberId || `member-${index}`}
                              type="button"
                              onClick={() => {
                                const currentAssigneeIds = task.assignees?.map(a => {
                                  return a.user?.id || a.user_id || a.id
                                }).filter(Boolean) || []
                                
                                let newAssigneeIds
                                if (isAssigned) {
                                  // Remove assignee
                                  newAssigneeIds = currentAssigneeIds.filter(id => 
                                    id !== memberId && parseInt(id) !== parseInt(memberId)
                                  )
                                } else {
                                  // Add assignee
                                  newAssigneeIds = [...currentAssigneeIds, parseInt(memberId)]
                                }
                                console.log('Updating assignees:', { currentAssigneeIds, newAssigneeIds, memberId })
                                handleAssigneeChange(newAssigneeIds)
                              }}
                              className={`w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors ${
                                isAssigned ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                              }`}
                            >
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0 border-2 border-blue-500/30 overflow-hidden">
                                {memberPhoto ? (
                                  <img
                                    src={memberPhoto}
                                    alt={memberName}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      e.target.style.display = 'none'
                                      e.target.nextElementSibling.style.display = 'flex'
                                    }}
                                  />
                                ) : null}
                                <span className="text-white text-sm font-semibold" style={{ display: memberPhoto ? 'none' : 'flex' }}>
                                  {memberName.charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <span className="flex-1 font-medium text-gray-900 dark:text-white truncate">{memberName}</span>
                              {member.role && (
                                <span className="text-xs text-gray-500 dark:text-gray-400 px-2 py-0.5 bg-gray-100 dark:bg-slate-700 rounded">
                                  {member.role}
                                </span>
                              )}
                              {isAssigned && (
                                <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                              )}
                            </button>
                          )
                        }).filter(Boolean)
                      ) : (
                        <div className="px-4 py-8 text-center text-gray-500 dark:text-gray-400 text-sm">
                          <Users className="w-8 h-8 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
                          <p className="font-medium">No members available</p>
                          <p className="text-xs mt-1 text-gray-400 dark:text-gray-500">
                            {projectId || task?.project_id 
                              ? 'Project members will appear here once loaded'
                              : 'Project ID not available'}
                          </p>
                          {projectId || task?.project_id ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                const actualProjectId = projectId || task?.project_id || task?.project?.id
                                if (actualProjectId) {
                                  loadProjectMembers(actualProjectId)
                                }
                              }}
                              className="mt-3 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
                            >
                              Retry Loading Members
                            </Button>
                          ) : null}
                        </div>
                      )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </CardContent>
          </Card>

          {/* Activity Card */}
          <Card className="border-0 shadow-lg bg-white dark:bg-slate-800/90 backdrop-blur-sm">
            <CardHeader className="border-b border-gray-200 dark:border-slate-700">
              <CardTitle className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                  <span>
                    Created by <span className="font-semibold text-gray-900 dark:text-white">{task.created_by_user?.full_name || task.created_by?.full_name || 'Unknown'}</span> on{' '}
                    {task.created_at ? new Date(task.created_at).toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    }) : 'N/A'}
                  </span>
                </div>
                {task.updated_at && (
                  <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                    <div className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>
                      Last updated {new Date(task.updated_at).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.form>
      </main>

      <BottomNav />
      <ConfirmationDialog />
    </div>
  )
}

export default TaskDetails
