import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
    X,
    Shield,
    Check,
    Loader2,
    AlertCircle,
    Settings,
    PlusCircle,
    Edit,
    Trash2,
    Users,
    Save
} from 'lucide-react'
import { DialogClose } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog'
import { getMemberPermissions, updateMemberPermissions } from '@/services/projectService'
import { showSuccess, showError } from '@/lib/toast'

// Available permissions with descriptions - All visible and grantable
const AVAILABLE_PERMISSIONS = [
    {
        key: 'can_create_tasks',
        label: 'Create Tasks',
        description: 'Can create and add new tasks to the project',
        actions: ['Create', 'Add', 'New Tasks'],
        icon: PlusCircle,
        color: 'text-green-500',
        bgColor: 'from-green-500 to-emerald-600'
    },
    {
        key: 'can_edit_tasks',
        label: 'Update & Edit Tasks',
        description: 'Can update, edit, and modify existing tasks in the project',
        actions: ['Update', 'Edit', 'Modify', 'Change'],
        icon: Edit,
        color: 'text-blue-500',
        bgColor: 'from-blue-500 to-cyan-600'
    },
    {
        key: 'can_delete_tasks',
        label: 'Delete Tasks',
        description: 'Can permanently delete and remove tasks from the project',
        actions: ['Delete', 'Remove', 'Permanently Delete'],
        icon: Trash2,
        color: 'text-red-500',
        bgColor: 'from-red-500 to-rose-600'
    },
    {
        key: 'can_assign_tasks',
        label: 'Assign Tasks',
        description: 'Can assign and reassign tasks to team members',
        actions: ['Assign', 'Reassign', 'Delegate'],
        icon: Users,
        color: 'text-purple-500',
        bgColor: 'from-purple-500 to-violet-600'
    },
    {
        key: 'can_manage_tasks',
        label: 'Full Task Management',
        description: 'Grants ALL permissions: Create, Update/Edit, Delete, and Assign tasks',
        actions: ['All Actions', 'Full Control', 'Complete Access'],
        icon: Settings,
        color: 'text-orange-500',
        bgColor: 'from-orange-500 to-amber-600',
        isSuper: true
    }
]

const ManagePermissionsModal = ({
    isOpen,
    onClose,
    member,
    projectId,
    onPermissionsUpdated
}) => {
    const [permissions, setPermissions] = useState({})
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [hasChanges, setHasChanges] = useState(false)
    const [originalPermissions, setOriginalPermissions] = useState({})

    useEffect(() => {
        if (isOpen && member) {
            loadPermissions()
        }
    }, [isOpen, member])

    const loadPermissions = async () => {
        setLoading(true)
        try {
            const data = await getMemberPermissions(member.id)
            const perms = data.permissions || {}
            setPermissions(perms)
            setOriginalPermissions(perms)
            setHasChanges(false)
        } catch (error) {
            console.error('Error loading permissions:', error)
            // Initialize with empty permissions
            const emptyPerms = {}
            AVAILABLE_PERMISSIONS.forEach(p => {
                emptyPerms[p.key] = false
            })
            setPermissions(emptyPerms)
            setOriginalPermissions(emptyPerms)
        } finally {
            setLoading(false)
        }
    }

    const handleToggle = (permissionKey) => {
        const newPermissions = { ...permissions }

        // If toggling can_manage_tasks ON, enable all task permissions
        if (permissionKey === 'can_manage_tasks' && !permissions[permissionKey]) {
            AVAILABLE_PERMISSIONS.forEach(p => {
                if (p.key !== 'can_manage_tasks') {
                    newPermissions[p.key] = true
                }
            })
            newPermissions.can_manage_tasks = true
        }
        // If toggling can_manage_tasks OFF, keep individual permissions as-is
        else if (permissionKey === 'can_manage_tasks' && permissions[permissionKey]) {
            newPermissions.can_manage_tasks = false
        }
        // Toggle individual permission
        else {
            newPermissions[permissionKey] = !permissions[permissionKey]

            // If all task permissions are ON, also turn on can_manage_tasks
            const allTaskPermsOn = AVAILABLE_PERMISSIONS
                .filter(p => !p.isSuper)
                .every(p => newPermissions[p.key])
            newPermissions.can_manage_tasks = allTaskPermsOn
        }

        setPermissions(newPermissions)

        // Check if there are changes
        const changed = Object.keys(newPermissions).some(
            key => newPermissions[key] !== originalPermissions[key]
        )
        setHasChanges(changed)
    }

    const handleSave = async () => {
        setSaving(true)
        try {
            await updateMemberPermissions(member.id, permissions)
            showSuccess('Permissions updated successfully')
            setOriginalPermissions(permissions)
            setHasChanges(false)
            onPermissionsUpdated?.(member.id, permissions)
            onClose()
        } catch (error) {
            console.error('Error updating permissions:', error)
            showError(error.message || 'Failed to update permissions')
        } finally {
            setSaving(false)
        }
    }

    const handleClose = () => {
        if (hasChanges) {
            // Reset to original permissions
            setPermissions(originalPermissions)
            setHasChanges(false)
        }
        onClose()
    }

    const memberName = member?.user?.full_name || member?.full_name || 'Member'
    const memberEmail = member?.user?.email || member?.email || ''

    // Calculate granted permissions summary
    const grantedPermissions = AVAILABLE_PERMISSIONS.filter(p => permissions[p.key])
    const grantedCount = grantedPermissions.length
    const totalCount = AVAILABLE_PERMISSIONS.length

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-white via-blue-50/30 to-purple-50/20 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 border-0 shadow-2xl">
                {/* Professional Header with Gradient */}
                <DialogHeader className="relative pb-6 border-b border-gray-200/50 dark:border-gray-700/50 px-6 pt-6">
                    <DialogClose className="absolute right-4 top-4 rounded-lg p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors z-10">
                        <X className="w-5 h-5" />
                    </DialogClose>
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 dark:from-blue-500/5 dark:via-purple-500/5 dark:to-pink-500/5 rounded-t-lg" />
                    <div className="relative">
                        <DialogTitle className="flex items-center gap-3 text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">
                            <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 shadow-lg">
                                <Shield className="w-6 h-6 text-white" />
                            </div>
                            Manage Permissions
                        </DialogTitle>
                        <DialogDescription className="mt-3 text-base text-gray-700 dark:text-gray-300">
                            Configure task management permissions for{' '}
                            <span className="font-semibold text-gray-900 dark:text-white bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">
                                {memberName}
                            </span>
                            {memberEmail && (
                                <span className="text-sm text-gray-500 dark:text-gray-400 block mt-1">
                                    {memberEmail}
                                </span>
                            )}
                        </DialogDescription>
                        {/* All Available Permissions List */}
                        <div className="mt-4 p-3 rounded-lg bg-white/50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700">
                            <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">
                                All Available Permissions You Can Grant:
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {AVAILABLE_PERMISSIONS.map((perm) => (
                                    <span
                                        key={perm.key}
                                        className="px-2 py-1 text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md"
                                    >
                                        {perm.label}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </DialogHeader>

                <div className="py-6 px-6">
                    {/* Permissions Summary Card */}
                    {!loading && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mb-6 p-4 rounded-xl bg-gradient-to-r from-blue-50 via-purple-50/50 to-pink-50/30 dark:from-blue-500/10 dark:via-purple-500/5 dark:to-pink-500/5 border-2 border-blue-200/50 dark:border-blue-500/30"
                        >
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                                        Permissions Summary
                                    </h3>
                                    <p className="text-sm text-gray-600 dark:text-gray-300">
                                        <span className="font-bold text-blue-600 dark:text-blue-400">{grantedCount}</span> of{' '}
                                        <span className="font-bold">{totalCount}</span> permissions granted
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    {grantedPermissions.length > 0 ? (
                                        <div className="flex flex-wrap gap-1 max-w-xs">
                                            {grantedPermissions.slice(0, 3).map((perm) => (
                                                <span
                                                    key={perm.key}
                                                    className="px-2 py-1 text-xs font-medium bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded-full"
                                                >
                                                    {perm.label}
                                                </span>
                                            ))}
                                            {grantedPermissions.length > 3 && (
                                                <span className="px-2 py-1 text-xs font-medium bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded-full">
                                                    +{grantedPermissions.length - 3} more
                                                </span>
                                            )}
                                        </div>
                                    ) : (
                                        <span className="text-sm text-gray-500 dark:text-gray-400 italic">
                                            No permissions granted yet
                                        </span>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-16">
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                            >
                                <Loader2 className="w-12 h-12 text-blue-500" />
                            </motion.div>
                            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading permissions...</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {AVAILABLE_PERMISSIONS.map((permission, index) => {
                                const Icon = permission.icon
                                const isEnabled = permissions[permission.key] || false

                                return (
                                    <motion.div
                                        key={permission.key}
                                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        transition={{ delay: index * 0.1, duration: 0.3 }}
                                        whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
                                        className={`group relative flex items-center justify-between p-5 rounded-xl border-2 transition-all duration-300 cursor-pointer ${
                                            isEnabled
                                                ? 'bg-gradient-to-br from-blue-50 via-purple-50/50 to-pink-50/30 dark:from-blue-500/20 dark:via-purple-500/10 dark:to-pink-500/5 border-blue-300 dark:border-blue-500/50 shadow-lg shadow-blue-500/20 dark:shadow-blue-500/10'
                                                : 'bg-white/80 dark:bg-gray-800/80 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 shadow-sm hover:shadow-md'
                                        } ${permission.isSuper ? 'ring-2 ring-orange-400/50 dark:ring-orange-500/30 ring-offset-2 dark:ring-offset-gray-800' : ''}`}
                                        onClick={() => handleToggle(permission.key)}
                                    >
                                        {/* Animated Background Effect */}
                                        {isEnabled && (
                                            <motion.div
                                                className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-purple-500/5 to-pink-500/5 rounded-xl"
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                transition={{ duration: 0.3 }}
                                            />
                                        )}
                                        
                                        <div className="relative flex items-start gap-4 flex-1">
                                            {/* Icon Container with Enhanced Styling */}
                                            <motion.div
                                                className={`p-3 rounded-xl transition-all duration-300 ${
                                                    isEnabled
                                                        ? `bg-gradient-to-br ${permission.bgColor || 'from-blue-500 to-purple-600'} shadow-lg shadow-blue-500/30`
                                                        : 'bg-gray-100 dark:bg-gray-700 group-hover:bg-gray-200 dark:group-hover:bg-gray-600'
                                                }`}
                                                whileHover={{ scale: 1.1, rotate: 5 }}
                                                whileTap={{ scale: 0.95 }}
                                            >
                                                <Icon className={`w-6 h-6 ${isEnabled ? 'text-white' : 'text-gray-400'}`} />
                                            </motion.div>
                                            
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-3 flex-wrap">
                                                    <span className={`text-lg font-semibold transition-colors ${
                                                        isEnabled
                                                            ? 'text-gray-900 dark:text-white'
                                                            : 'text-gray-700 dark:text-gray-300'
                                                    }`}>
                                                        {permission.label}
                                                    </span>
                                                    {permission.isSuper && (
                                                        <motion.span
                                                            initial={{ scale: 0 }}
                                                            animate={{ scale: 1 }}
                                                            className="px-3 py-1 text-xs font-bold bg-gradient-to-r from-orange-400 to-red-500 text-white rounded-full shadow-md"
                                                        >
                                                            All Access
                                                        </motion.span>
                                                    )}
                                                    {isEnabled && (
                                                        <motion.span
                                                            initial={{ scale: 0 }}
                                                            animate={{ scale: 1 }}
                                                            className="px-2 py-0.5 text-xs font-medium bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-300 rounded-full"
                                                        >
                                                            <Check className="w-3 h-3 inline mr-1" />
                                                            Granted
                                                        </motion.span>
                                                    )}
                                                </div>
                                                <p className={`mt-1.5 text-sm transition-colors ${
                                                    isEnabled
                                                        ? 'text-gray-600 dark:text-gray-300'
                                                        : 'text-gray-500 dark:text-gray-400'
                                                }`}>
                                                    {permission.description}
                                                </p>
                                                {/* Show allowed actions */}
                                                {permission.actions && (
                                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                                        {permission.actions.map((action, idx) => (
                                                            <span
                                                                key={idx}
                                                                className={`px-2 py-0.5 text-xs rounded-md transition-all ${
                                                                    isEnabled
                                                                        ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300'
                                                                        : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                                                                }`}
                                                            >
                                                                {action}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        
                                        {/* Enhanced Switch */}
                                        <div className="relative ml-4">
                                            <Switch
                                                checked={isEnabled}
                                                onCheckedChange={() => handleToggle(permission.key)}
                                                className={`data-[state=checked]:bg-gradient-to-r data-[state=checked]:from-blue-500 data-[state=checked]:to-purple-600 ${
                                                    isEnabled ? 'shadow-lg shadow-blue-500/30' : ''
                                                }`}
                                            />
                                            {isEnabled && (
                                                <motion.div
                                                    className="absolute -inset-1 bg-blue-500/20 rounded-full blur-sm"
                                                    animate={{ scale: [1, 1.2, 1] }}
                                                    transition={{ duration: 2, repeat: Infinity }}
                                                />
                                            )}
                                        </div>
                                    </motion.div>
                                )
                            })}
                        </div>
                    )}

                    {/* Enhanced Info Box */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 }}
                        className="mt-6 p-4 rounded-xl bg-gradient-to-br from-amber-50 via-orange-50/50 to-yellow-50/30 dark:from-amber-500/10 dark:via-orange-500/5 dark:to-yellow-500/5 border-2 border-amber-200/50 dark:border-amber-500/30 shadow-lg"
                    >
                        <div className="flex items-start gap-3">
                            <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-500/20">
                                <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                            </div>
                            <div className="flex-1">
                                <p className="font-semibold text-amber-900 dark:text-amber-200 mb-1.5">
                                    Important Note
                                </p>
                                <p className="text-sm text-amber-800 dark:text-amber-300 leading-relaxed">
                                    Members can always update the status of tasks assigned to them, regardless of these permissions. 
                                    Project editing and member management remain exclusive to the owner.
                                </p>
                            </div>
                        </div>
                    </motion.div>
                </div>

                {/* Enhanced Footer */}
                <DialogFooter className="gap-3 pt-6 border-t border-gray-200/50 dark:border-gray-700/50 bg-gradient-to-r from-gray-50/50 to-blue-50/30 dark:from-gray-800/50 dark:to-gray-900/50 -mx-6 -mb-6 px-6 pb-6 rounded-b-lg">
                    <Button
                        variant="outline"
                        onClick={handleClose}
                        disabled={saving}
                        className="px-6 py-2.5 border-2 border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-200"
                    >
                        Cancel
                    </Button>
                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                        <Button
                            onClick={handleSave}
                            disabled={!hasChanges || saving}
                            className="px-8 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {saving ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <Save className="w-4 h-4 mr-2" />
                                    Save Changes
                                </>
                            )}
                        </Button>
                    </motion.div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default ManagePermissionsModal
