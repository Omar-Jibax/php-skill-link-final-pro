import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { X, Calendar, ChevronDown, User } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { getTask, updateTask, assignTask } from '@/services/taskService'
import { getProjectMembers } from '@/services/projectService'
import { useAuth } from '@/hooks/useAuth'
import { showSuccess, showError } from '@/lib/toast'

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

  const { register, handleSubmit, setValue, watch } = useForm()

  useEffect(() => {
    loadTask()
  }, [taskId])

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showStatusDropdown || showPriorityDropdown || showAssigneeDropdown) {
        const target = event.target
        if (!target.closest('.dropdown-container')) {
          setShowStatusDropdown(false)
          setShowPriorityDropdown(false)
          setShowAssigneeDropdown(false)
        }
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
      
      // Load project members for assignee dropdown
      if (projectId) {
        loadProjectMembers()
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
      
      // Set form values
      setValue('title', task.title || '')
      setValue('description', task.description || '')
      setValue('status', task.status || 'todo')
      setValue('priority', task.priority || 'medium')
      setValue('start_date', task.start_date ? new Date(task.start_date).toISOString().split('T')[0] : '')
      setValue('due_date', task.due_date ? new Date(task.due_date).toISOString().split('T')[0] : '')
    } catch (error) {
      console.error('Error loading task:', error)
      setError(error.message || 'Failed to load task. Please try again.')
      showError(error.message || 'Task not found')
    } finally {
      setLoading(false)
    }
  }

  const onSubmit = async (data) => {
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

  const loadProjectMembers = async () => {
    setLoadingMembers(true)
    try {
      const members = await getProjectMembers(projectId)
      setProjectMembers(Array.isArray(members?.data) ? members.data : (Array.isArray(members) ? members : []))
    } catch (error) {
      console.error('Error loading project members:', error)
      setProjectMembers([])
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

  const statusOptions = ['To Do', 'In Progress', 'Done']
  const priorityOptions = ['Low', 'Medium', 'High']

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-white">Loading task...</div>
      </div>
    )
  }

  if (error || !task) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="text-white"
              >
                <X className="w-5 h-5" />
              </Button>
              <h1 className="text-lg font-semibold text-white">Task Details</h1>
              <div className="w-10" /> {/* Spacer for centering */}
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
            <div className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center mb-4">
              <X className="w-10 h-10 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Task Not Found</h2>
            <p className="text-white/70 mb-6 max-w-md">
              {error || 'The task you are looking for does not exist or has been deleted.'}
            </p>
            <div className="flex gap-4">
              <Button
                variant="outline"
                onClick={() => navigate(-1)}
                className="text-white border-white/20 hover:bg-white/10"
              >
                Go Back
              </Button>
              <Button
                onClick={() => navigate(`/projects/${projectId}/tasks`)}
                className="bg-primary hover:bg-primary/80"
              >
                View All Tasks
              </Button>
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="text-white"
            >
              <X className="w-5 h-5" />
            </Button>
            <h1 className="text-lg font-semibold text-white">Task Details</h1>
            <Button
              onClick={handleSubmit(onSubmit)}
              disabled={saving}
              variant="ghost"
              className="text-primary hover:text-primary/80"
            >
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <form onSubmit={handleSubmit(onSubmit)}>
          {/* Task Title */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-white mb-2">Task Title</label>
            <Input
              {...register('title')}
              className="bg-background border-border text-white"
            />
          </div>

          {/* Description */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-white mb-2">Description</label>
            <Textarea
              {...register('description')}
              className="bg-background border-border text-white min-h-[120px]"
            />
          </div>

          {/* Status and Priority */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="relative dropdown-container">
              <label className="block text-sm font-medium text-white mb-2">Status</label>
              <button
                type="button"
                onClick={() => {
                  setShowStatusDropdown(!showStatusDropdown)
                  setShowPriorityDropdown(false)
                }}
                className="w-full bg-background border border-border rounded-md px-3 py-2 text-left text-white flex items-center justify-between"
              >
                <span>{task.status || 'To Do'}</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              {showStatusDropdown && (
                <div className="absolute z-10 w-full mt-1 bg-background border border-border rounded-md shadow-lg">
                  {statusOptions.map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => {
                        setValue('status', status.toLowerCase().replace(' ', '_'))
                        setShowStatusDropdown(false)
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-secondary text-white"
                    >
                      {status}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative dropdown-container">
              <label className="block text-sm font-medium text-white mb-2">Priority</label>
              <button
                type="button"
                onClick={() => {
                  setShowPriorityDropdown(!showPriorityDropdown)
                  setShowStatusDropdown(false)
                }}
                className="w-full bg-background border border-border rounded-md px-3 py-2 text-left text-white flex items-center justify-between"
              >
                <span>{task.priority || 'Medium'}</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              {showPriorityDropdown && (
                <div className="absolute z-10 w-full mt-1 bg-background border border-border rounded-md shadow-lg">
                  {priorityOptions.map((priority) => (
                    <button
                      key={priority}
                      type="button"
                      onClick={() => {
                        setValue('priority', priority.toLowerCase())
                        setShowPriorityDropdown(false)
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-secondary text-white"
                    >
                      {priority}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-white mb-2">Start Date</label>
              <div className="relative">
                <Calendar 
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/50 cursor-pointer hover:text-white transition-colors z-10" 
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
                  type="date"
                  {...register('start_date')}
                  className="bg-background border-border text-white pl-10 cursor-pointer"
                  onClick={(e) => {
                    if (e.target.showPicker) {
                      e.target.showPicker()
                    }
                  }}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-white mb-2">Due Date</label>
              <div className="relative">
                <Calendar 
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/50 cursor-pointer hover:text-white transition-colors z-10" 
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
                  type="date"
                  {...register('due_date')}
                  className="bg-background border-border text-white pl-10 cursor-pointer"
                  onClick={(e) => {
                    if (e.target.showPicker) {
                      e.target.showPicker()
                    }
                  }}
                />
              </div>
            </div>
          </div>

          {/* Assignee */}
          <div className="mb-6 relative dropdown-container">
            <label className="block text-sm font-medium text-white mb-2">Assignee</label>
            <button
              type="button"
              onClick={() => {
                setShowAssigneeDropdown(!showAssigneeDropdown)
                setShowStatusDropdown(false)
                setShowPriorityDropdown(false)
                if (!showAssigneeDropdown && projectMembers.length === 0) {
                  loadProjectMembers()
                }
              }}
              className="w-full bg-background border border-border rounded-md px-3 py-2 text-left text-white flex items-center justify-between hover:bg-secondary transition-colors"
            >
              <div className="flex items-center gap-3 flex-1">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                  {task.assignees && task.assignees.length > 0 && task.assignees[0]?.user?.profile_photo ? (
                    <img
                      src={task.assignees[0].user.profile_photo}
                      alt={task.assignees[0].user.full_name}
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <User className="w-5 h-5 text-primary" />
                  )}
                </div>
                <span className="flex-1">
                  {task.assignees && task.assignees.length > 0 
                    ? task.assignees.map(a => a.user?.full_name || 'Unknown').join(', ')
                    : 'Unassigned'}
                </span>
              </div>
              <ChevronDown className="w-4 h-4 text-white/70 flex-shrink-0" />
            </button>
            {showAssigneeDropdown && (
              <div className="absolute z-10 w-full mt-1 bg-background border border-border rounded-md shadow-lg max-h-60 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => {
                    handleAssigneeChange([])
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-secondary text-white border-b border-border/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gray-500/20 flex items-center justify-center">
                      <User className="w-4 h-4 text-gray-400" />
                    </div>
                    <span>Unassigned</span>
                  </div>
                </button>
                {loadingMembers ? (
                  <div className="px-4 py-2 text-white/70 text-sm">Loading members...</div>
                ) : projectMembers.length > 0 ? (
                  projectMembers.map((member) => {
                    const memberUser = member.user || member
                    const memberId = memberUser.id || member.user_id
                    const isAssigned = task.assignees?.some(a => (a.user?.id || a.user_id) === memberId)
                    
                    return (
                      <button
                        key={memberId}
                        type="button"
                        onClick={() => {
                          const currentAssigneeIds = task.assignees?.map(a => a.user?.id || a.user_id).filter(Boolean) || []
                          let newAssigneeIds
                          if (isAssigned) {
                            // Remove assignee
                            newAssigneeIds = currentAssigneeIds.filter(id => id !== memberId)
                          } else {
                            // Add assignee
                            newAssigneeIds = [...currentAssigneeIds, memberId]
                          }
                          handleAssigneeChange(newAssigneeIds)
                        }}
                        className={`w-full text-left px-4 py-2 hover:bg-secondary text-white flex items-center gap-3 ${
                          isAssigned ? 'bg-primary/20' : ''
                        }`}
                      >
                        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                          {memberUser.profile_photo ? (
                            <img
                              src={memberUser.profile_photo}
                              alt={memberUser.full_name}
                              className="w-full h-full rounded-full object-cover"
                            />
                          ) : (
                            <span className="text-primary text-xs font-semibold">
                              {(memberUser.full_name || 'U').charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <span className="flex-1">{memberUser.full_name || 'Unknown'}</span>
                        {isAssigned && (
                          <span className="text-xs text-primary">✓</span>
                        )}
                      </button>
                    )
                  })
                ) : (
                  <div className="px-4 py-2 text-white/70 text-sm">No members available</div>
                )}
              </div>
            )}
          </div>

          {/* Activity Log */}
          <Card className="bg-card/50 border-border/50 mb-6">
            <CardContent className="p-4">
              <p className="text-sm text-white/70">
                Created by {task.created_by_user?.full_name || task.created_by?.full_name || 'Unknown'} on{' '}
                {task.created_at ? new Date(task.created_at).toLocaleDateString() : 'N/A'}
              </p>
              {task.updated_at && (
                <p className="text-sm text-white/70 mt-1">
                  Last updated {new Date(task.updated_at).toLocaleDateString()}
                </p>
              )}
            </CardContent>
          </Card>
        </form>
      </main>
    </div>
  )
}

export default TaskDetails

