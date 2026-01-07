import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, CheckCircle2, Circle, Clock, Calendar, User, MoreVertical, Edit2, Trash2, ChevronDown, Sparkles, Lock, BarChart3, Users, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { createTask, updateTaskStatus, updateTask, deleteTask, assignTask } from '@/services/taskService'
import { showSuccess, showError } from '@/lib/toast'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useConfirmation } from '@/components/ui/ConfirmationDialog'

const TasksTab = ({ projectId, tasks, members, currentUserId, onTaskUpdate, isOwner, canCreateTasks, canEditTasks, canDeleteTasks, canAssignTasks }) => {
  const { showConfirm, ConfirmationDialog } = useConfirmation()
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
  const [showAssigneeDropdown, setShowAssigneeDropdown] = useState(false)
  const [selectedAssignees, setSelectedAssignees] = useState([])
  const menuRefs = useRef({})
  const buttonRefs = useRef({})
  const assigneeRef = useRef(null)
  const assigneeButtonRef = useRef(null)

  useEffect(() => {
    organizeTasks()
  }, [tasks])

  const normalizeStatus = (status) => {
    if (!status) return 'todo'
    // Normalize status to lowercase and handle variations
    const normalized = String(status).toLowerCase().trim()
    // Handle different possible formats
    if (normalized === 'todo' || normalized === 'to do' || normalized === 'to_do') return 'todo'
    if (normalized === 'in_progress' || normalized === 'inprogress' || normalized === 'in progress') return 'in_progress'
    if (normalized === 'done' || normalized === 'completed') return 'done'
    return normalized
  }

  const organizeTasks = () => {
    // Debug: Log all task statuses
    console.log('=== ORGANIZING TASKS ===')
    console.log('Total tasks:', tasks.length)
    console.log('Tasks array:', tasks)
    
    tasks.forEach((task, index) => {
      console.log(`Task ${index + 1}:`, {
        id: task.id,
        title: task.title,
        status: task.status,
        statusType: typeof task.status,
        normalized: normalizeStatus(task.status)
      })
    })
    
    const organized = {
      todo: tasks.filter(t => {
        const normalized = normalizeStatus(t.status)
        return normalized === 'todo'
      }),
      in_progress: tasks.filter(t => {
        const normalized = normalizeStatus(t.status)
        return normalized === 'in_progress'
      }),
      done: tasks.filter(t => {
        const normalized = normalizeStatus(t.status)
        return normalized === 'done'
      })
    }
    
    console.log('Organized tasks summary:', {
      todo: organized.todo.length,
      in_progress: organized.in_progress.length,
      done: organized.done.length
    })
    
    console.log('Tasks in each column:')
    console.log('  To Do:', organized.todo.map(t => ({ id: t.id, title: t.title, status: t.status })))
    console.log('  In Progress:', organized.in_progress.map(t => ({ id: t.id, title: t.title, status: t.status })))
    console.log('  Done:', organized.done.map(t => ({ id: t.id, title: t.title, status: t.status })))
    console.log('=== END ORGANIZING ===')
    
    setTaskColumns(organized)
  }

  const handleStatusChange = async (taskId, newStatus) => {
    // Only owners can change task status
    if (!isOwner) {
      showError('Only the project owner can update task status')
      setStatusDropdownId(null)
      return
    }

    // Find the task before update
    const taskBeforeUpdate = tasks.find(t => t.id === taskId)
    console.log('=== STATUS UPDATE START ===')
    console.log('Task before update:', {
      id: taskBeforeUpdate?.id,
      title: taskBeforeUpdate?.title,
      currentStatus: taskBeforeUpdate?.status
    })

    try {
      // Convert display status to API status
      const statusMap = {
        'To Do': 'todo',
        'In Progress': 'in_progress',
        'Done': 'done'
      }
      const apiStatus = statusMap[newStatus] || newStatus.toLowerCase().replace(' ', '_')
      
      console.log(`Updating task ${taskId} status:`)
      console.log(`  Display: "${newStatus}"`)
      console.log(`  API format: "${apiStatus}"`)
      
      const response = await updateTaskStatus(taskId, apiStatus)
      console.log('Status update API response:', response)
      console.log('Response data:', response?.data || response)
      
      // Check if response contains updated task
      const updatedTask = response?.data || response
      if (updatedTask) {
        console.log('Updated task from response:', {
          id: updatedTask.id,
          title: updatedTask.title,
          status: updatedTask.status
        })
      }
      
      showSuccess('Task status updated successfully')
      setStatusDropdownId(null)
      
      // Force refresh tasks - wait for it to complete
      console.log('Calling onTaskUpdate to refresh tasks...')
      if (onTaskUpdate) {
        await onTaskUpdate()
        console.log('onTaskUpdate completed')
      } else {
        console.warn('onTaskUpdate callback is not available!')
      }
      
      // Additional refresh after delay to ensure API has fully processed
      setTimeout(async () => {
        console.log('Secondary refresh after 500ms delay...')
        if (onTaskUpdate) {
          await onTaskUpdate()
          console.log('Secondary refresh completed')
        }
      }, 500)
      
      console.log('=== STATUS UPDATE END ===')
    } catch (error) {
      console.error('=== STATUS UPDATE ERROR ===')
      console.error('Error updating task status:', error)
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        fullError: error
      })
      showError(error.response?.data?.message || error.message || 'Failed to update task status')
      setStatusDropdownId(null)
    }
  }

  const handleEditTask = (task) => {
    // Only owners can edit tasks
    if (!isOwner) {
      showError('Only the project owner can edit tasks')
      setOpenMenuId(null)
      return
    }
    setEditingTask(task)
    setNewTask({
      title: task.title || '',
      description: task.description || '',
      priority: task.priority || 'medium'
    })
    // Load existing assignees
    if (task.assignees && Array.isArray(task.assignees) && task.assignees.length > 0) {
      const assigneeIds = task.assignees.map(a => a.user?.id || a.user_id || a.id).filter(Boolean)
      setSelectedAssignees(assigneeIds)
    } else if (task.assignee_ids && Array.isArray(task.assignee_ids)) {
      setSelectedAssignees(task.assignee_ids)
    } else {
      setSelectedAssignees([])
    }
    // Set selected assignees from task
    if (task.assignee_ids && Array.isArray(task.assignee_ids)) {
      setSelectedAssignees(task.assignee_ids)
    } else {
      setSelectedAssignees([])
    }
    setShowTaskDialog(true)
    setOpenMenuId(null)
  }

  const handleDeleteTask = async (taskId) => {
    // Only owners can delete tasks
    if (!isOwner) {
      showError('Only the project owner can delete tasks')
      setOpenMenuId(null)
      return
    }

    // Find task for better confirmation message
    const task = tasks.find(t => t.id === taskId)
    const taskTitle = task?.title || 'this task'

    // Show beautiful confirmation dialog
    const confirmed = await showConfirm({
      title: 'Delete Task?',
      message: `Are you sure you want to permanently delete "${taskTitle}"? This action cannot be undone and will remove all associated data.`,
      confirmText: 'Delete Task',
      cancelText: 'Cancel',
      type: 'danger'
    })

    if (!confirmed) {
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
      showError(error.response?.data?.message || 'Failed to delete task')
    }
  }

  const handleSaveTask = async () => {
    if (!newTask.title.trim()) {
      showError('Task title is required')
      return
    }

    try {
      if (editingTask) {
        // Update existing task with assignees
        const updateData = {
          title: newTask.title,
          description: newTask.description,
          priority: newTask.priority
        }
        // Include assignee_ids (empty array clears all assignees)
        updateData.assignee_ids = selectedAssignees
        await updateTask(editingTask.id, updateData)
        showSuccess('Task updated successfully')
      } else {
        // Create new task with assignees
        const taskData = {
          project_id: projectId,
          title: newTask.title,
          description: newTask.description,
          status: 'todo',
          priority: newTask.priority
        }
        // Include assignee_ids if any are selected
        if (selectedAssignees.length > 0) {
          taskData.assignee_ids = selectedAssignees
        }
        await createTask(taskData)
        showSuccess('Task created successfully')
      }
      setShowTaskDialog(false)
      setEditingTask(null)
      setNewTask({ title: '', description: '', priority: 'medium' })
      setSelectedAssignees([])
      setShowAssigneeDropdown(false)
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
      if (statusDropdownId) {
        const button = buttonRefs.current[statusDropdownId]
        const dropdown = document.querySelector(`[data-status-dropdown="${statusDropdownId}"]`)
        if (button && !button.contains(event.target) && 
            dropdown && !dropdown.contains(event.target)) {
          setStatusDropdownId(null)
        }
      }
      if (showAssigneeDropdown) {
        const dropdown = document.querySelector('[data-assignee-dropdown]')
        if (assigneeButtonRef.current && !assigneeButtonRef.current.contains(event.target) &&
            dropdown && !dropdown.contains(event.target)) {
          setShowAssigneeDropdown(false)
        }
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [openMenuId, statusDropdownId, showAssigneeDropdown])


  const handleDragStart = (task, status) => {
    setDraggedTask({ task, status })
  }

  const handleDragOver = (e) => {
    e.preventDefault()
  }

  const handleDrop = async (targetStatus) => {
    if (!draggedTask) return

    const { task, status: sourceStatus } = draggedTask
    
    // Only owners can update task status via drag and drop
    if (!isOwner) {
      showError('Only the project owner can update task status')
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
      high: {
        border: 'border-l-red-500',
        bg: 'bg-gradient-to-r from-red-50/90 via-red-50/50 to-white dark:from-red-950/40 dark:via-red-950/20 dark:to-background',
        badge: 'bg-gradient-to-r from-red-500 via-rose-500 to-red-600 text-white shadow-red-500/30',
        glow: 'shadow-red-500/20',
        pulse: 'before:bg-red-500/20'
      },
      medium: {
        border: 'border-l-amber-500',
        bg: 'bg-gradient-to-r from-amber-50/90 via-amber-50/50 to-white dark:from-amber-950/40 dark:via-amber-950/20 dark:to-background',
        badge: 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white shadow-amber-500/30',
        glow: 'shadow-amber-500/20',
        pulse: 'before:bg-amber-500/20'
      },
      low: {
        border: 'border-l-emerald-500',
        bg: 'bg-gradient-to-r from-emerald-50/90 via-emerald-50/50 to-white dark:from-emerald-950/40 dark:via-emerald-950/20 dark:to-background',
        badge: 'bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-600 text-white shadow-emerald-500/30',
        glow: 'shadow-emerald-500/20',
        pulse: 'before:bg-emerald-500/20'
      }
    }
    return colors[priority] || colors.medium
  }

  const getStatusStyle = (status) => {
    const styles = {
      'To Do': {
        bg: 'bg-gradient-to-br from-slate-50 via-slate-100/90 to-white dark:from-slate-800/95 dark:via-slate-900/90 dark:to-slate-950',
        text: 'text-slate-700 dark:text-slate-200',
        border: 'border-slate-300/70 dark:border-slate-600/60',
        icon: 'text-slate-600 dark:text-slate-400',
        badge: 'bg-gradient-to-r from-slate-500 to-slate-600 text-white',
        glow: 'shadow-slate-200/60 dark:shadow-slate-900/40',
        iconBg: 'bg-gradient-to-br from-slate-400 to-slate-600 dark:from-slate-500 dark:to-slate-700'
      },
      'In Progress': {
        bg: 'bg-gradient-to-br from-blue-50 via-indigo-50/90 to-white dark:from-blue-950/70 dark:via-indigo-950/60 dark:to-slate-950',
        text: 'text-blue-700 dark:text-blue-300',
        border: 'border-blue-300/70 dark:border-blue-600/60',
        icon: 'text-blue-600 dark:text-blue-400',
        badge: 'bg-gradient-to-r from-blue-500 via-indigo-500 to-blue-600 text-white',
        glow: 'shadow-blue-200/60 dark:shadow-blue-900/40',
        iconBg: 'bg-gradient-to-br from-blue-500 to-indigo-600 dark:from-blue-400 dark:to-indigo-500'
      },
      'Done': {
        bg: 'bg-gradient-to-br from-emerald-50 via-green-50/90 to-white dark:from-emerald-950/70 dark:via-green-950/60 dark:to-slate-950',
        text: 'text-emerald-700 dark:text-emerald-300',
        border: 'border-emerald-300/70 dark:border-emerald-600/60',
        icon: 'text-emerald-600 dark:text-emerald-400',
        badge: 'bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-600 text-white',
        glow: 'shadow-emerald-200/60 dark:shadow-emerald-900/40',
        iconBg: 'bg-gradient-to-br from-emerald-500 to-green-600 dark:from-emerald-400 dark:to-green-500'
      }
    }
    return styles[status] || styles['To Do']
  }

  const getAssigneeName = (task) => {
    if (!task.assignee_ids || !Array.isArray(task.assignee_ids)) return null
    const assigneeId = task.assignee_ids[0]
    const member = members.find(m => (m.user?.id || m.user_id) === assigneeId)
    return member?.user?.full_name || member?.full_name || null
  }

  const getStatusLabel = (status) => {
    // Normalize the status first
    const normalized = normalizeStatus(status)
    const statusMap = {
      'todo': 'To Do',
      'in_progress': 'In Progress',
      'done': 'Done'
    }
    return statusMap[normalized] || status || 'To Do'
  }

  const canEditThisTask = (task) => {
    return isOwner
  }

  const canUpdateTaskStatus = (task) => {
    return isOwner
  }

  const TaskCard = ({ task, status }) => {
    const assigneeName = getAssigneeName(task)
    const currentStatusLabel = getStatusLabel(task.status || status)
    const canEdit = canEditThisTask(task)
    const canUpdateStatus = canUpdateTaskStatus(task)
    const priorityStyle = getPriorityColor(task.priority || 'medium')
    const statusStyle = getStatusStyle(currentStatusLabel)

    return (
      <motion.div
        draggable={canUpdateStatus}
        onDragStart={() => canUpdateStatus && handleDragStart(task, status)}
        whileHover={canUpdateStatus ? { scale: 1.02, y: -4 } : { scale: 1 }}
        whileDrag={canUpdateStatus ? { opacity: 0.6, scale: 0.95, rotate: 2 } : {}}
        className={`${canUpdateStatus ? "cursor-move" : "cursor-default"} overflow-visible`}
        transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      >
        <Card className={`mb-4 bg-white dark:bg-slate-900 shadow-lg hover:shadow-2xl ${canUpdateStatus ? 'hover:shadow-2xl hover:-translate-y-1' : ''} transition-all duration-300 group relative overflow-visible border border-gray-200/60 dark:border-gray-700/60 rounded-2xl backdrop-blur-sm`}>
          {/* Priority Indicator Bar */}
          <div className={`absolute top-0 left-0 right-0 h-1.5 rounded-t-2xl`} 
               style={{
                 background: task.priority === 'high' ? 'linear-gradient(90deg, #ef4444, #dc2626)' :
                            task.priority === 'medium' ? 'linear-gradient(90deg, #f59e0b, #d97706)' :
                            'linear-gradient(90deg, #10b981, #059669)'
               }}
          />
          
          {/* Subtle gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-transparent dark:from-white/5 dark:via-transparent pointer-events-none rounded-2xl" />
          
          <CardContent className="p-5 overflow-visible relative z-10">
            {/* Header Section */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1 min-w-0 pr-3">
                {/* Priority Badge */}
                <div className="mb-2.5">
                  <motion.span 
                    whileHover={{ scale: 1.05 }}
                    className={`${priorityStyle.badge} px-3 py-1 rounded-lg text-[11px] font-bold shadow-lg backdrop-blur-sm border border-white/20 inline-flex items-center gap-1.5`}
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-white/80 animate-pulse" />
                    {task.priority === 'high' ? 'High Priority' : task.priority === 'medium' ? 'Medium Priority' : 'Low Priority'}
                  </motion.span>
                </div>
                
                {/* Task Title */}
                <h4 className="font-bold text-gray-900 dark:text-white text-lg leading-tight mb-2 transition-colors duration-200 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                  {task.title}
                </h4>
                
                {/* Description */}
                {task.description && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 leading-relaxed">
                    {task.description}
                  </p>
                )}
              </div>
              
              {/* Edit/Delete menu - Only owners can edit/delete */}
              {isOwner && (
                <div className="relative flex-shrink-0" ref={el => menuRefs.current[task.id] = el}>
                  <motion.button
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={(e) => {
                      e.stopPropagation()
                      setOpenMenuId(openMenuId === task.id ? null : task.id)
                    }}
                    className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-all duration-200"
                  >
                    <MoreVertical className="w-5 h-5" />
                  </motion.button>

                  <AnimatePresence>
                    {openMenuId === task.id && (
                      <motion.div
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        className="absolute right-0 top-11 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl shadow-2xl z-50 min-w-[180px] overflow-hidden backdrop-blur-md"
                      >
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleEditTask(task)
                          }}
                          className="w-full text-left px-4 py-3 text-sm text-gray-700 dark:text-gray-300 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 dark:hover:from-blue-500/10 dark:hover:to-indigo-500/10 flex items-center gap-3 transition-all group/item"
                        >
                          <Edit2 className="w-4 h-4 group-hover/item:text-blue-600 dark:group-hover/item:text-blue-400 transition-colors" />
                          <span className="font-medium">Edit Task</span>
                        </button>
                        <div className="h-px bg-gray-200 dark:bg-gray-700" />
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteTask(task.id)
                          }}
                          className="w-full text-left px-4 py-3 text-sm text-red-600 dark:text-red-400 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 dark:hover:from-red-500/10 dark:hover:to-rose-500/10 flex items-center gap-3 transition-all group/item"
                        >
                          <Trash2 className="w-4 h-4 group-hover/item:scale-110 transition-transform" />
                          <span className="font-medium">Delete Task</span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {/* Divider */}
            <div className="h-px bg-gradient-to-r from-transparent via-gray-200 dark:via-gray-700 to-transparent my-4" />

            {/* Task Status Control */}
            {canUpdateStatus ? (
              <div className="mb-4 relative overflow-visible" style={{ zIndex: statusDropdownId === task.id ? 9999 : 'auto' }}>
                <div className="relative overflow-visible" ref={el => menuRefs.current[`status-${task.id}`] = el}>
                  {/* Label */}
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2 uppercase tracking-wider">
                    Status
                  </label>
                  
                  {/* Status Selector Button */}
                  <button
                    ref={el => buttonRefs.current[task.id] = el}
                    onClick={(e) => {
                      e.stopPropagation()
                      e.preventDefault()
                      if (statusDropdownId === task.id) {
                        setStatusDropdownId(null)
                      } else {
                        setStatusDropdownId(task.id)
                      }
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 text-sm font-semibold rounded-xl border-2 ${statusStyle.border} ${statusStyle.bg} ${statusStyle.text} hover:shadow-xl transition-all duration-300 cursor-pointer group/status ${
                      statusDropdownId === task.id 
                        ? 'ring-2 ring-offset-2 ring-blue-500/50 dark:ring-blue-400/50 shadow-lg scale-[1.02]' 
                        : 'hover:border-opacity-100 hover:shadow-lg hover:scale-[1.01]'
                    }`}
                    aria-label="Task Status - Change task status"
                    aria-expanded={statusDropdownId === task.id}
                    aria-haspopup="true"
                  >
                    <span className="flex items-center gap-3">
                      <div className={`flex items-center justify-center w-6 h-6 rounded-lg shadow-md transition-all ${statusStyle.iconBg} text-white group-hover/status:scale-110`}>
                        {currentStatusLabel === 'To Do' && <Circle className="w-4 h-4" strokeWidth={2.5} />}
                        {currentStatusLabel === 'In Progress' && <Clock className="w-4 h-4" strokeWidth={2.5} />}
                        {currentStatusLabel === 'Done' && <CheckCircle2 className="w-4 h-4" strokeWidth={2.5} />}
                      </div>
                      <span className="font-bold tracking-wide">{currentStatusLabel}</span>
                    </span>
                    <motion.div
                      animate={{ rotate: statusDropdownId === task.id ? 180 : 0 }}
                      transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                      className={`flex-shrink-0 transition-colors ${
                        currentStatusLabel === 'To Do' ? 'text-slate-600 dark:text-slate-400' :
                        currentStatusLabel === 'In Progress' ? 'text-blue-600 dark:text-blue-400' :
                        'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      <ChevronDown className="w-5 h-5" strokeWidth={2.5} />
                    </motion.div>
                  </button>

                  {/* Status Dropdown Menu */}
                  <AnimatePresence>
                    {statusDropdownId === task.id && (
                      <motion.div 
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        data-status-dropdown={task.id}
                        className="absolute z-[9999] w-full mt-2 bg-white dark:bg-slate-900 border-2 border-gray-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden backdrop-blur-md"
                        style={{ position: 'absolute', top: '100%', left: 0 }}
                        onClick={(e) => e.stopPropagation()}
                      >
                      {/* To Do Option */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          e.preventDefault()
                          handleStatusChange(task.id, 'To Do')
                        }}
                        className={`w-full flex items-center justify-between px-4 py-3 text-sm font-semibold transition-all border-b border-gray-200 dark:border-slate-700 first:rounded-t-xl hover:scale-[1.02] ${
                          currentStatusLabel === 'To Do'
                            ? 'bg-gradient-to-r from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-900 text-slate-900 dark:text-slate-100'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-gradient-to-r hover:from-slate-50 hover:to-slate-100 dark:hover:from-slate-800 dark:hover:to-slate-700'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <div className={`flex items-center justify-center w-5 h-5 rounded-lg ${
                            currentStatusLabel === 'To Do' 
                              ? 'bg-slate-600 dark:bg-slate-400' 
                              : 'bg-slate-300 dark:bg-slate-600'
                          }`}>
                            {currentStatusLabel === 'To Do' ? (
                              <Circle className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
                            ) : (
                              <div className="w-2 h-2 rounded-full bg-white" />
                            )}
                          </div>
                          <span className="font-bold">To Do</span>
                        </span>
                        {currentStatusLabel === 'To Do' && (
                          <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400" strokeWidth={2.5} />
                        )}
                      </button>
                      
                      {/* In Progress Option */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          e.preventDefault()
                          handleStatusChange(task.id, 'In Progress')
                        }}
                        className={`w-full flex items-center justify-between px-4 py-3 text-sm font-semibold transition-all border-b border-gray-200 dark:border-slate-700 hover:scale-[1.02] ${
                          currentStatusLabel === 'In Progress'
                            ? 'bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-blue-900/50 dark:to-indigo-900/50 text-blue-900 dark:text-blue-100'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 dark:hover:from-blue-900/30 dark:hover:to-indigo-900/30'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <div className={`flex items-center justify-center w-5 h-5 rounded-lg ${
                            currentStatusLabel === 'In Progress' 
                              ? 'bg-blue-600 dark:bg-blue-400' 
                              : 'bg-blue-300 dark:bg-blue-700'
                          }`}>
                            <Clock className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
                          </div>
                          <span className="font-bold">In Progress</span>
                        </span>
                        {currentStatusLabel === 'In Progress' && (
                          <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400" strokeWidth={2.5} />
                        )}
                      </button>
                      
                      {/* Done Option */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          e.preventDefault()
                          handleStatusChange(task.id, 'Done')
                        }}
                        className={`w-full flex items-center justify-between px-4 py-3 text-sm font-semibold transition-all last:rounded-b-xl hover:scale-[1.02] ${
                          currentStatusLabel === 'Done'
                            ? 'bg-gradient-to-r from-emerald-100 to-green-100 dark:from-emerald-900/50 dark:to-green-900/50 text-emerald-900 dark:text-emerald-100'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-gradient-to-r hover:from-emerald-50 hover:to-green-50 dark:hover:from-emerald-900/30 dark:hover:to-green-900/30'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <div className={`flex items-center justify-center w-5 h-5 rounded-lg ${
                            currentStatusLabel === 'Done' 
                              ? 'bg-emerald-600 dark:bg-emerald-400' 
                              : 'bg-emerald-300 dark:bg-emerald-700'
                          }`}>
                            <CheckCircle2 className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
                          </div>
                          <span className="font-bold">Done</span>
                        </span>
                        {currentStatusLabel === 'Done' && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" strokeWidth={2.5} />
                        )}
                      </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            ) : (
              // Read-only status display for non-owners
              <div className="mb-4">
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2 uppercase tracking-wider">
                  Status
                </label>
                <div className={`w-full flex items-center justify-between px-4 py-3 text-sm font-bold rounded-xl border-2 ${statusStyle.border} ${statusStyle.bg} ${statusStyle.text} opacity-75 cursor-not-allowed relative`}>
                  <span className="flex items-center gap-3">
                    <div className={`flex items-center justify-center w-6 h-6 rounded-lg shadow-md ${statusStyle.iconBg} text-white`}>
                      {currentStatusLabel === 'To Do' && <Circle className="w-4 h-4" strokeWidth={2.5} />}
                      {currentStatusLabel === 'In Progress' && <Clock className="w-4 h-4" strokeWidth={2.5} />}
                      {currentStatusLabel === 'Done' && <CheckCircle2 className="w-4 h-4" strokeWidth={2.5} />}
                    </div>
                    <span className="font-bold tracking-wide">{currentStatusLabel}</span>
                  </span>
                  <Lock className="w-4 h-4 text-gray-400" />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 px-1 flex items-center gap-1.5">
                  <Lock className="w-3 h-3" />
                  Only the project owner can update task status.
                </p>
              </div>
            )}

            {/* Footer with Assignee and Date */}
            <div className="flex items-center justify-between pt-3 mt-4 border-t border-gray-200/80 dark:border-gray-700/80">
              {assigneeName && (
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold shadow-md ring-2 ring-white/50 dark:ring-gray-800/50">
                    {assigneeName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Assigned to</span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white truncate max-w-[100px]">{assigneeName}</span>
                  </div>
                </div>
              )}
              {task.deadline && (
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300 bg-gradient-to-r from-gray-100/80 to-gray-50/80 dark:from-gray-800/80 dark:to-gray-900/80 px-3 py-2 rounded-lg shadow-sm border border-gray-200/50 dark:border-gray-700/50">
                  <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Deadline</span>
                    <span className="text-xs font-bold text-gray-900 dark:text-white">{new Date(task.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    )
  }

  const columns = [
    { 
      id: 'todo', 
      title: 'To Do', 
      icon: Circle, 
      color: 'text-slate-700 dark:text-slate-200',
      bg: 'bg-gradient-to-br from-slate-50 via-slate-100/80 to-white dark:from-slate-900/90 dark:via-slate-950/80 dark:to-slate-950',
      border: 'border-slate-200 dark:border-slate-700',
      badge: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200',
      iconBg: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
      countBg: 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200',
      gradient: 'from-slate-400 to-slate-600'
    },
    { 
      id: 'in_progress', 
      title: 'In Progress', 
      icon: Clock, 
      color: 'text-blue-700 dark:text-blue-300',
      bg: 'bg-gradient-to-br from-blue-50 via-indigo-50/80 to-white dark:from-blue-950/70 dark:via-indigo-950/60 dark:to-slate-950',
      border: 'border-blue-200 dark:border-blue-800',
      badge: 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300',
      iconBg: 'bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400',
      countBg: 'bg-blue-200 dark:bg-blue-800 text-blue-700 dark:text-blue-200',
      gradient: 'from-blue-400 to-indigo-600'
    },
    { 
      id: 'done', 
      title: 'Done', 
      icon: CheckCircle2, 
      color: 'text-emerald-700 dark:text-emerald-300',
      bg: 'bg-gradient-to-br from-emerald-50 via-green-50/80 to-white dark:from-emerald-950/70 dark:via-green-950/60 dark:to-slate-950',
      border: 'border-emerald-200 dark:border-emerald-800',
      badge: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300',
      iconBg: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400',
      countBg: 'bg-emerald-200 dark:bg-emerald-800 text-emerald-700 dark:text-emerald-200',
      gradient: 'from-emerald-400 to-green-600'
    }
  ]

  return (
    <div className="h-full">
      {/* Header Section */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <motion.h2 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight mb-2 flex items-center gap-3"
          >
            <Sparkles className="w-7 h-7 text-blue-500" />
            Tasks
          </motion.h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Manage and track your project tasks efficiently
          </p>
        </div>
        {/* Create Task button - Only for owners */}
        {isOwner && (
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button
              onClick={() => setShowTaskDialog(true)}
              className="bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 hover:from-blue-600 hover:via-indigo-600 hover:to-purple-700 text-white shadow-xl hover:shadow-2xl transition-all duration-300 font-semibold px-7 py-3 rounded-xl text-base"
            >
              <Plus className="w-5 h-5 mr-2" strokeWidth={2.5} />
              New Task
            </Button>
          </motion.div>
        )}
      </div>

      {/* Progress Section */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mb-6"
      >
        <Card className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300 overflow-hidden">
          <CardContent className="p-6">
            {/* Progress Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-purple-500 via-indigo-500 to-purple-600 shadow-lg">
                <BarChart3 className="w-5 h-5 text-white" strokeWidth={2.5} />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Progress</h3>
            </div>

            {/* Overall Progress */}
            <div className="mb-6 pb-6 border-b border-gray-200/60 dark:border-gray-700/60">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Overall Progress</span>
                <motion.span 
                  key={tasks.length > 0 ? Math.round((taskColumns.done.length / tasks.length) * 100) : 0}
                  initial={{ scale: 1.2 }}
                  animate={{ scale: 1 }}
                  className="text-2xl font-bold text-blue-600 dark:text-blue-400"
                >
                  {tasks.length > 0 
                    ? Math.round((taskColumns.done.length / tasks.length) * 100)
                    : 0}%
                </motion.span>
              </div>
              <div className="w-full h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden shadow-inner">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ 
                    width: tasks.length > 0 
                      ? `${(taskColumns.done.length / tasks.length) * 100}%` 
                      : '0%' 
                  }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full rounded-full shadow-md"
                  style={{
                    background: 'linear-gradient(to right, #60a5fa, #3b82f6, #f59e0b, #10b981, #059669)'
                  }}
                />
              </div>
            </div>

            {/* Status Indicators */}
            <div className="grid grid-cols-3 gap-6">
              {/* To Do */}
              <motion.div 
                className="text-center p-4 rounded-xl bg-blue-50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30 hover:shadow-md transition-all duration-300"
                whileHover={{ scale: 1.05 }}
              >
                <motion.div
                  key={taskColumns.todo.length}
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.1, type: "spring", stiffness: 200, damping: 15 }}
                  className="text-4xl font-bold text-blue-600 dark:text-blue-400 mb-2"
                >
                  {taskColumns.todo.length}
                </motion.div>
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">To Do</span>
              </motion.div>

              {/* In Progress */}
              <motion.div 
                className="text-center p-4 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 hover:shadow-md transition-all duration-300"
                whileHover={{ scale: 1.05 }}
              >
                <motion.div
                  key={taskColumns.in_progress.length}
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 15 }}
                  className="text-4xl font-bold text-amber-600 dark:text-amber-400 mb-2"
                >
                  {taskColumns.in_progress.length}
                </motion.div>
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">In Progress</span>
              </motion.div>

              {/* Done */}
              <motion.div 
                className="text-center p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 hover:shadow-md transition-all duration-300"
                whileHover={{ scale: 1.05 }}
              >
                <motion.div
                  key={taskColumns.done.length}
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.3, type: "spring", stiffness: 200, damping: 15 }}
                  className="text-4xl font-bold text-emerald-600 dark:text-emerald-400 mb-2"
                >
                  {taskColumns.done.length}
                </motion.div>
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Done</span>
              </motion.div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[calc(100%-180px)] overflow-auto pb-4">
        {columns.map((column, index) => {
          const Icon = column.icon
          const columnTasks = taskColumns[column.id] || []

          return (
            <motion.div
              key={column.id}
              onDragOver={handleDragOver}
              onDrop={() => handleDrop(column.id)}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
              className={`flex flex-col bg-white dark:bg-slate-900 border border-gray-200 dark:border-gray-700 rounded-xl p-4 min-h-[500px] shadow-md hover:shadow-lg transition-all duration-300 relative overflow-visible ${column.bg}`}
            >
              {/* Subtle gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-br from-white/50 via-transparent to-transparent dark:from-white/5 pointer-events-none rounded-xl" />
              
              {/* Column Header */}
              <div className={`flex items-center gap-2.5 mb-3 pb-3 border-b border-gray-200/60 dark:border-gray-700/60 relative z-10`}>
                <div className={`p-2 rounded-lg ${column.iconBg} shadow-sm transition-all duration-200 hover:scale-105`}>
                  <Icon className="w-4 h-4" strokeWidth={2.5} />
                </div>
                <h3 className={`font-bold text-base ${column.color} tracking-tight flex-1`}>{column.title}</h3>
                <motion.span 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2 + index * 0.1 }}
                  className={`${column.countBg} px-2.5 py-1 rounded-full text-[10px] font-bold shadow-sm min-w-[1.75rem] text-center`}
                >
                  {columnTasks.length}
                </motion.span>
              </div>

              {/* Tasks Container */}
              <div className="flex-1 space-y-3 overflow-y-auto overflow-x-visible pr-1 custom-scrollbar">
                <AnimatePresence mode="popLayout">
                  {columnTasks.map((task, taskIndex) => (
                    <motion.div
                      key={task.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ delay: taskIndex * 0.05 }}
                    >
                      <TaskCard task={task} status={column.id} />
                    </motion.div>
                  ))}
                </AnimatePresence>
                {columnTasks.length === 0 && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center py-12"
                  >
                    <div className="flex flex-col items-center gap-3">
                      <div className={`w-14 h-14 rounded-full ${column.iconBg} flex items-center justify-center shadow-sm`}>
                        <div className={`w-10 h-10 rounded-full border-2 ${column.border} flex items-center justify-center`}>
                          <Icon className={`w-5 h-5 ${column.color} opacity-40`} strokeWidth={2} />
                        </div>
                      </div>
                      <span className={`text-xs font-medium ${column.color} opacity-60`}>No tasks yet</span>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Create/Edit Task Dialog - No Card */}
      <AnimatePresence>
        {showTaskDialog && (
          <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-visible bg-black/50 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowTaskDialog(false)
              setEditingTask(null)
              setNewTask({ title: '', description: '', priority: 'medium' })
              setSelectedAssignees([])
              setShowAssigneeDropdown(false)
            }
          }}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-visible relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-700 p-6"
            style={{ maxHeight: '95vh', overflow: 'visible', zIndex: 51 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {editingTask ? 'Edit Task' : 'Create New Task'}
              </h2>
              <button
                onClick={() => {
                  setShowTaskDialog(false)
                  setEditingTask(null)
                  setNewTask({ title: '', description: '', priority: 'medium' })
                  setSelectedAssignees([])
                  setShowAssigneeDropdown(false)
                }}
                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {/* Content */}
            <div className="space-y-5 overflow-y-auto custom-scrollbar pr-2" style={{ maxHeight: 'calc(95vh - 180px)', overflowX: 'visible' }}>
            <div>
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 block">
                Task Title
              </label>
              <Input
                placeholder="Enter task title"
                value={newTask.title}
                onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                className="text-base"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 block">
                Description
              </label>
              <Textarea
                placeholder="Enter task description (optional)"
                value={newTask.description}
                onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                rows={4}
                className="text-base"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 block">
                Priority
              </label>
              <select
                value={newTask.priority}
                onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 dark:border-border rounded-lg bg-white dark:bg-background text-base"
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
              </select>
            </div>
            {/* Assignee Dropdown */}
            {isOwner && (
              <div className="relative overflow-visible" style={{ zIndex: showAssigneeDropdown ? 9999 : 'auto' }}>
                <div className="relative overflow-visible" ref={assigneeRef}>
                  {/* Label */}
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2 uppercase tracking-wider flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    {selectedAssignees.length > 1 ? 'Assignees' : 'Assignee'}
                  </label>
                  
                  {/* Assignee Selector Button */}
                  <button
                    ref={assigneeButtonRef}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      e.preventDefault()
                      setShowAssigneeDropdown(!showAssigneeDropdown)
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 text-sm font-semibold rounded-xl border-2 border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:shadow-xl transition-all duration-300 cursor-pointer group/assignee ${
                      showAssigneeDropdown 
                        ? 'ring-2 ring-offset-2 ring-blue-500/50 dark:ring-blue-400/50 shadow-lg scale-[1.02] border-blue-500 dark:border-blue-400' 
                        : 'hover:border-blue-500 hover:shadow-lg hover:scale-[1.01]'
                    }`}
                    aria-label="Task Assignees - Assign task to members"
                    aria-expanded={showAssigneeDropdown}
                    aria-haspopup="true"
                  >
                    <span className="flex items-center gap-3 flex-1 min-w-0">
                      {selectedAssignees.length > 0 ? (
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          {/* Show first 3 assignees as avatars */}
                          {selectedAssignees.slice(0, 3).map((assigneeId, idx) => {
                            const member = members.find(m => (m.user?.id || m.user_id) === assigneeId)
                            const assigneeName = member?.user?.full_name || member?.full_name || 'Unknown'
                            return (
                              <div key={assigneeId} className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 flex items-center justify-center flex-shrink-0 shadow-md" title={assigneeName}>
                                <span className="text-white font-bold text-xs">
                                  {assigneeName.charAt(0).toUpperCase()}
                                </span>
                              </div>
                            )
                          })}
                          {/* Show count if more than 3 */}
                          {selectedAssignees.length > 3 && (
                            <div className="w-6 h-6 rounded-lg bg-gray-200 dark:bg-gray-700 flex items-center justify-center flex-shrink-0 shadow-md">
                              <span className="text-gray-700 dark:text-gray-300 font-bold text-xs">
                                +{selectedAssignees.length - 3}
                              </span>
                            </div>
                          )}
                          <span className="font-bold tracking-wide text-gray-900 dark:text-white truncate ml-1">
                            {selectedAssignees.length === 1 
                              ? (() => {
                                  const member = members.find(m => (m.user?.id || m.user_id) === selectedAssignees[0])
                                  return member?.user?.full_name || member?.full_name || 'Unknown'
                                })()
                              : `${selectedAssignees.length} members selected`
                            }
                          </span>
                        </div>
                      ) : (
                        <>
                          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-md">
                            <User className="w-4 h-4 text-white" strokeWidth={2.5} />
                          </div>
                          <span className="font-bold tracking-wide text-gray-500 dark:text-gray-400">Unassigned</span>
                        </>
                      )}
                    </span>
                    <motion.div
                      animate={{ rotate: showAssigneeDropdown ? 180 : 0 }}
                      transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                      className="flex-shrink-0 transition-colors text-gray-400 dark:text-gray-500"
                    >
                      <ChevronDown className="w-5 h-5" strokeWidth={2.5} />
                    </motion.div>
                  </button>

                  {/* Assignee Dropdown Menu */}
                  <AnimatePresence>
                    {showAssigneeDropdown && (
                      <motion.div 
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        data-assignee-dropdown
                        className="absolute z-[9999] w-full mt-2 bg-white dark:bg-slate-900 border-2 border-gray-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden backdrop-blur-md"
                        style={{ position: 'absolute', top: '100%', left: 0 }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {/* Header with selection count */}
                        {selectedAssignees.length > 0 && (
                          <div className="px-4 py-2 bg-blue-50 dark:bg-blue-900/20 border-b border-gray-200 dark:border-slate-700">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                                {selectedAssignees.length} {selectedAssignees.length === 1 ? 'member' : 'members'} selected
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setShowAssigneeDropdown(false)
                                }}
                                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200"
                              >
                                Done
                              </button>
                            </div>
                          </div>
                        )}
                        {/* Unassigned Option */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            e.preventDefault()
                            setSelectedAssignees([])
                            setShowAssigneeDropdown(false)
                          }}
                          className={`w-full flex items-center justify-between px-4 py-3 text-sm font-semibold transition-all border-b border-gray-200 dark:border-slate-700 first:rounded-t-xl hover:scale-[1.02] ${
                            selectedAssignees.length === 0
                              ? 'bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-blue-900/50 dark:to-indigo-900/50 text-blue-900 dark:text-blue-100'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 dark:hover:from-slate-800 dark:hover:to-slate-700'
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <div className={`flex items-center justify-center w-5 h-5 rounded-lg ${
                              selectedAssignees.length === 0 
                                ? 'bg-blue-600 dark:bg-blue-400' 
                                : 'bg-gray-300 dark:bg-slate-600'
                            }`}>
                              {selectedAssignees.length === 0 ? (
                                <User className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
                              ) : (
                                <div className="w-2 h-2 rounded-full bg-white" />
                              )}
                            </div>
                            <span className="font-bold">Unassigned</span>
                          </span>
                          {selectedAssignees.length === 0 && (
                            <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400" strokeWidth={2.5} />
                          )}
                        </button>
                        
                        {/* Member Options */}
                        {members && members.length > 0 ? (
                          members.map((member, index) => {
                            const memberId = member.user?.id || member.user_id || member.id
                            const memberName = member.user?.full_name || member.full_name || 'Unknown'
                            const isSelected = selectedAssignees.includes(memberId) || selectedAssignees.includes(parseInt(memberId))
                            
                            return (
                              <button
                                key={memberId || `member-${index}`}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  e.preventDefault()
                                  if (isSelected) {
                                    // Remove this member from selection
                                    setSelectedAssignees(selectedAssignees.filter(id => id !== memberId && id !== parseInt(memberId)))
                                  } else {
                                    // Add this member to selection
                                    const memberIdNum = parseInt(memberId)
                                    setSelectedAssignees([...selectedAssignees.filter(id => id !== memberIdNum && id !== memberId), memberIdNum])
                                  }
                                  // Don't close dropdown to allow multiple selections
                                }}
                                className={`w-full flex items-center justify-between px-4 py-3 text-sm font-semibold transition-all ${
                                  index < members.length - 1 ? 'border-b border-gray-200 dark:border-slate-700' : ''
                                } last:rounded-b-xl hover:scale-[1.02] ${
                                  isSelected
                                    ? 'bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-blue-900/50 dark:to-indigo-900/50 text-blue-900 dark:text-blue-100'
                                    : 'text-slate-700 dark:text-slate-300 hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 dark:hover:from-slate-800 dark:hover:to-slate-700'
                                }`}
                              >
                                <span className="flex items-center gap-3">
                                  <div className={`flex items-center justify-center w-5 h-5 rounded-lg ${
                                    isSelected 
                                      ? 'bg-blue-600 dark:bg-blue-400' 
                                      : 'bg-gray-300 dark:bg-slate-600'
                                  }`}>
                                    {isSelected ? (
                                      <span className="text-white font-bold text-xs">
                                        {memberName.charAt(0).toUpperCase()}
                                      </span>
                                    ) : (
                                      <div className="w-2 h-2 rounded-full bg-white" />
                                    )}
                                  </div>
                                  <span className="font-bold">{memberName}</span>
                                </span>
                                {isSelected && (
                                  <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400" strokeWidth={2.5} />
                                )}
                              </button>
                            )
                          })
                        ) : (
                          <div className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                            <p className="text-sm font-medium">No members available</p>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            )}
            {!isOwner && (
              <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
                <p className="text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5" />
                  Only the project owner can create and edit tasks.
                </p>
              </div>
            )}
            </div>
            
            {/* Footer */}
            <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
              <Button 
                variant="outline" 
                onClick={() => {
                  setShowTaskDialog(false)
                  setEditingTask(null)
                  setNewTask({ title: '', description: '', priority: 'medium' })
                  setSelectedAssignees([])
                  setShowAssigneeDropdown(false)
                }}
                className="border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-gray-900 dark:hover:text-white"
              >
                Cancel
              </Button>
              <Button onClick={handleSaveTask} disabled={!isOwner} className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white">
                {editingTask ? 'Update Task' : 'Create Task'}
              </Button>
            </div>
          </motion.div>
        </motion.div>
        )}
      </AnimatePresence>

      {/* Beautiful Confirmation Dialog */}
      <ConfirmationDialog />
    </div>
  )
}

export default TasksTab
