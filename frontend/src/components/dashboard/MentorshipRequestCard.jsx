import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { User, Mail, BookOpen, CheckCircle2, XCircle } from 'lucide-react'
import { getUserSkills } from '@/services/onboardingService'

const MentorshipRequestCard = ({ request, onAccept, onDecline }) => {
  const [userSkills, setUserSkills] = useState([])
  const [loadingSkills, setLoadingSkills] = useState(false)

  // Get the sender/user from the request
  // For pending requests: user_id is the sender (student), target_user_id is the receiver (mentor)
  // So request.user is the sender (student who sent the request)
  const sender = request.sender || request.user
  const senderId = sender?.id || request.user_id

  useEffect(() => {
    // Only load all user skills if specific requested skills aren't provided
    if (senderId && (!request.requested_skills || request.requested_skills.length === 0)) {
      loadUserSkills()
    }
  }, [senderId, request.requested_skills])

  const loadUserSkills = async () => {
    if (!senderId) return
    setLoadingSkills(true)
    try {
      const skills = await getUserSkills(senderId)
      setUserSkills(skills || [])
    } catch (error) {
      console.error('Error loading user skills:', error)
    } finally {
      setLoadingSkills(false)
    }
  }

  // Get user display name (name or email)
  const getUserDisplayName = () => {
    if (sender?.full_name) return sender.full_name
    if (sender?.email) return sender.email
    if (request.user?.full_name) return request.user.full_name
    if (request.user?.email) return request.user.email
    return 'Unknown User'
  }

  // Get user email
  const getUserEmail = () => {
    return sender?.email || request.user?.email || null
  }

  // Get profile photo
  const getProfilePhoto = () => {
    return sender?.profile_photo ||
      sender?.profile_picture_url ||
      request.user?.profile_photo ||
      request.user?.profile_picture_url ||
      null
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
    >
      <Card className="bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/50 hover:shadow-xl transition-all">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 p-0.5 flex-shrink-0">
              {getProfilePhoto() ? (
                <img
                  src={getProfilePhoto()}
                  alt={getUserDisplayName()}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white font-bold text-lg">
                  {getUserDisplayName().charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-slate-900 dark:text-white text-lg mb-1">
                    {getUserDisplayName()}
                  </h3>
                  {getUserEmail() && getUserEmail() !== getUserDisplayName() && (
                    <div className="flex items-center gap-1 text-sm text-slate-600 dark:text-white/70">
                      <Mail className="w-3.5 h-3.5" />
                      <span className="truncate">{getUserEmail()}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Message */}
              {request.message && (
                <p className="text-sm text-slate-700 dark:text-white/80 mb-3 line-clamp-2">
                  {request.message}
                </p>
              )}

              {/* Skills/Languages */}
              {/* Prioritize requested_skills from backend, fallback to fetching all user skills if not present */}
              {(request.requested_skills?.length > 0 || userSkills.length > 0) && (
                <div className="mb-4">
                  <div className="flex items-center gap-1.5 mb-2">
                    <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span className="text-xs font-semibold text-slate-600 dark:text-white/70">
                      Requesting mentorship for:
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(() => {
                      // Use requested_skills if available, otherwise use fetched userSkills
                      const skillsToDisplay = request.requested_skills && request.requested_skills.length > 0
                        ? request.requested_skills
                        : userSkills;

                      return (
                        <>
                          {skillsToDisplay.slice(0, 5).map((skillItem) => {
                            // Handle structure difference: backend might return raw skill object, userSkills returns { skill: {...} }
                            const skillName = skillItem.name || skillItem.skill?.name || 'Skill'
                            const skillId = skillItem.id || skillItem.skill_id

                            return (
                              <span
                                key={skillId}
                                className="text-xs px-2.5 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-full border border-blue-200 dark:border-blue-800"
                              >
                                {skillName}
                              </span>
                            )
                          })}
                          {skillsToDisplay.length > 5 && (
                            <span className="text-xs px-2.5 py-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-white/70 rounded-full">
                              +{skillsToDisplay.length - 5} more
                            </span>
                          )}
                        </>
                      )
                    })()}
                  </div>
                </div>
              )}

              {/* Action Buttons - Accept on left, Reject on right */}
              <div className="flex gap-3 mt-4">
                <Button
                  size="sm"
                  onClick={() => onAccept(request.id)}
                  className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg shadow-green-500/30"
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Accept
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onDecline(request.id)}
                  className="flex-1 border-red-300 dark:border-red-600 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:border-red-400 dark:hover:border-red-500"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Reject
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

export default MentorshipRequestCard

