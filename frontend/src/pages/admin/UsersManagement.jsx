import { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Plus, Search, User, Check, MoreVertical, Edit, Trash2, Mail, Shield, Calendar, AlertTriangle, XCircle, Eye, EyeOff, GraduationCap, Lock, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog'
import AdminPageLayout from '@/layouts/AdminPageLayout'
import { getUsersAdmin, deleteUser, toggleUserVerification, createUser, getRoles, getUserStats } from '@/services/adminService'
import { useAuth } from '@/hooks/useAuth'
import { showError, showSuccess } from '@/lib/toast'

const UsersManagement = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [verifiedFilter, setVerifiedFilter] = useState('all')
  const [selectedUsers, setSelectedUsers] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const itemsPerPage = 10
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    verified: 0,
    newToday: 0
  })
  const [deleteDialog, setDeleteDialog] = useState({ open: false, userId: null, userName: null, userEmail: null })
  const [verifyDialog, setVerifyDialog] = useState({ open: false, userId: null, userName: null, action: null, currentStatus: null })
  const [deleting, setDeleting] = useState(false)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [creating, setCreating] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [roles, setRoles] = useState([])
  const [userForm, setUserForm] = useState({
    full_name: '',
    email: '',
    password: '',
    username: '',
    university: '',
    role_id: '',
    status: 'active',
    is_verified: false
  })

  useEffect(() => {
    loadUsers()
    loadStats()
  }, [currentPage, statusFilter, verifiedFilter, searchQuery])

  useEffect(() => {
    if (showCreateDialog) {
      loadRoles()
    }
  }, [showCreateDialog])

  const loadUsers = async () => {
    setLoading(true)
    try {
      const filters = {
        page: currentPage,
        per_page: itemsPerPage,
        search: searchQuery || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        verified: verifiedFilter !== 'all' ? verifiedFilter === 'verified' : undefined,
      }
      const data = await getUsersAdmin(filters)
      setUsers(Array.isArray(data) ? data : data.users || [])
      setTotalPages(data.total_pages || Math.ceil((data.total || data.length) / itemsPerPage))
    } catch (error) {
      console.error('Error loading users:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadStats = async () => {
    try {
      const data = await getUserStats()
      setStats({
        total: data.total || 0,
        active: data.active || 0,
        verified: data.verified || 0,
        newToday: data.newToday || 0
      })
    } catch (error) {
      console.error('Error loading stats:', error)
    }
  }

  const loadRoles = async () => {
    try {
      const data = await getRoles()
      setRoles(Array.isArray(data) ? data : data.roles || [])
    } catch (error) {
      console.error('Error loading roles:', error)
      showError('Failed to load roles')
    }
  }

  const handleCreateUser = () => {
    setShowCreateDialog(true)
    setUserForm({
      full_name: '',
      email: '',
      password: '',
      username: '',
      university: '',
      role_id: '',
      status: 'active',
      is_verified: false
    })
  }

  const handleSubmitUser = async (e) => {
    e.preventDefault()
    
    if (!userForm.full_name || !userForm.email || !userForm.password) {
      showError('Please fill in all required fields')
      return
    }

    if (userForm.password.length < 6) {
      showError('Password must be at least 6 characters')
      return
    }

    setCreating(true)
    try {
      const userData = {
        full_name: userForm.full_name.trim(),
        email: userForm.email.trim().toLowerCase(),
        password: userForm.password,
        username: userForm.username.trim() || null,
        university: userForm.university.trim() || null,
        role_id: userForm.role_id ? parseInt(userForm.role_id) : null,
        status: userForm.status,
        is_verified: userForm.is_verified
      }

      await createUser(userData)
      showSuccess('User created successfully!')
      setShowCreateDialog(false)
      loadUsers() // Refresh the list
      loadStats() // Refresh stats
    } catch (error) {
      console.error('Error creating user:', error)
      showError(error.message || 'Failed to create user')
    } finally {
      setCreating(false)
    }
  }

  const handleSelectUser = (userId) => {
    setSelectedUsers(
      selectedUsers.includes(userId)
        ? selectedUsers.filter((id) => id !== userId)
        : [...selectedUsers, userId]
    )
  }

  const handleSelectAll = () => {
    if (selectedUsers.length === users.length) {
      setSelectedUsers([])
    } else {
      setSelectedUsers(users.map((u) => u.id))
    }
  }

  const handleDeleteUser = (userId) => {
    const user = users.find((u) => u.id === userId)
    setDeleteDialog({
      open: true,
      userId: userId,
      userName: user?.full_name || 'Unknown User',
      userEmail: user?.email || ''
    })
  }

  const confirmDeleteUser = async () => {
    if (!deleteDialog.userId) return
    
    setDeleting(true)
    try {
      // Handle both single user and batch deletion
      const userIdsToDelete = Array.isArray(deleteDialog.userId) 
        ? deleteDialog.userId 
        : [deleteDialog.userId]
      
      // Delete all users in parallel
      await Promise.all(userIdsToDelete.map(id => deleteUser(id)))
      
      // Remove deleted users from state
      setUsers(users.filter((u) => !userIdsToDelete.includes(u.id)))
      setSelectedUsers(selectedUsers.filter((id) => !userIdsToDelete.includes(id)))
      setDeleteDialog({ open: false, userId: null, userName: null, userEmail: null })
      loadStats() // Refresh stats
      
      const message = userIdsToDelete.length === 1 
        ? 'User deleted successfully' 
        : `${userIdsToDelete.length} users deleted successfully`
      showSuccess(message)
    } catch (error) {
      console.error('Error deleting user(s):', error)
      showError(error.message || 'Failed to delete user(s)')
    } finally {
      setDeleting(false)
    }
  }

  const handleToggleVerification = (userId, currentStatus) => {
    const user = users.find((u) => u.id === userId)
    const newStatus = !currentStatus
    const action = newStatus ? 'verify' : 'unverify'
    
    setVerifyDialog({
      open: true,
      userId: userId,
      userName: user?.full_name || 'Unknown User',
      action: action,
      currentStatus: currentStatus
    })
  }

  const confirmToggleVerification = async () => {
    if (!verifyDialog.userId) return
    
    const newStatus = !verifyDialog.currentStatus
    const action = verifyDialog.action
    
    try {
      const updatedUser = await toggleUserVerification(verifyDialog.userId, newStatus)
      // Update the user in the list - handle both verified and is_verified fields
      setUsers(users.map((u) => {
        if (u.id === verifyDialog.userId) {
          const userData = updatedUser.user || updatedUser.data || updatedUser
          return {
            ...u,
            is_verified: newStatus,
            verified: newStatus,
            ...userData
          }
        }
        return u
      }))
      // Reload users to ensure consistency
      await loadUsers()
      loadStats() // Refresh stats
      setVerifyDialog({ open: false, userId: null, userName: null, action: null, currentStatus: null })
      showSuccess(`User ${action === 'verify' ? 'verified' : 'unverified'} successfully`)
    } catch (error) {
      console.error(`Error ${action}ing user:`, error)
      showError(error.message || `Failed to ${action} user`)
    }
  }

  const handleViewUser = (userId) => {
    navigate(`/admin/users/${userId}`)
  }

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch = 
        user.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.student_id?.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStatus = statusFilter === 'all' || user.status === statusFilter
      const matchesVerified = verifiedFilter === 'all' || 
        (verifiedFilter === 'verified' && user.verified) ||
        (verifiedFilter === 'unverified' && !user.verified)
      return matchesSearch && matchesStatus && matchesVerified
    })
  }, [users, searchQuery, statusFilter, verifiedFilter])

  // Stats are now loaded from backend via loadStats() function
  // No need for useMemo calculation from paginated users

  return (
    <AdminPageLayout
      title="Users Management"
      headerActions={
        <Button
          onClick={handleCreateUser}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add User
        </Button>
      }
    >
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="admin-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Total Users</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{stats.total}</p>
              </div>
              <div className="p-3 bg-blue-100 dark:bg-blue-500/20 rounded-lg">
                <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="admin-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Active Users</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{stats.active}</p>
              </div>
              <div className="p-3 bg-green-100 dark:bg-green-500/20 rounded-lg">
                <Check className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="admin-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Verified</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{stats.verified}</p>
              </div>
              <div className="p-3 bg-purple-100 dark:bg-purple-500/20 rounded-lg">
                <Shield className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="admin-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">New Today</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{stats.newToday}</p>
              </div>
              <div className="p-3 bg-orange-100 dark:bg-orange-500/20 rounded-lg">
                <Calendar className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className="admin-card mb-6">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search users by name, email, or ID..."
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
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
            </select>
            <select
              value={verifiedFilter}
              onChange={(e) => setVerifiedFilter(e.target.value)}
              className="px-4 py-2 bg-white dark:bg-background border border-gray-200 dark:border-border rounded-md text-gray-900 dark:text-foreground text-sm"
            >
              <option value="all">All Users</option>
              <option value="verified">Verified</option>
              <option value="unverified">Unverified</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card className="admin-card">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
              Users ({filteredUsers.length})
            </CardTitle>
            {selectedUsers.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // Show batch delete confirmation
                  setDeleteDialog({
                    open: true,
                    userId: selectedUsers, // Array of IDs for batch delete
                    userName: `${selectedUsers.length} user${selectedUsers.length > 1 ? 's' : ''}`,
                    userEmail: ''
                  })
                }}
                className="text-red-600 dark:text-red-400 border-red-200 dark:border-red-500/30"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Selected ({selectedUsers.length})
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-12 text-gray-500 dark:text-foreground/70">Loading users...</div>
          ) : filteredUsers.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-secondary/30 border-b border-gray-200 dark:border-border">
                  <tr>
                    <th className="px-6 py-3 text-left">
                      <input
                        type="checkbox"
                        checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                        onChange={handleSelectAll}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300"
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-foreground/70 uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-foreground/70 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-foreground/70 uppercase tracking-wider">
                      Role
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-foreground/70 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-foreground/70 uppercase tracking-wider">
                      Verified
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 dark:text-foreground/70 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-background divide-y divide-gray-200 dark:divide-border">
                  {filteredUsers.map((user, index) => (
                    <motion.tr
                      key={user.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="hover:bg-gray-50 dark:hover:bg-secondary/20 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <input
                          type="checkbox"
                          checked={selectedUsers.includes(user.id)}
                          onChange={() => handleSelectUser(user.id)}
                          className="w-4 h-4 text-blue-600 rounded border-gray-300"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold">
                            {user.profile_photo ? (
                              <img
                                src={user.profile_photo}
                                alt={user.full_name}
                                className="w-full h-full rounded-full object-cover"
                              />
                            ) : (
                              <span>{user.full_name?.charAt(0) || 'U'}</span>
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-foreground">
                              {user.full_name || 'Unknown User'}
                            </p>
                            <p className="text-sm text-gray-500 dark:text-foreground/50">
                              ID: {user.student_id || user.id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Mail className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-900 dark:text-foreground">{user.email}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300">
                          {user.role?.name || 'Student'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          user.status === 'active'
                            ? 'bg-green-100 dark:bg-green-500/20 text-green-800 dark:text-green-300'
                            : user.status === 'suspended'
                            ? 'bg-red-100 dark:bg-red-500/20 text-red-800 dark:text-red-300'
                            : 'bg-gray-100 dark:bg-gray-500/20 text-gray-800 dark:text-gray-300'
                        }`}>
                          {user.status || 'active'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleToggleVerification(user.id, user.is_verified || user.verified)}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors cursor-pointer hover:opacity-80"
                          title={`Click to ${(user.is_verified || user.verified) ? 'unverify' : 'verify'} this user`}
                        >
                          {user.is_verified || user.verified ? (
                            <span className="bg-green-100 dark:bg-green-500/20 text-green-800 dark:text-green-300">
                              <Check className="w-3 h-3 mr-1 inline" />
                              Verified
                            </span>
                          ) : (
                            <span className="bg-yellow-100 dark:bg-yellow-500/20 text-yellow-800 dark:text-yellow-300">
                              Unverified
                            </span>
                          )}
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewUser(user.id)}
                            className="text-gray-600 dark:text-foreground hover:text-blue-600 dark:hover:text-blue-400"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteUser(user.id)}
                            className="text-gray-600 dark:text-foreground hover:text-red-600 dark:hover:text-red-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500 dark:text-foreground/70">
              <User className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-foreground/30" />
              <p>No users found</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <p className="text-sm text-gray-600 dark:text-foreground/70">
            Page {currentPage} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="border-gray-200 dark:border-border"
            >
              Previous
            </Button>
            <Button
              variant="outline"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="border-gray-200 dark:border-border"
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Beautiful Delete Confirmation Dialog */}
      <Dialog open={deleteDialog.open} onOpenChange={(open) => !open && !deleting && setDeleteDialog({ open: false, userId: null, userName: null, userEmail: null })}>
        <DialogContent className="sm:max-w-[500px] bg-white dark:bg-gray-800 border-0 shadow-2xl">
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
              Delete User?
            </DialogTitle>
            <DialogDescription className="text-center mt-2 text-gray-600 dark:text-gray-300">
              {Array.isArray(deleteDialog.userId) && deleteDialog.userId.length > 1
                ? `This action cannot be undone. This will permanently delete ${deleteDialog.userId.length} user accounts and all their associated data.`
                : 'This action cannot be undone. This will permanently delete the user account and all associated data.'}
            </DialogDescription>
          </DialogHeader>

          <div className="py-6 px-2">
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center">
                    <User className="w-5 h-5 text-white" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {deleteDialog.userName}
                  </p>
                  {deleteDialog.userEmail && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 truncate">
                      {deleteDialog.userEmail}
                    </p>
                  )}
                  {Array.isArray(deleteDialog.userId) && deleteDialog.userId.length > 1 && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      {deleteDialog.userId.length} selected user{deleteDialog.userId.length > 1 ? 's' : ''}
                    </p>
                  )}
                </div>
              </div>
            </div>
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
              <p className="text-sm text-yellow-800 dark:text-yellow-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>
                  {Array.isArray(deleteDialog.userId) && deleteDialog.userId.length > 1
                    ? 'All user data, projects, and contributions for selected users will be permanently removed.'
                    : 'All user data, projects, and contributions will be permanently removed.'}
                </span>
              </p>
            </div>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteDialog({ open: false, userId: null, userName: null, userEmail: null })}
              disabled={deleting}
              className="w-full sm:w-auto border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={confirmDeleteUser}
              disabled={deleting}
              className="w-full sm:w-auto bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white shadow-lg hover:shadow-xl transition-all disabled:opacity-50"
            >
              {deleting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  {Array.isArray(deleteDialog.userId) && deleteDialog.userId.length > 1
                    ? `Delete ${deleteDialog.userId.length} Users`
                    : 'Delete User'}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Beautiful Verification Toggle Dialog */}
      <Dialog open={verifyDialog.open} onOpenChange={(open) => !open && setVerifyDialog({ open: false, userId: null, userName: null, action: null, currentStatus: null })}>
        <DialogContent className="sm:max-w-[500px] bg-white dark:bg-gray-800 border-0 shadow-2xl">
          <DialogHeader className="text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
              className={`mx-auto mb-4 w-20 h-20 rounded-full flex items-center justify-center shadow-lg ${
                verifyDialog.action === 'verify'
                  ? 'bg-gradient-to-br from-green-500 to-emerald-600'
                  : 'bg-gradient-to-br from-yellow-500 to-orange-600'
              }`}
            >
              {verifyDialog.action === 'verify' ? (
                <Check className="w-10 h-10 text-white" />
              ) : (
                <XCircle className="w-10 h-10 text-white" />
              )}
            </motion.div>
            <DialogTitle className="text-2xl font-bold text-gray-900 dark:text-white text-center">
              {verifyDialog.action === 'verify' ? 'Verify User?' : 'Unverify User?'}
            </DialogTitle>
            <DialogDescription className="text-center mt-2 text-gray-600 dark:text-gray-300">
              {verifyDialog.action === 'verify'
                ? 'This will mark the user as verified and grant them full access to platform features.'
                : 'This will remove verification status from the user and may limit their access to certain features.'}
            </DialogDescription>
          </DialogHeader>

          <div className="py-6 px-2">
            <div className={`${
              verifyDialog.action === 'verify'
                ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                : 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800'
            } border rounded-lg p-4`}>
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    verifyDialog.action === 'verify'
                      ? 'bg-gradient-to-br from-green-500 to-emerald-600'
                      : 'bg-gradient-to-br from-yellow-500 to-orange-600'
                  }`}>
                    <User className="w-5 h-5 text-white" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {verifyDialog.userName}
                  </p>
                  <p className={`text-sm mt-1 ${
                    verifyDialog.action === 'verify'
                      ? 'text-green-700 dark:text-green-300'
                      : 'text-yellow-700 dark:text-yellow-300'
                  }`}>
                    Current status: {verifyDialog.currentStatus ? 'Verified' : 'Unverified'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setVerifyDialog({ open: false, userId: null, userName: null, action: null, currentStatus: null })}
              className="w-full sm:w-auto border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={confirmToggleVerification}
              className={`w-full sm:w-auto text-white shadow-lg hover:shadow-xl transition-all ${
                verifyDialog.action === 'verify'
                  ? 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700'
                  : 'bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700'
              }`}
            >
              {verifyDialog.action === 'verify' ? (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  Verify User
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 mr-2" />
                  Unverify User
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create User Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-[750px] bg-gradient-to-br from-white via-blue-50/30 to-indigo-50/30 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 border-0 shadow-2xl max-h-[90vh] overflow-y-auto p-0">
          {/* Close Button */}
          <DialogClose className="absolute right-4 top-4 z-10 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full p-2 transition-all duration-200" />
          
          {/* Header Section with Gradient Background */}
          <div className="relative bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-8 pb-12 rounded-t-lg overflow-hidden">
            {/* Decorative Elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>
            
            <DialogHeader className="relative z-10">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 15 }}
                className="mx-auto mb-6 w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-2xl ring-4 ring-white/30"
              >
                <UserPlus className="w-10 h-10 text-white drop-shadow-lg" />
              </motion.div>
              <DialogTitle className="text-3xl font-bold text-white text-center mb-2 drop-shadow-md">
                Create New User
              </DialogTitle>
              <DialogDescription className="text-center text-white/90 text-base font-medium">
                Register a new user account with custom settings
              </DialogDescription>
            </DialogHeader>
          </div>

          {/* Form Content */}
          <form onSubmit={handleSubmitUser} className="px-8 py-6 space-y-6">
            {/* Full Name and Email Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                  Full Name <span className="text-red-500 font-bold">*</span>
                </label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 z-10" />
                  <Input
                    value={userForm.full_name}
                    onChange={(e) => setUserForm(prev => ({ ...prev, full_name: e.target.value }))}
                    placeholder="Enter full name"
                    required
                    className="pl-12 pr-4 py-3 bg-white dark:bg-gray-800/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 shadow-sm hover:shadow-md"
                  />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                  Email <span className="text-red-500 font-bold">*</span>
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 z-10" />
                  <Input
                    type="email"
                    value={userForm.email}
                    onChange={(e) => setUserForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="user@example.com"
                    required
                    className="pl-12 pr-4 py-3 bg-white dark:bg-gray-800/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 shadow-sm hover:shadow-md"
                  />
                </div>
              </motion.div>
            </div>

            {/* Password and Username Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                  Password <span className="text-red-500 font-bold">*</span>
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 z-10" />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={userForm.password}
                    onChange={(e) => setUserForm(prev => ({ ...prev, password: e.target.value }))}
                    placeholder="Minimum 6 characters"
                    required
                    minLength={6}
                    className="pl-12 pr-12 py-3 bg-white dark:bg-gray-800/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 shadow-sm hover:shadow-md"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-500"></span>
                  Username <span className="text-xs text-gray-500 font-normal">(Optional)</span>
                </label>
                <Input
                  value={userForm.username}
                  onChange={(e) => setUserForm(prev => ({ ...prev, username: e.target.value }))}
                  placeholder="Enter username"
                  className="px-4 py-3 bg-white dark:bg-gray-800/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 shadow-sm hover:shadow-md"
                />
              </motion.div>
            </div>

            {/* University and Role Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-blue-500" />
                  University <span className="text-xs text-gray-500 font-normal">(Optional)</span>
                </label>
                <Input
                  value={userForm.university}
                  onChange={(e) => setUserForm(prev => ({ ...prev, university: e.target.value }))}
                  placeholder="Enter university name"
                  className="px-4 py-3 bg-white dark:bg-gray-800/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 shadow-sm hover:shadow-md"
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
              >
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-indigo-500" />
                  Role
                </label>
                <select
                  value={userForm.role_id}
                  onChange={(e) => setUserForm(prev => ({ ...prev, role_id: e.target.value }))}
                  className="w-full px-4 py-3 bg-white dark:bg-gray-800/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 shadow-sm hover:shadow-md cursor-pointer"
                >
                  <option value="">Select a role (optional)</option>
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name} {role.role_level === 1 ? '(Admin)' : role.role_level === 2 ? '(Mentor)' : '(Student)'}
                    </option>
                  ))}
                </select>
              </motion.div>
            </div>

            {/* Status and Verification Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 }}
              >
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">
                  Status
                </label>
                <select
                  value={userForm.status}
                  onChange={(e) => setUserForm(prev => ({ ...prev, status: e.target.value }))}
                  className="w-full px-4 py-3 bg-white dark:bg-gray-800/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 shadow-sm hover:shadow-md cursor-pointer"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="suspended">Suspended</option>
                </select>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
                className="flex items-end"
              >
                <label className="flex items-center gap-3 p-4 bg-white dark:bg-gray-800/50 border-2 border-gray-200 dark:border-gray-700 rounded-xl cursor-pointer hover:border-blue-300 dark:hover:border-blue-600 transition-all duration-200 shadow-sm hover:shadow-md w-full">
                  <input
                    type="checkbox"
                    checked={userForm.is_verified}
                    onChange={(e) => setUserForm(prev => ({ ...prev, is_verified: e.target.checked }))}
                    className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <div>
                    <span className="block text-sm font-semibold text-gray-700 dark:text-gray-200">Verified Account</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">Mark user as verified</span>
                  </div>
                </label>
              </motion.div>
            </div>

            {/* Footer with Buttons */}
            <div className="sticky bottom-0 bg-gradient-to-t from-white via-white to-transparent dark:from-gray-900 dark:via-gray-900 dark:to-transparent pt-6 pb-4 border-t border-gray-200 dark:border-gray-700 mt-6">
              <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-3 justify-center">
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCreateDialog(false)}
                    disabled={creating}
                    className="w-full sm:w-auto px-8 py-3 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl font-semibold transition-all duration-200 shadow-sm hover:shadow-md"
                  >
                    Cancel
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    type="submit"
                    disabled={creating || !userForm.full_name || !userForm.email || !userForm.password}
                    className="w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:via-indigo-700 hover:to-purple-700 text-white shadow-xl hover:shadow-2xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl font-semibold relative overflow-hidden group"
                  >
                    <span className="relative z-10 flex items-center">
                      {creating ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                          Creating...
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-5 h-5 mr-2" />
                          Create User
                        </>
                      )}
                    </span>
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent"
                      initial={{ x: '-100%' }}
                      animate={creating ? { x: '100%' } : {}}
                      transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
                    />
                  </Button>
                </motion.div>
              </DialogFooter>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </AdminPageLayout>
  )
}

export default UsersManagement
