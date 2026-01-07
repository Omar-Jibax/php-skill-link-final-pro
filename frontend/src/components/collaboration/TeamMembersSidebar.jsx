import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Users, 
  Circle, 
  MoreVertical, 
  User, 
  X,
  Trash2,
  ExternalLink
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { removeProjectMember } from '@/services/projectService'
import { showSuccess, showError } from '@/lib/toast'
import { useNavigate } from 'react-router-dom'
import { useConfirmation } from '@/components/ui/ConfirmationDialog'

const TeamMembersSidebar = ({ 
  members, 
  currentUserId, 
  isOwner, 
  projectId,
  onMemberUpdate,
  open,
  onToggle
}) => {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(null)
  const { showConfirm, ConfirmationDialog } = useConfirmation()

  const handleRemoveMember = async (memberId, memberName) => {
    const confirmed = await showConfirm({
      title: 'Remove Team Member?',
      message: `Are you sure you want to remove "${memberName}" from this collaboration? This action cannot be undone and they will lose access to all project resources.`,
      confirmText: 'Remove Member',
      cancelText: 'Cancel',
      type: 'danger'
    })

    if (!confirmed) {
      return
    }

    try {
      await removeProjectMember(memberId)
      showSuccess('Member removed successfully')
      onMemberUpdate()
    } catch (error) {
      console.error('Error removing member:', error)
      showError(error.response?.data?.message || 'Failed to remove member')
    }
  }

  const handleViewProfile = (userId) => {
    navigate(`/profile/${userId}`)
  }


  const getTopSkills = (user) => {
    if (!user?.skills || !Array.isArray(user.skills)) return []
    return user.skills.slice(0, 3)
  }

  const getRoleBadge = (role) => {
    const roleMap = {
      'Owner': 'bg-purple-500/20 text-purple-600 dark:text-purple-400',
      'Mentor': 'bg-blue-500/20 text-blue-600 dark:text-blue-400',
      'Member': 'bg-gray-500/20 text-gray-600 dark:text-gray-400'
    }
    
    return (
      <span className={`px-2 py-0.5 rounded text-xs font-medium ${roleMap[role] || roleMap['Member']}`}>
        {role}
      </span>
    )
  }

  return (
    <>
      {/* Mobile Toggle Button */}
      <button
        onClick={onToggle}
        className="md:hidden fixed top-20 left-4 z-30 bg-white dark:bg-background border border-gray-200 dark:border-border rounded-lg p-2 shadow-lg"
      >
        <Users className="w-5 h-5" />
      </button>

      {/* Sidebar */}
      <AnimatePresence>
        {open && (
          <motion.aside
            initial={{ x: -300 }}
            animate={{ x: 0 }}
            exit={{ x: -300 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="w-64 md:w-72 bg-white dark:bg-background border-r border-gray-200 dark:border-border flex flex-col h-full"
          >
            <div className="p-4 border-b border-gray-200 dark:border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                <h2 className="font-semibold text-gray-900 dark:text-white">
                  Team Members ({members.length})
                </h2>
              </div>
              <button
                onClick={onToggle}
                className="md:hidden text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {members.map((member) => {
                const user = member.user || member
                const isOnline = true // TODO: Implement real online status
                const isCurrentUser = user.id === currentUserId
                const topSkills = getTopSkills(user)

                return (
                  <Card
                    key={member.id || user.id}
                    className="hover:shadow-md transition-shadow"
                  >
                    <CardContent className="p-3">
                      <div className="flex items-start gap-3">
                        <div className="relative">
                          {user.profile_picture_url ? (
                            <img
                              src={user.profile_picture_url}
                              alt={user.full_name}
                              className="w-10 h-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                              {user.full_name?.charAt(0) || 'U'}
                            </div>
                          )}
                          <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-background ${
                            isOnline ? 'bg-green-500' : 'bg-gray-400'
                          }`} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <h3 className="font-medium text-sm text-gray-900 dark:text-white truncate">
                              {user.full_name || 'Unknown User'}
                            </h3>
                            {/* Action menu - Only show for owner */}
                            {!isCurrentUser && isOwner && (
                              <div className="relative">
                                <button
                                  onClick={() => setMenuOpen(menuOpen === user.id ? null : user.id)}
                                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </button>

                                {menuOpen === user.id && (
                                  <div className="absolute right-0 top-6 bg-white dark:bg-background border border-gray-200 dark:border-border rounded-lg shadow-lg z-10 min-w-[150px]">
                                    <button
                                      onClick={() => {
                                        handleViewProfile(user.id)
                                        setMenuOpen(null)
                                      }}
                                      className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center gap-2"
                                    >
                                      <ExternalLink className="w-4 h-4" />
                                      View Profile
                                    </button>
                                    <button
                                      onClick={() => {
                                        handleRemoveMember(member.id, user.full_name)
                                        setMenuOpen(null)
                                      }}
                                      className="w-full text-left px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center gap-2"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                      Remove
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="mb-2">
                            {getRoleBadge(member.role || 'Member')}
                            {/* Show Owner badge if user is owner */}
                            {isOwner && member.user_id === currentUserId && (
                              <span className="ml-2 px-2 py-0.5 bg-purple-500/20 text-purple-600 dark:text-purple-400 rounded text-xs font-medium">
                                Owner
                              </span>
                            )}
                          </div>

                          {topSkills.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {topSkills.map((skill, idx) => (
                                <span
                                  key={idx}
                                  className="px-2 py-0.5 bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded text-xs"
                                >
                                  {skill.skill?.name || skill.name || 'Skill'}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Overlay for mobile */}
      {open && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-20"
          onClick={onToggle}
        />
      )}

      {/* Beautiful Confirmation Dialog */}
      <ConfirmationDialog />
    </>
  )
}

export default TeamMembersSidebar

