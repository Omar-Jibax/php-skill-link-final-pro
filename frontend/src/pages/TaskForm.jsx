import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  X,
  Calendar,
  User,
  Plus,
  Trash2,
  Save,
  Flag,
  Clock,
  Users as UsersIcon,
  CheckCircle2,
  Circle,
  AlertCircle,
  FileText,
  ArrowLeft,
  Search,
  ShieldAlert
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { createTask, updateTask, deleteTask, getTask } from '@/services/taskService'
import { getUsers, getProject } from '@/services/projectService'
import { useAuth } from '@/hooks/useAuth'
import { showSuccess, showError } from '@/lib/toast'
import BottomNav from '@/components/layout/BottomNav'

const taskSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  status: z.enum(['todo', 'in_progress', 'done']),
  priority: z.enum(['low', 'medium', 'high']),
  start_date: z.string().optional(),
  due_date: z.string().optional(),
})

const TaskForm = () => {
  const { projectId, taskId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const isEdit = !!taskId
  const [loading, setLoading] = useState(false)
  const [allUsers, setAllUsers] = useState([])
  const [filteredUsers, setFilteredUsers] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [assignees, setAssignees] = useState([])
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [project, setProject] = useState(null)
  const [authChecking, setAuthChecking] = useState(true)
  const [unauthorized, setUnauthorized] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      status: 'todo',
      priority: 'medium',
    },
  })

  // Authorization check: Only project owner can create/edit tasks
  useEffect(() => {
    const checkAuthorization = async () => {
      setAuthChecking(true)
      try {
        const projectData = await getProject(projectId)
        setProject(projectData)

        // Check if current user is the project owner
        const isOwner = projectData?.owner_id === user?.id || projectData?.owner_id === parseInt(user?.id)

        if (!isOwner) {
          setUnauthorized(true)
          showError('Only the project owner can create or edit tasks')
          navigate(`/projects/${projectId}`)
          return
        }

        // User is authorized, proceed with loading data
        loadAllUsers()
        if (isEdit) {
          loadTask()
        }
      } catch (error) {
        console.error('Error checking authorization:', error)
        showError('Failed to load project')
        navigate('/projects')
      } finally {
        setAuthChecking(false)
      }
    }

    if (user?.id) {
      checkAuthorization()
    }
  }, [projectId, taskId, user?.id])

  // Filter users based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredUsers(allUsers)
    } else {
      const query = searchQuery.toLowerCase()
      const filtered = allUsers.filter(u => {
        const fullName = (u.full_name || '').toLowerCase()
        const email = (u.email || '').toLowerCase()
        const username = (u.username || '').toLowerCase()
        const university = (u.university || '').toLowerCase()
        return fullName.includes(query) ||
          email.includes(query) ||
          username.includes(query) ||
          university.includes(query)
      })
      setFilteredUsers(filtered)
    }
  }, [searchQuery, allUsers])

  const loadAllUsers = async () => {
    setLoadingUsers(true)
    try {
      // Get all users from the system
      const data = await getUsers()
      console.log('Loaded all users:', data?.length || 0)

      // Ensure data is an array and filter out deleted users
      if (Array.isArray(data)) {
        const activeUsers = data.filter(u => u.status !== 'deleted' && u.status !== 'suspended')
        setAllUsers(activeUsers)
        setFilteredUsers(activeUsers)
      } else {
        setAllUsers([])
        setFilteredUsers([])
      }
    } catch (error) {
      console.error('Error loading users:', error)
      setAllUsers([])
      setFilteredUsers([])
    } finally {
      setLoadingUsers(false)
    }
  }

  const handleSearch = async (query) => {
    setSearchQuery(query)
    // Optionally, you can also search on the backend
    if (query.trim()) {
      try {
        const data = await getUsers({ search: query })
        if (Array.isArray(data)) {
          const activeUsers = data.filter(u => u.status !== 'deleted' && u.status !== 'suspended')
          setFilteredUsers(activeUsers)
        }
      } catch (error) {
        console.error('Error searching users:', error)
      }
    }
  }

  const loadTask = async () => {
    try {
      const task = await getTask(taskId)
      setValue('title', task.title)
      setValue('description', task.description)
      setValue('status', task.status)
      setValue('priority', task.priority)
      setValue('start_date', task.start_date ? new Date(task.start_date).toISOString().split('T')[0] : '')
      setValue('due_date', task.due_date ? new Date(task.due_date).toISOString().split('T')[0] : '')

      if (task.assignees && Array.isArray(task.assignees)) {
        // Extract user IDs from assignees
        const assigneeIds = task.assignees.map((a) => {
          return a.user_id || a.id || a.user?.id
        }).filter(Boolean)
        setAssignees(assigneeIds)
      } else if (task.assignee_ids) {
        // Handle JSON string or array
        let assigneeIds = []
        if (typeof task.assignee_ids === 'string') {
          try {
            assigneeIds = JSON.parse(task.assignee_ids)
          } catch (e) {
            console.error('Error parsing assignee_ids:', e)
          }
        } else if (Array.isArray(task.assignee_ids)) {
          assigneeIds = task.assignee_ids
        }
        setAssignees(assigneeIds)
      }
    } catch (error) {
      console.error('Error loading task:', error)
    }
  }

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      const taskData = {
        ...data,
        project_id: projectId,
        assignee_ids: assignees,
      }

      if (isEdit) {
        await updateTask(taskId, taskData)
        showSuccess('Task updated successfully!')
      } else {
        await createTask(taskData)
        showSuccess('Task created successfully!')
      }

      navigate(`/projects/${projectId}/tasks`)
    } catch (error) {
      console.error('Error saving task:', error)
      showError(error.message || 'Failed to save task')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await deleteTask(taskId)
      showSuccess('Task deleted successfully!')
      navigate(`/projects/${projectId}/tasks`)
    } catch (error) {
      console.error('Error deleting task:', error)
      showError(error.message || 'Failed to delete task')
    } finally {
      setDeleting(false)
      setShowDeleteDialog(false)
    }
  }

  const toggleAssignee = (userId) => {
    if (assignees.includes(userId)) {
      setAssignees(assignees.filter((id) => id !== userId))
    } else {
      setAssignees([...assignees, userId])
    }
  }

  const status = watch('status')
  const priority = watch('priority')

  const getStatusConfig = (status) => {
    switch (status) {
      case 'todo':
        return {
          icon: Circle,
          color: 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/30',
          label: 'To Do'
        }
      case 'in_progress':
        return {
          icon: Clock,
          color: 'bg-yellow-100 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-500/30',
          label: 'In Progress'
        }
      case 'done':
        return {
          icon: CheckCircle2,
          color: 'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-500/30',
          label: 'Done'
        }
      default:
        return {
          icon: Circle,
          color: 'bg-gray-100 dark:bg-gray-500/20 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-500/30',
          label: 'To Do'
        }
    }
  }

  const getPriorityConfig = (priority) => {
    switch (priority) {
      case 'high':
        return {
          color: 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-500/30',
          label: 'High Priority'
        }
      case 'medium':
        return {
          color: 'bg-yellow-100 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-500/30',
          label: 'Medium Priority'
        }
      case 'low':
        return {
          color: 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/30',
          label: 'Low Priority'
        }
      default:
        return {
          color: 'bg-gray-100 dark:bg-gray-500/20 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-500/30',
          label: 'Medium Priority'
        }
    }
  }

  const statusConfig = getStatusConfig(status)
  const priorityConfig = getPriorityConfig(priority)
  const StatusIcon = statusConfig.icon

  // Show loading while checking authorization
  if (authChecking) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-background flex items-center justify-center pb-20 md:pb-0">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-foreground/70">Checking authorization...</p>
        </div>
      </div>
    )
  }

  // Don't render if unauthorized (redirect should happen)
  if (unauthorized) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-background pb-20 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white dark:bg-background border-b border-gray-200 dark:border-border shadow-sm">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="text-gray-600 dark:text-foreground hover:bg-gray-100 dark:hover:bg-secondary"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-foreground">
                  {isEdit ? 'Edit Task' : 'Create New Task'}
                </h1>
                <p className="text-sm text-gray-600 dark:text-foreground/70">
                  {isEdit ? 'Update task details' : 'Add a new task to your project'}
                </p>
              </div>
            </div>
            {isEdit && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowDeleteDialog(true)}
                className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/10"
              >
                <Trash2 className="w-5 h-5" />
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Task Title */}
          <Card className="admin-card shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                Task Title *
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                id="title"
                {...register('title')}
                placeholder="e.g., Design the landing page"
                className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground placeholder:text-gray-400 dark:placeholder:text-foreground/50 text-lg font-medium"
              />
              {errors.title && (
                <p className="text-red-600 dark:text-red-400 text-sm mt-2 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  {errors.title.message}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Description */}
          <Card className="admin-card shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                Description
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                id="description"
                {...register('description')}
                placeholder="Add a detailed description of the task..."
                className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground placeholder:text-gray-400 dark:placeholder:text-foreground/50 min-h-[150px] resize-y"
              />
            </CardContent>
          </Card>

          {/* Status and Priority */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Status */}
            <Card className="admin-card shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground flex items-center gap-2">
                  <StatusIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <select
                  id="status"
                  {...register('status')}
                  className="w-full bg-white dark:bg-background border border-gray-200 dark:border-border rounded-md px-4 py-3 text-gray-900 dark:text-foreground focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
                <div className="mt-3">
                  <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium border ${statusConfig.color}`}>
                    <StatusIcon className="w-4 h-4" />
                    {statusConfig.label}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Priority */}
            <Card className="admin-card shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground flex items-center gap-2">
                  <Flag className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  Priority
                </CardTitle>
              </CardHeader>
              <CardContent>
                <select
                  id="priority"
                  {...register('priority')}
                  className="w-full bg-white dark:bg-background border border-gray-200 dark:border-border rounded-md px-4 py-3 text-gray-900 dark:text-foreground focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
                <div className="mt-3">
                  <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium border ${priorityConfig.color}`}>
                    <Flag className="w-4 h-4" />
                    {priorityConfig.label}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Assigned To */}
          <Card className="admin-card shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground flex items-center gap-2">
                <UsersIcon className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                Assign To
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Search Bar */}
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Search users by name, email, or university..."
                    value={searchQuery}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground placeholder:text-gray-400 dark:placeholder:text-foreground/50 pl-10 pr-4 py-2"
                  />
                </div>
                {searchQuery && (
                  <p className="text-xs text-gray-500 dark:text-foreground/50 mt-2">
                    Found {filteredUsers.length} {filteredUsers.length === 1 ? 'user' : 'users'}
                  </p>
                )}
              </div>

              {loadingUsers ? (
                <div className="text-center py-8">
                  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                  <p className="text-sm text-gray-600 dark:text-foreground/70">Loading users...</p>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-8">
                  <UsersIcon className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-foreground/30" />
                  <p className="text-sm text-gray-600 dark:text-foreground/70 mb-2">
                    {searchQuery ? 'No users found' : 'No users available'}
                  </p>
                  {searchQuery && (
                    <p className="text-xs text-gray-500 dark:text-foreground/50">
                      Try a different search term
                    </p>
                  )}
                </div>
              ) : (
                <>
                  <p className="text-sm text-gray-600 dark:text-foreground/70 mb-4">
                    Select one or more users to assign this task (you can select multiple)
                  </p>
                  <div className="max-h-96 overflow-y-auto pr-2">
                    <div className="flex flex-wrap gap-3">
                      {filteredUsers.map((userItem) => {
                        const userId = userItem.id || userItem.user_id
                        const isSelected = assignees.includes(userId)
                        const userName = userItem.full_name || 'Unknown User'
                        const userEmail = userItem.email || ''
                        const userUniversity = userItem.university || ''
                        const userRole = userItem.role?.name || userItem.role || 'Student'

                        return (
                          <motion.div
                            key={userId}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="flex flex-col items-center gap-2"
                          >
                            <button
                              type="button"
                              onClick={() => toggleAssignee(userId)}
                              className={`relative w-14 h-14 rounded-full border-2 flex items-center justify-center transition-all shadow-md hover:shadow-lg ${isSelected
                                ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/20 ring-2 ring-blue-200 dark:ring-blue-500/30'
                                : 'border-gray-200 dark:border-border bg-white dark:bg-background hover:border-blue-300 dark:hover:border-blue-500/50'
                                }`}
                              title={`${userName}${userEmail ? ` (${userEmail})` : ''}`}
                            >
                              {userItem.profile_picture_url || userItem.profile_photo ? (
                                <img
                                  src={userItem.profile_picture_url || userItem.profile_photo}
                                  alt={userName}
                                  className="w-full h-full rounded-full object-cover"
                                />
                              ) : (
                                <div className={`w-full h-full rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold text-lg`}>
                                  {userName.charAt(0).toUpperCase()}
                                </div>
                              )}
                              {isSelected && (
                                <motion.div
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 rounded-full border-2 border-white dark:border-background flex items-center justify-center shadow-md"
                                >
                                  <CheckCircle2 className="w-3 h-3 text-white" />
                                </motion.div>
                              )}
                            </button>
                            <div className="flex flex-col items-center gap-1">
                              <span className="text-xs font-medium text-gray-700 dark:text-foreground text-center max-w-[80px] truncate">
                                {userName}
                              </span>
                              {userUniversity && (
                                <span className="text-xs text-gray-500 dark:text-foreground/50 text-center max-w-[80px] truncate">
                                  {userUniversity}
                                </span>
                              )}
                              <span className="text-xs text-gray-500 dark:text-foreground/50">
                                {userRole}
                              </span>
                            </div>
                          </motion.div>
                        )
                      })}
                    </div>
                  </div>
                  {assignees.length > 0 && (
                    <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-lg">
                      <p className="text-sm font-medium text-blue-700 dark:text-blue-300 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4" />
                        {assignees.length} {assignees.length === 1 ? 'person' : 'people'} assigned to this task
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {assignees.map((assigneeId) => {
                          const assignedUser = allUsers.find(u => (u.id || u.user_id) === assigneeId)
                          if (!assignedUser) return null
                          return (
                            <span
                              key={assigneeId}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded-full text-xs"
                            >
                              {assignedUser.full_name || 'Unknown'}
                              <button
                                type="button"
                                onClick={() => toggleAssignee(assigneeId)}
                                className="hover:bg-blue-200 dark:hover:bg-blue-500/30 rounded-full p-0.5"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {/* Dates */}
          <Card className="admin-card shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground flex items-center gap-2">
                <Calendar className="w-5 h-5 text-green-600 dark:text-green-400" />
                Dates
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="start_date" className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                    Start Date
                  </label>
                  <div className="relative">
                    <Calendar
                      className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 cursor-pointer hover:text-gray-600 dark:hover:text-gray-300 transition-colors z-10"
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
                      id="start_date"
                      type="date"
                      {...register('start_date')}
                      className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground pl-10 cursor-pointer"
                      onClick={(e) => {
                        if (e.target.showPicker) {
                          e.target.showPicker()
                        }
                      }}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="due_date" className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                    Due Date
                  </label>
                  <div className="relative">
                    <Calendar
                      className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 cursor-pointer hover:text-gray-600 dark:hover:text-gray-300 transition-colors z-10"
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
                      id="due_date"
                      type="date"
                      {...register('due_date')}
                      className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground pl-10 cursor-pointer"
                      onClick={(e) => {
                        if (e.target.showPicker) {
                          e.target.showPicker()
                        }
                      }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
              className="flex-1 border-gray-200 dark:border-border text-gray-700 dark:text-foreground hover:bg-gray-50 dark:hover:bg-secondary"
              size="lg"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg transition-all"
              size="lg"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  {isEdit ? 'Update Task' : 'Save Task'}
                </>
              )}
            </Button>
          </div>
        </form>
      </main>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="bg-white dark:bg-background">
          <DialogHeader>
            <DialogTitle className="text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Delete Task?
            </DialogTitle>
            <DialogDescription className="text-gray-600 dark:text-foreground/70">
              Are you sure you want to permanently delete this task? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDeleteDialog(false)}
              className="border-gray-200 dark:border-border text-gray-700 dark:text-foreground hover:bg-gray-50 dark:hover:bg-secondary"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BottomNav />
    </div>
  )
}

export default TaskForm
