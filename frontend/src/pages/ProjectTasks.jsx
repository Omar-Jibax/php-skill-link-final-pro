import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  Search,
  MoreVertical,
  Plus,
  MessageCircle,
  Calendar,
  User,
  Filter,
  LayoutGrid,
  List,
  Clock,
  CheckCircle2,
  Circle,
  AlertCircle,
  Flag,
  Users,
  ChevronRight
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import BottomNav from '@/components/layout/BottomNav'
import { getProjectTasks, updateTaskStatus } from '@/services/taskService'
import { getProject } from '@/services/projectService'
import { useAuth } from '@/hooks/useAuth'
import { showSuccess, showError } from '@/lib/toast'

const statusColumns = [
  {
    id: 'todo',
    label: 'To Do',
    color: 'bg-blue-500',
    lightColor: 'bg-blue-50 dark:bg-blue-500/10',
    borderColor: 'border-blue-200 dark:border-blue-500/30',
    textColor: 'text-blue-700 dark:text-blue-300',
    icon: Circle,
    gradient: 'from-blue-500 to-blue-600'
  },
  {
    id: 'in_progress',
    label: 'In Progress',
    color: 'bg-yellow-500',
    lightColor: 'bg-yellow-50 dark:bg-yellow-500/10',
    borderColor: 'border-yellow-200 dark:border-yellow-500/30',
    textColor: 'text-yellow-700 dark:text-yellow-300',
    icon: Clock,
    gradient: 'from-yellow-500 to-orange-500'
  },
  {
    id: 'done',
    label: 'Done',
    color: 'bg-green-500',
    lightColor: 'bg-green-50 dark:bg-green-500/10',
    borderColor: 'border-green-200 dark:border-green-500/30',
    textColor: 'text-green-700 dark:text-green-300',
    icon: CheckCircle2,
    gradient: 'from-green-500 to-emerald-500'
  },
]

const ProjectTasks = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [project, setProject] = useState(null)
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('kanban')
  const [searchQuery, setSearchQuery] = useState('')
  const [draggedTask, setDraggedTask] = useState(null)

  useEffect(() => {
    loadData()
  }, [id])

  const loadData = async () => {
    setLoading(true)
    try {
      const [projectData, tasksData] = await Promise.all([
        getProject(id),
        getProjectTasks(id),
      ])
      setProject(projectData)
      setTasks(tasksData || [])
    } catch (error) {
      console.error('Error loading data:', error)
      setTasks([])
    } finally {
      setLoading(false)
    }
  }

  // Normalize task status to handle different formats
  const normalizeStatus = (status) => {
    if (!status) return 'todo'
    const normalized = String(status).toLowerCase().trim()
    if (normalized === 'todo' || normalized === 'to do' || normalized === 'to_do') return 'todo'
    if (normalized === 'in_progress' || normalized === 'inprogress' || normalized === 'in progress') return 'in_progress'
    if (normalized === 'done' || normalized === 'completed' || normalized === 'complete') return 'done'
    return normalized
  }

  const getTasksByStatus = (status) => {
    let filtered = tasks.filter((task) => {
      const normalized = normalizeStatus(task.status)
      return normalized === status
    })
    if (searchQuery) {
      filtered = filtered.filter(task =>
        task.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }
    return filtered
  }

  const handleTaskClick = (taskId) => {
    navigate(`/projects/${id}/tasks/${taskId}`)
  }

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await updateTaskStatus(taskId, newStatus)
      setTasks(tasks.map((task) => (task.id === taskId ? { ...task, status: newStatus } : task)))
      showSuccess('Task status updated!')
    } catch (error) {
      console.error('Error updating task status:', error)
      showError(error.message || 'Failed to update task')
    }
  }

  const handleDragStart = (task) => {
    setDraggedTask(task)
  }

  const handleDragOver = (e) => {
    e.preventDefault()
  }

  const handleDrop = (e, newStatus) => {
    e.preventDefault()
    if (draggedTask && draggedTask.status !== newStatus) {
      handleStatusChange(draggedTask.id, newStatus)
    }
    setDraggedTask(null)
  }

  const getPriorityColor = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'high':
        return 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-500/30'
      case 'medium':
        return 'bg-yellow-100 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-500/30'
      case 'low':
        return 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/30'
      default:
        return 'bg-gray-100 dark:bg-gray-500/20 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-500/30'
    }
  }

  const isOverdue = (dueDate) => {
    if (!dueDate) return false
    return new Date(dueDate) < new Date() && new Date(dueDate).toDateString() !== new Date().toDateString()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-background flex items-center justify-center pb-20 md:pb-0">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-foreground/70">Loading tasks...</p>
        </div>
      </div>
    )
  }

  const totalTasks = tasks.length
  const completedTasks = tasks.filter(t => normalizeStatus(t.status) === 'done').length

  // Authorization: check if current user is the project owner
  const isOwner = project?.owner_id === user?.id || project?.owner_id === parseInt(user?.id)

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-background pb-20 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white dark:bg-background border-b border-gray-200 dark:border-border shadow-sm">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(`/projects/${id}`)}
                className="text-gray-600 dark:text-foreground hover:bg-gray-100 dark:hover:bg-secondary"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-foreground">
                  {project?.title || 'Tasks'}
                </h1>
                <p className="text-sm text-gray-600 dark:text-foreground/70">
                  {completedTasks} of {totalTasks} tasks completed
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isOwner && (
                <Button
                  onClick={() => navigate(`/projects/${id}/tasks/new`)}
                  className="bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg transition-all"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  New Task
                </Button>
              )}
              <Button variant="ghost" size="icon" className="text-gray-600 dark:text-foreground">
                <MoreVertical className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* Search and View Toggle */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks..."
                className="pl-10 bg-white dark:bg-background border-gray-200 dark:border-border"
              />
            </div>
            <div className="flex items-center gap-2 bg-gray-100 dark:bg-secondary rounded-lg p-1">
              <Button
                variant={view === 'kanban' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setView('kanban')}
                className={view === 'kanban' ? 'bg-white dark:bg-background shadow-sm' : ''}
              >
                <LayoutGrid className="w-4 h-4" />
              </Button>
              <Button
                variant={view === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setView('list')}
                className={view === 'list' ? 'bg-white dark:bg-background shadow-sm' : ''}
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="px-6 py-6">
        {view === 'kanban' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {statusColumns.map((column) => {
              const columnTasks = getTasksByStatus(column.id)
              const Icon = column.icon

              return (
                <div
                  key={column.id}
                  className="flex flex-col"
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, column.id)}
                >
                  {/* Column Header */}
                  <div className={`${column.lightColor} ${column.borderColor} border-2 rounded-t-lg p-4 mb-4 shadow-sm`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 ${column.color} rounded-lg shadow-sm`}>
                          <Icon className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h3 className={`font-semibold ${column.textColor} text-lg`}>
                            {column.label}
                          </h3>
                          <p className="text-xs text-gray-600 dark:text-foreground/70">
                            {columnTasks.length} {columnTasks.length === 1 ? 'task' : 'tasks'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Tasks Container */}
                  <div className="flex-1 space-y-3 min-h-[400px] pb-4">
                    <AnimatePresence>
                      {columnTasks.map((task, index) => (
                        <motion.div
                          key={task.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          transition={{ delay: index * 0.05 }}
                          draggable
                          onDragStart={() => handleDragStart(task)}
                          className="cursor-move"
                        >
                          <Card
                            className="admin-card shadow-md hover:shadow-xl transition-all duration-200 cursor-pointer border-l-4 border-l-transparent hover:border-l-blue-500 group"
                            onClick={() => handleTaskClick(task.id)}
                          >
                            <CardContent className="p-4">
                              {/* Task Title */}
                              <h4 className="font-semibold text-gray-900 dark:text-foreground mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                {task.title || 'Untitled Task'}
                              </h4>

                              {/* Task Description */}
                              {task.description && (
                                <p className="text-sm text-gray-600 dark:text-foreground/70 mb-3 line-clamp-2">
                                  {task.description}
                                </p>
                              )}

                              {/* Task Meta */}
                              <div className="flex items-center justify-between flex-wrap gap-2">
                                <div className="flex items-center gap-3 flex-wrap">
                                  {/* Priority */}
                                  {task.priority && (
                                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border ${getPriorityColor(task.priority)}`}>
                                      <Flag className="w-3 h-3" />
                                      {task.priority}
                                    </span>
                                  )}

                                  {/* Due Date */}
                                  {task.due_date && (
                                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium ${isOverdue(task.due_date)
                                      ? 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-500/30'
                                      : 'bg-gray-100 dark:bg-gray-500/20 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-500/30'
                                      }`}>
                                      <Calendar className="w-3 h-3" />
                                      {new Date(task.due_date).toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                      })}
                                    </span>
                                  )}
                                </div>

                                {/* Task Actions */}
                                <div className="flex items-center gap-2">
                                  {task.comments_count > 0 && (
                                    <div className="flex items-center gap-1 text-gray-600 dark:text-foreground/70">
                                      <MessageCircle className="w-4 h-4" />
                                      <span className="text-xs">{task.comments_count}</span>
                                    </div>
                                  )}
                                  {task.assignees && task.assignees.length > 0 && (
                                    <div className="flex -space-x-2">
                                      {task.assignees.slice(0, 3).map((assignee, idx) => (
                                        <div
                                          key={idx}
                                          className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 border-2 border-white dark:border-background flex items-center justify-center text-white text-xs font-semibold shadow-sm"
                                          title={assignee.name || 'Assignee'}
                                        >
                                          {assignee.name?.charAt(0) || 'U'}
                                        </div>
                                      ))}
                                      {task.assignees.length > 3 && (
                                        <div className="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-700 border-2 border-white dark:border-background flex items-center justify-center text-gray-600 dark:text-foreground text-xs font-semibold">
                                          +{task.assignees.length - 3}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </AnimatePresence>

                    {/* Empty State */}
                    {columnTasks.length === 0 && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed border-gray-200 dark:border-border rounded-lg"
                      >
                        <Icon className="w-12 h-12 text-gray-300 dark:text-foreground/30 mb-3" />
                        <p className="text-sm text-gray-500 dark:text-foreground/70 mb-2">
                          No {column.label.toLowerCase()} tasks
                        </p>
                        {column.id === 'todo' && isOwner && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/projects/${id}/tasks/new`)}
                            className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
                          >
                            <Plus className="w-4 h-4 mr-1" />
                            Add task
                          </Button>
                        )}
                      </motion.div>
                    )}

                    {/* Add Task Button for To Do Column */}
                    {column.id === 'todo' && columnTasks.length > 0 && isOwner && (
                      <Button
                        variant="outline"
                        className="w-full border-dashed border-gray-300 dark:border-border text-gray-600 dark:text-foreground/70 hover:bg-gray-50 dark:hover:bg-secondary/50 hover:border-blue-500 dark:hover:border-blue-500 transition-all"
                        onClick={() => navigate(`/projects/${id}/tasks/new`)}
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Add task
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="space-y-3">
            {tasks.length > 0 ? (
              tasks
                .filter(task => {
                  if (!searchQuery) return true
                  return task.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    task.description?.toLowerCase().includes(searchQuery.toLowerCase())
                })
                .map((task, index) => (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card
                      className="admin-card shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => handleTaskClick(task.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h4 className="font-semibold text-gray-900 dark:text-foreground">
                                {task.title || 'Untitled Task'}
                              </h4>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${task.status === 'todo' ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300' :
                                task.status === 'in_progress' ? 'bg-yellow-100 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-300' :
                                  'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-300'
                                }`}>
                                {task.status === 'todo' ? 'To Do' :
                                  task.status === 'in_progress' ? 'In Progress' : 'Done'}
                              </span>
                            </div>
                            {task.description && (
                              <p className="text-sm text-gray-600 dark:text-foreground/70 mb-3 line-clamp-2">
                                {task.description}
                              </p>
                            )}
                            <div className="flex items-center gap-3 flex-wrap">
                              {task.priority && (
                                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border ${getPriorityColor(task.priority)}`}>
                                  <Flag className="w-3 h-3" />
                                  {task.priority}
                                </span>
                              )}
                              {task.due_date && (
                                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium ${isOverdue(task.due_date)
                                  ? 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300'
                                  : 'bg-gray-100 dark:bg-gray-500/20 text-gray-700 dark:text-gray-300'
                                  }`}>
                                  <Calendar className="w-3 h-3" />
                                  {new Date(task.due_date).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))
            ) : (
              <div className="text-center py-16">
                <Circle className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-foreground/30" />
                <p className="text-gray-600 dark:text-foreground/70 mb-4">No tasks yet</p>
                {isOwner && (
                  <Button
                    onClick={() => navigate(`/projects/${id}/tasks/new`)}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create Your First Task
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  )
}

export default ProjectTasks
