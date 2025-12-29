import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Plus, Search, Briefcase, Users, Calendar, TrendingUp, Filter, Trash2, X, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog'
import AdminPageLayout from '@/layouts/AdminPageLayout'
import { getProjects, deleteProject } from '@/services/projectService'
import { getProjectMembers } from '@/services/projectService'
import { showSuccess, showError } from '@/lib/toast'

const ProjectsManagement = () => {
  const navigate = useNavigate()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [deleteDialog, setDeleteDialog] = useState({ open: false, project: null })
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadProjects()
  }, [currentPage, statusFilter, searchQuery])

  const loadProjects = async () => {
    setLoading(true)
    try {
      const data = await getProjects()
      
      const projectsWithStats = await Promise.all(
        data.map(async (project) => {
          try {
            const members = await getProjectMembers(project.id)
            const owners = members.filter((m) => m.role === 'owner')
            const collaborators = members.filter((m) => m.role === 'collaborator')
            const regularMembers = members.filter((m) => m.role === 'member')
            
            return {
              ...project,
              stats: {
                owners: owners.length,
                collaborators: collaborators.length,
                members: regularMembers.length,
                total: members.length,
              },
            }
          } catch (error) {
            return {
              ...project,
              stats: { owners: 0, collaborators: 0, members: 0, total: 0 },
            }
          }
        })
      )
      
      setProjects(projectsWithStats)
    } catch (error) {
      console.error('Error loading projects:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredProjects = projects.filter((project) => {
    const matchesSearch = 
      project.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.description?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'all' || project.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const stats = {
    total: projects.length,
    active: projects.filter((p) => p.status === 'active').length,
    completed: projects.filter((p) => p.status === 'completed').length,
    totalMembers: projects.reduce((sum, p) => sum + (p.stats?.total || 0), 0),
  }

  const getStatusBadge = (status) => {
    const badges = {
      active: 'bg-green-100 dark:bg-green-500/20 text-green-800 dark:text-green-300',
      completed: 'bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300',
      paused: 'bg-yellow-100 dark:bg-yellow-500/20 text-yellow-800 dark:text-yellow-300',
      cancelled: 'bg-red-100 dark:bg-red-500/20 text-red-800 dark:text-red-300',
    }
    return badges[status] || badges.active
  }

  const getProgressColor = (progress) => {
    if (progress >= 100) return 'bg-green-500'
    if (progress >= 50) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  const handleDeleteClick = (e, project) => {
    e.stopPropagation() // Prevent card navigation
    setDeleteDialog({ open: true, project })
  }

  const handleDeleteConfirm = async () => {
    if (!deleteDialog.project) return

    setDeleting(true)
    try {
      await deleteProject(deleteDialog.project.id)
      showSuccess('Project deleted successfully')
      setDeleteDialog({ open: false, project: null })
      // Reload projects list
      loadProjects()
    } catch (error) {
      console.error('Error deleting project:', error)
      showError(error.response?.data?.message || 'Failed to delete project. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  const handleDeleteCancel = () => {
    if (!deleting) {
      setDeleteDialog({ open: false, project: null })
    }
  }

  return (
    <AdminPageLayout
      title="Projects Management"
      headerActions={
        <Button
          onClick={() => navigate('/projects/create')}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Project
        </Button>
      }
    >
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="admin-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Total Projects</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{stats.total}</p>
              </div>
              <div className="p-3 bg-blue-100 dark:bg-blue-500/20 rounded-lg">
                <Briefcase className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="admin-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Active</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{stats.active}</p>
              </div>
              <div className="p-3 bg-green-100 dark:bg-green-500/20 rounded-lg">
                <TrendingUp className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="admin-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Completed</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{stats.completed}</p>
              </div>
              <div className="p-3 bg-purple-100 dark:bg-purple-500/20 rounded-lg">
                <Calendar className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="admin-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Total Members</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{stats.totalMembers}</p>
              </div>
              <div className="p-3 bg-orange-100 dark:bg-orange-500/20 rounded-lg">
                <Users className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="admin-card mb-6">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects..."
                className="pl-10 bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 bg-white dark:bg-background border border-gray-200 dark:border-border rounded-md text-gray-900 dark:text-foreground text-sm"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="paused">Paused</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Projects Grid */}
      {loading ? (
        <div className="text-center py-12 text-gray-500 dark:text-foreground/70">Loading projects...</div>
      ) : filteredProjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map((project, index) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card 
                className="admin-card hover:shadow-lg transition-all cursor-pointer group relative"
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground mb-2 line-clamp-2">
                        {project.title}
                      </CardTitle>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(project.status)}`}>
                        {project.status || 'active'}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => handleDeleteClick(e, project)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity ml-2 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-500/20 dark:text-red-400"
                      title="Delete project"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 dark:text-foreground/70 mb-4 line-clamp-2 min-h-[40px]">
                    {project.description || 'No description'}
                  </p>
                  
                  {/* Stats */}
                  <div className="flex items-center gap-4 mb-4 text-sm">
                    <div className="flex items-center gap-1.5 text-gray-600 dark:text-foreground/70">
                      <Users className="w-4 h-4" />
                      <span>{project.stats?.total || 0} members</span>
                    </div>
                    {project.created_at && (
                      <div className="flex items-center gap-1.5 text-gray-600 dark:text-foreground/70">
                        <Calendar className="w-4 h-4" />
                        <span>{new Date(project.created_at).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>

                  {/* Progress Bar */}
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-gray-600 dark:text-foreground/70">Progress</span>
                      <span className="font-semibold text-gray-900 dark:text-foreground">
                        {project.progress || 0}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-secondary rounded-full h-2">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${project.progress || 0}%` }}
                        transition={{ duration: 0.8 }}
                        className={`h-2 rounded-full ${getProgressColor(project.progress || 0)}`}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      ) : (
        <Card className="admin-card">
          <CardContent className="py-12">
            <div className="text-center">
              <Briefcase className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-foreground/30" />
              <p className="text-gray-500 dark:text-foreground/70">No projects found</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialog.open} onOpenChange={handleDeleteCancel}>
        <DialogContent className="sm:max-w-[450px] bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 border-red-500/30 shadow-2xl">
          <DialogClose className="text-white/70 hover:text-white" />
          <DialogHeader className="text-center">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
              className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-red-500/20 to-red-600/20 ring-4 ring-red-500/20"
            >
              <AlertTriangle className="h-10 w-10 text-red-500" />
            </motion.div>
            <DialogTitle className="text-2xl font-bold text-white mb-2">
              Delete Project?
            </DialogTitle>
            <DialogDescription className="text-white/80 text-base">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-white">
                "{deleteDialog.project?.title}"
              </span>
              ?
              <br />
              <span className="text-red-400 font-medium mt-2 block">
                This action cannot be undone. All project data, members, and related information will be permanently deleted.
              </span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-2 mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={handleDeleteCancel}
              disabled={deleting}
              className="w-full sm:w-auto border-gray-500 text-gray-200 hover:bg-gray-700 hover:text-white hover:border-gray-400 transition-all bg-gray-800/50"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleDeleteConfirm}
              disabled={deleting}
              className="w-full sm:w-auto bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {deleting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Project
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminPageLayout>
  )
}

export default ProjectsManagement
