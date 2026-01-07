import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Search, Plus, Edit, Trash2, Shield, Users, Lock, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog'
import AdminPageLayout from '@/layouts/AdminPageLayout'
import { getRoles, createRole, updateRole, deleteRole } from '@/services/adminService'

const RolesPermissions = () => {
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showRoleDialog, setShowRoleDialog] = useState(false)
  const [editingRole, setEditingRole] = useState(null)
  const [roleLevelFilter, setRoleLevelFilter] = useState('all')
  const [deleteDialog, setDeleteDialog] = useState({ open: false, roleId: null, role: null })
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadRoles()
  }, [])

  const loadRoles = async () => {
    setLoading(true)
    try {
      const data = await getRoles()
      setRoles(data)
    } catch (error) {
      console.error('Error loading roles:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateRole = () => {
    setEditingRole(null)
    setShowRoleDialog(true)
  }

  const handleEditRole = (role) => {
    setEditingRole(role)
    setShowRoleDialog(true)
  }

  const handleDeleteRole = (role) => {
    setDeleteDialog({ open: true, roleId: role.id, role })
  }

  const confirmDeleteRole = async () => {
    if (!deleteDialog.roleId) return

    setDeleting(true)
    try {
      await deleteRole(deleteDialog.roleId)
      setRoles(roles.filter((r) => r.id !== deleteDialog.roleId))
      setDeleteDialog({ open: false, roleId: null, role: null })
    } catch (error) {
      console.error('Error deleting role:', error)
      alert(error.message || 'Failed to delete role')
    } finally {
      setDeleting(false)
    }
  }

  const filteredRoles = roles.filter((role) => {
    const matchesSearch = role.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         role.description?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesLevel = roleLevelFilter === 'all' || role.role_level?.toString() === roleLevelFilter
    return matchesSearch && matchesLevel
  })

  const getRoleLevelBadge = (level) => {
    const colors = {
      1: 'bg-red-100 dark:bg-red-500/20 text-red-800 dark:text-red-300',
      2: 'bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300',
      3: 'bg-green-100 dark:bg-green-500/20 text-green-800 dark:text-green-300',
    }
    return colors[level] || colors[3]
  }

  const getRoleLevelName = (level) => {
    const names = {
      1: 'Admin',
      2: 'Mentor',
      3: 'Student',
    }
    return names[level] || 'Unknown'
  }

  return (
    <AdminPageLayout
      title="Roles & Permissions"
      headerActions={
        <Button
          onClick={handleCreateRole}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Role
        </Button>
      }
    >
      {/* Filters */}
      <Card className="admin-card mb-6">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search roles..."
                className="pl-10 bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground"
              />
            </div>
            <select
              value={roleLevelFilter}
              onChange={(e) => setRoleLevelFilter(e.target.value)}
              className="px-4 py-2 bg-white dark:bg-background border border-gray-200 dark:border-border rounded-md text-gray-900 dark:text-foreground text-sm"
            >
              <option value="all">All Levels</option>
              <option value="1">Level 1 (Admin)</option>
              <option value="2">Level 2 (Mentor)</option>
              <option value="3">Level 3 (Student)</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Roles Grid */}
      {loading ? (
        <div className="text-center py-12 text-gray-500 dark:text-foreground/70">Loading roles...</div>
      ) : filteredRoles.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRoles.map((role, index) => (
            <motion.div
              key={role.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="admin-card hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-3 rounded-lg ${
                        role.role_level === 1 
                          ? 'bg-red-100 dark:bg-red-500/20' 
                          : role.role_level === 2
                          ? 'bg-blue-100 dark:bg-blue-500/20'
                          : 'bg-green-100 dark:bg-green-500/20'
                      }`}>
                        <Shield className={`w-6 h-6 ${
                          role.role_level === 1 
                            ? 'text-red-600 dark:text-red-400' 
                            : role.role_level === 2
                            ? 'text-blue-600 dark:text-blue-400'
                            : 'text-green-600 dark:text-green-400'
                        }`} />
                      </div>
                      <div className="flex-1">
                        <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground mb-1">
                          {role.name}
                        </CardTitle>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleLevelBadge(role.role_level)}`}>
                          Level {role.role_level} - {getRoleLevelName(role.role_level)}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 dark:text-foreground/70 mb-4 min-h-[40px]">
                    {role.description || 'No description provided'}
                  </p>
                  {role.created_at && (
                    <p className="text-xs text-gray-500 dark:text-foreground/50 mb-4">
                      Created: {new Date(role.created_at).toLocaleDateString()}
                    </p>
                  )}
                  <div className="flex items-center gap-2 pt-4 border-t border-gray-200 dark:border-border">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditRole(role)}
                      className="flex-1 border-gray-200 dark:border-border text-gray-700 dark:text-foreground hover:bg-gray-50 dark:hover:bg-secondary"
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteRole(role)}
                      className="border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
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
              <Shield className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-foreground/30" />
              <p className="text-gray-500 dark:text-foreground/70">No roles found</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Role Dialog */}
      <RoleDialog
        open={showRoleDialog}
        onOpenChange={setShowRoleDialog}
        role={editingRole}
        onSave={loadRoles}
      />

      {/* Beautiful Delete Confirmation Dialog */}
      <Dialog open={deleteDialog.open} onOpenChange={(open) => !open && !deleting && setDeleteDialog({ open: false, roleId: null, role: null })}>
        <DialogContent className="sm:max-w-[500px] bg-white dark:bg-gray-800 border-0 shadow-2xl">
          <DialogClose className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200" />
          <DialogHeader className="text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
              className="mx-auto mb-4 w-20 h-20 rounded-full bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center shadow-lg"
            >
              <AlertTriangle className="w-10 h-10 text-white" />
            </motion.div>
            <DialogTitle className="text-2xl font-bold text-gray-900 dark:text-white text-center">
              Delete Role?
            </DialogTitle>
            <DialogDescription className="text-center mt-2 text-gray-600 dark:text-gray-300">
              This action cannot be undone. This will permanently delete the role and all associated permissions.
            </DialogDescription>
          </DialogHeader>

          {deleteDialog.role && (
            <div className="py-6 px-2">
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0">
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                      deleteDialog.role.role_level === 1 
                        ? 'bg-red-100 dark:bg-red-500/20' 
                        : deleteDialog.role.role_level === 2
                        ? 'bg-blue-100 dark:bg-blue-500/20'
                        : 'bg-green-100 dark:bg-green-500/20'
                    }`}>
                      <Shield className={`w-6 h-6 ${
                        deleteDialog.role.role_level === 1 
                          ? 'text-red-600 dark:text-red-400' 
                          : deleteDialog.role.role_level === 2
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-green-600 dark:text-green-400'
                      }`} />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {deleteDialog.role.name}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      Level {deleteDialog.role.role_level} - {getRoleLevelName(deleteDialog.role.role_level)}
                    </p>
                    {deleteDialog.role.description && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                        {deleteDialog.role.description}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
                <p className="text-sm text-yellow-800 dark:text-yellow-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>
                    All users assigned to this role may lose access. Please reassign users to another role before deleting.
                  </span>
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteDialog({ open: false, roleId: null, role: null })}
              disabled={deleting}
              className="w-full sm:w-auto border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={confirmDeleteRole}
              disabled={deleting}
              className="w-full sm:w-auto bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white shadow-lg hover:shadow-xl transition-all disabled:opacity-50"
            >
              {deleting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2 inline-block" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2 inline-block" />
                  Delete Role
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminPageLayout>
  )
}

const RoleDialog = ({ open, onOpenChange, role, onSave }) => {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [roleLevel, setRoleLevel] = useState('1')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (role) {
      setName(role.name || '')
      setDescription(role.description || '')
      setRoleLevel(role.role_level?.toString() || '1')
    } else {
      setName('')
      setDescription('')
      setRoleLevel('1')
    }
  }, [role, open])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const roleData = {
        name,
        description,
        role_level: parseInt(roleLevel),
      }

      if (role) {
        await updateRole(role.id, roleData)
      } else {
        await createRole(roleData)
      }

      onSave()
      onOpenChange(false)
    } catch (error) {
      console.error('Error saving role:', error)
      alert(error.message || 'Failed to save role')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white dark:bg-background">
        <DialogHeader>
          <DialogTitle className="text-gray-900 dark:text-foreground">
            {role ? 'Edit Role' : 'Create Role'}
          </DialogTitle>
          <DialogDescription className="text-gray-600 dark:text-foreground/70">
            {role ? 'Update role information' : 'Create a new role with permissions'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
              Role Name
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground"
              placeholder="Enter role name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
              Description
            </label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground"
              placeholder="Enter role description"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
              Role Level
            </label>
            <select
              value={roleLevel}
              onChange={(e) => setRoleLevel(e.target.value)}
              className="w-full bg-white dark:bg-background border border-gray-200 dark:border-border rounded-md px-3 py-2 text-gray-900 dark:text-foreground"
            >
              <option value="1">Level 1 - Admin</option>
              <option value="2">Level 2 - Mentor</option>
              <option value="3">Level 3 - Student</option>
            </select>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-gray-200 dark:border-border"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="bg-blue-600 hover:bg-blue-700">
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default RolesPermissions
