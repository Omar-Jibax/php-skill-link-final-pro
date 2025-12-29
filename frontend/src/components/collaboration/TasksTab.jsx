import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, CheckCircle2, Circle, Clock, Calendar, User, MoreVertical, Edit2, Trash2, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { createTask, updateTaskStatus, updateTask, deleteTask } from '@/services/taskService'
import { showSuccess, showError } from '@/lib/toast'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

const TasksTab = ({ projectId, tasks, members, currentUserId, onTaskUpdate, isOwner, canCreateTasks, canEditTasks, canDeleteTasks, canAssignTasks }) => {
  const [taskColumns, setTaskColumns] = useState({
    todo: [],
    in_progress: [],
    done: []
  })
  const [showTaskDialog, setShowTaskDialog] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'medium' })
  const [draggedTask, setDraggedTask] = useState(null)
  const [openMenuId, setOpenMenuId] = useState(null)
  const [statusDropdownId, setStatusDropdownId] = useState(null)
  const menuRefs = useRef({})

  useEffect(() => {
    organizeTasks()
  }, [tasks])

  const organizeTasks = () => {
    const organized = {
      todo: tasks.filter(t => t.status === 'todo' || !t.status),
      in_progress: tasks.filter(t => t.status === 'in_progress'),
      done: tasks.filter(t => t.status === 'done')
    }
    setTaskColumns(organized)
  }


  const handleStatusChange = async (taskId, newStatus) => {
    // Find the task to check permissions
    const task = tasks.find(t => t.id === taskId)
    if (task && !canUpdateTaskStatus(task)) {
      showError('You can only update the status of tasks assigned to you')
      setStatusDropdownId(null)
      return
    }

    try {
      // Convert display status to API status
      const statusMap = {
        'To Do': 'todo',
        'In Progress': 'in_progress',
        'Done': 'done'
      }
      const apiStatus = statusMap[newStatus] || newStatus.toLowerCase().replace(' ', '_')
      
      await updateTaskStatus(taskId, apiStatus)
      showSuccess('Task status updated')
      setStatusDropdownId(null)
      onTaskUpdate()
    } catch (error) {
      console.error('Error updating task status:', error)
      showError(error.response?.data?.message || 'Failed to update task status')
    }
  }

  const handleEditTask = (task) => {
    // Check if user can edit this task
    if (!canEditThisTask(task)) {
      showError('You do not have permission to edit this task')
      setOpenMenuId(null)
      return
    }
    setEditingTask(task)
    setNewTask({
      title: task.title || '',
      description: task.description || '',
      priority: task.priority || 'medium'
    })
    setShowTaskDialog(true)
    setOpenMenuId(null)
  }

  const handleDeleteTask = async (taskId) => {
    if (!isOwner && !canDeleteTasks) {
      showError('You do not have permission to delete tasks')
      setOpenMenuId(null)
      return
    }

    if (!window.confirm('Are you sure you want to delete this task?')) {
      setOpenMenuId(null)
      return
    }

    try {
      await deleteTask(taskId)
      showSuccess('Task deleted successfully')
      setOpenMenuId(null)
      onTaskUpdate()
    } catch (error) {
      console.error('Error deleting task:', error)
      showError('Failed to delete task')
    }
  }

  const handleSaveTask = async () => {
    if (!newTask.title.trim()) {
      showError('Task title is required')
      return
    }

    try {
      if (editingTask) {
        // Update existing task
        await updateTask(editingTask.id, {
          title: newTask.title,
          description: newTask.description,
          priority: newTask.priority
        })
        showSuccess('Task updated successfully')
      } else {
        // Create new task
        await createTask({
          project_id: projectId,
          title: newTask.title,
          description: newTask.description,
          status: 'todo',
          priority: newTask.priority
        })
        showSuccess('Task created successfully')
      }
      setShowTaskDialog(false)
      setEditingTask(null)
      setNewTask({ title: '', description: '', priority: 'medium' })
      onTaskUpdate()
    } catch (error) {
      console.error('Error saving task:', error)
      showError('Failed to save task')
    }
  }

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (openMenuId && menuRefs.current[openMenuId]) {
        if (!menuRefs.current[openMenuId].contains(event.target)) {
          setOpenMenuId(null)
        }
      }
      if (statusDropdownId && menuRefs.current[`status-${statusDropdownId}`]) {
        if (!menuRefs.current[`status-${statusDropdownId}`].contains(event.target)) {
          setStatusDropdownId(null)
        }
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [openMenuId, statusDropdownId])

  const handleDragStart = (task, status) => {
    setDraggedTask({ task, status })
  }

  const handleDragOver = (e) => {
    e.preventDefault()
  }

  const handleDrop = async (targetStatus) => {
    if (!draggedTask) return

    const { task, status: sourceStatus } = draggedTask
    
    // Check if user can update this task's status
    if (!canUpdateTaskStatus(task)) {
      showError('You can only update the status of tasks assigned to you')
      setDraggedTask(null)
      return
    }
    
    if (sourceStatus !== targetStatus) {
      const statusMap = {
        'todo': 'To Do',
        'in_progress': 'In Progress',
        'done': 'Done'
      }
      await handleStatusChange(task.id, statusMap[targetStatus] || targetStatus)
    }

    setDraggedTask(null)
  }

  const getPriorityColor = (priority) => {
    const colors = {
      high: 'border-red-500 bg-red-50 dark:bg-red-500/10',
      medium: 'border-yellow-500 bg-yellow-50 dark:bg-yellow-500/10',
      low: 'border-green-500 bg-green-50 dark:bg-green-500/10'
    }
    return colors[priority] || colors.medium
  }

  const getAssigneeName = (task) => {
    if (!task.assignee_ids || !Array.isArray(task.assignee_ids)) return null
    const assigneeId = task.assignee_ids[0]
    const member = members.find(m => (m.user?.id || m.user_id) === assigneeId)
    return member?.user?.full_name || member?.full_name || null
  }

  const getStatusLabel = (status) => {
    const statusMap = {
      'todo': 'To Do',
      'in_progress': 'In Progress',
      'done': 'Done'
    }
    return statusMap[status] || status
  }

  const statusOptions = ['To Do', 'In Progress', 'Done']

  // Check if user can edit this specific task
  const canEditThisTask = (task) => {
    if (isOwner || canEditTasks) return true
    // Check if user is assigned to this task
    const assigneeIds = task.assignee_ids || []
    const assigneeArray = Array.isArray(assigneeIds) ? assigneeIds : (typeof assigneeIds === 'string' ? JSON.parse(assigneeIds || '[]') : [])
    return assigneeArray.includes(currentUserId)
  }

  // Check if user can update status of this task
  const canUpdateTaskStatus = (task) => {
    if (isOwner || canEditTasks) return true
    // Members can update status of tasks assigned to them
    const assigneeIds = task.assignee_ids || []
    const assigneeArray = Array.isArray(assigneeIds) ? assigneeIds : (typeof assigneeIds === 'string' ? JSON.parse(assigneeIds || '[]') : [])
    return assigneeArray.includes(currentUserId)
  }

  const TaskCard = ({ task, status }) => {
    const assigneeName = getAssigneeName(task)
    const currentStatusLabel = getStatusLabel(task.status || status)
    const canEdit = canEditThisTask(task)
    const canUpdateStatus = canUpdateTaskStatus(task)

    return (
      <motion.div
        draggable={canUpdateStatus}
        onDragStart={() => canUpdateStatus && handleDragStart(task, status)}
        whileHover={canUpdateStatus ? { scale: 1.02 } : {}}
        whileDrag={canUpdateStatus ? { opacity: 0.5 } : {}}
        className={canUpdateStatus ? "cursor-move" : ""}
      >
        <Card className={`mb-3 border-l-4 ${getPriorityColor(task.priority || 'medium')}`}>
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-2">
              <h4 className="font-semibold text-gray-900 dark:text-white text-sm flex-1">
                {task.title}
              </h4>
              {/* Edit/Delete menu - Only for owners or users with permissions */}
              {(isOwner || canDeleteTasks || canEditTasks) && (
                <div className="relative" ref={el => menuRefs.current[task.id] = el}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setOpenMenuId(openMenuId === task.id ? null : task.id)
                    }}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  <AnimatePresence>
                    {openMenuId === task.id && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute right-0 top-6 bg-white dark:bg-background border border-gray-200 dark:border-border rounded-lg shadow-lg z-50 min-w-[150px]"
                      >
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleEditTask(task)
                          }}
                          className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center gap-2"
                        >
                          <Edit2 className="w-4 h-4" />
                          Edit
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteTask(task.id)
                          }}
                          className="w-full text-left px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center gap-2"
                        >
                          <Trash2 className="w-4 h-4" />
                          Delete
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
            
            {task.description && (
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                {task.description}
              </p>
            )}

            {/* Status Selector - Only if user can update status */}
            {canUpdateStatus && (
              <div className="mb-3">
                <div className="relative" ref={el => menuRefs.current[`status-${task.id}`] = el}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setStatusDropdownId(statusDropdownId === task.id ? null : task.id)
                    }}
                    className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-border bg-white dark:bg-background hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                  <span className="flex items-center gap-2">
                    {currentStatusLabel === 'To Do' && <Circle className="w-3 h-3 text-gray-500" />}
                    {currentStatusLabel === 'In Progress' && <Clock className="w-3 h-3 text-blue-500" />}
                    {currentStatusLabel === 'Done' && <CheckCircle2 className="w-3 h-3 text-green-500" />}
                    {currentStatusLabel}
                  </span>
                  <ChevronDown className="w-3 h-3" />
                </button>

                <AnimatePresence>
                  {statusDropdownId === task.id && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-background border border-gray-200 dark:border-border rounded-lg shadow-lg z-50 overflow-hidden"
                    >
                      {statusOptions.map((option) => (
                        <button
                          key={option}
                          onClick={(e) => {
                            e.stopPropagation()
                            handleStatusChange(task.id, option)
                          }}
                          className={`w-full text-left px-3 py-2 text-xs hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center gap-2 transition-colors ${
                            currentStatusLabel === option ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400' : 'text-gray-700 dark:text-gray-300'
                          }`}
                        >
                          {option === 'To Do' && <Circle className="w-3 h-3" />}
                          {option === 'In Progress' && <Clock className="w-3 h-3" />}
                          {option === 'Done' && <CheckCircle2 className="w-3 h-3" />}
                          {option}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
            )}

            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              {assigneeName && (
                <div className="flex items-center gap-1">
                  <User className="w-3 h-3" />
                  <span>{assigneeName}</span>
                </div>
              )}
              {task.deadline && (
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  <span>{new Date(task.deadline).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    )
  }

  const columns = [
    { id: 'todo', title: 'To Do', icon: Circle, color: 'text-gray-500' },
    { id: 'in_progress', title: 'In Progress', icon: Clock, color: 'text-blue-500' },
    { id: 'done', title: 'Done', icon: CheckCircle2, color: 'text-green-500' }
  ]

  return (
    <div className="h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Tasks</h2>
        {/* Create Task button - Only for owners or users with permission */}
        {(isOwner || canCreateTasks) && (
          <Button
            onClick={() => setShowTaskDialog(true)}
            className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Task
          </Button>
        )}
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[calc(100%-80px)] overflow-auto">
        {columns.map((column) => {
          const Icon = column.icon
          const columnTasks = taskColumns[column.id] || []

          return (
            <div
              key={column.id}
              onDragOver={handleDragOver}
              onDrop={() => handleDrop(column.id)}
              className="flex flex-col bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 min-h-[400px]"
            >
              <div className={`flex items-center gap-2 mb-4 ${column.color}`}>
                <Icon className="w-5 h-5" />
                <h3 className="font-semibold">{column.title}</h3>
                <span className="ml-auto bg-white dark:bg-background px-2 py-1 rounded-full text-xs font-medium">
                  {columnTasks.length}
                </span>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto">
                {columnTasks.map((task) => (
                  <TaskCard key={task.id} task={task} status={column.id} />
                ))}
                {columnTasks.length === 0 && (
                  <div className="text-center text-gray-400 dark:text-gray-500 py-8 text-sm">
                    No tasks
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Create/Edit Task Dialog */}
      <Dialog open={showTaskDialog} onOpenChange={(open) => {
        setShowTaskDialog(open)
        if (!open) {
          setEditingTask(null)
          setNewTask({ title: '', description: '', priority: 'medium' })
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTask ? 'Edit Task' : 'Create New Task'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="Task title"
              value={newTask.title}
              onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
            />
            <Textarea
              placeholder="Task description (optional)"
              value={newTask.description}
              onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
              rows={4}
            />
            <select
              value={newTask.priority}
              onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 dark:border-border rounded-lg bg-white dark:bg-background"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
            </select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowTaskDialog(false)
              setEditingTask(null)
              setNewTask({ title: '', description: '', priority: 'medium' })
            }}>
              Cancel
            </Button>
            <Button onClick={handleSaveTask}>
              {editingTask ? 'Update Task' : 'Create Task'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default TasksTab

