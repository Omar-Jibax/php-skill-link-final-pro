import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  X, 
  User, 
  ChevronDown, 
  Check, 
  Sparkles, 
  MessageSquare, 
  Calendar,
  Clock,
  ArrowLeft,
  Award,
  Briefcase,
  GraduationCap
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { getUsers } from '@/services/projectService'
import { getSkills } from '@/services/onboardingService'
import { sendMentorshipRequest, getStudentRequestsToMentor, checkDuplicateRequest, getSkillCapacity } from '@/services/mentorshipService'
import { getUserSkills } from '@/services/onboardingService'
import { useAuth } from '@/hooks/useAuth'
import { showSuccess, showError, showWarning } from '@/lib/toast'

const requestSchema = z.object({
  message: z.string().min(10, 'Message must be at least 10 characters'),
  meeting_frequency: z.string().optional(),
  meeting_time: z.string().optional(),
})

const RequestMentorship = () => {
  const { mentorId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [mentor, setMentor] = useState(null)
  const [mentorSkills, setMentorSkills] = useState([])
  const [selectedSkill, setSelectedSkill] = useState(null) // Single skill selection
  const [availableSkills, setAvailableSkills] = useState([])
  const [alreadyRequestedSkills, setAlreadyRequestedSkills] = useState([])
  const [skillCapacities, setSkillCapacities] = useState({}) // { skillId: { max_students, current_count, remaining, is_full } }
  const [loading, setLoading] = useState(false)
  const [checkingCapacity, setCheckingCapacity] = useState(false)
  const [showFrequencyDropdown, setShowFrequencyDropdown] = useState(false)
  const [showTimeDropdown, setShowTimeDropdown] = useState(false)
  const frequencyRef = useRef(null)
  const timeRef = useRef(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      meeting_frequency: 'weekly',
      meeting_time: 'morning',
    },
  })

  const meetingFrequency = watch('meeting_frequency')
  const meetingTime = watch('meeting_time')

  const frequencyOptions = [
    { value: 'weekly', label: 'Weekly', icon: Calendar },
    { value: 'bi_weekly', label: 'Bi-weekly', icon: Calendar },
    { value: 'monthly', label: 'Monthly', icon: Calendar }
  ]
  const timeOptions = [
    { value: 'morning', label: 'Morning', time: '9 AM - 12 PM', icon: Clock },
    { value: 'afternoon', label: 'Afternoon', time: '12 PM - 5 PM', icon: Clock },
    { value: 'evening', label: 'Evening', time: '5 PM - 8 PM', icon: Clock }
  ]

  useEffect(() => {
    loadMentor()
    loadSkills()
    loadExistingRequests()
  }, [mentorId, user?.id])

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (frequencyRef.current && !frequencyRef.current.contains(event.target)) {
        setShowFrequencyDropdown(false)
      }
      if (timeRef.current && !timeRef.current.contains(event.target)) {
        setShowTimeDropdown(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const loadMentor = async () => {
    try {
      const users = await getUsers({ id: mentorId })
      const mentorProfile = users.find(u => u.id === parseInt(mentorId)) || users[0]
      setMentor(mentorProfile)
      
      // Load mentor's skills
      if (mentorProfile) {
        try {
          const skills = await getUserSkills(mentorId)
          setMentorSkills(skills || [])
        } catch (error) {
          console.error('Error loading mentor skills:', error)
        }
      }
    } catch (error) {
      console.error('Error loading mentor:', error)
    }
  }

  const loadSkills = async () => {
    try {
      const skills = await getSkills()
      setAvailableSkills(skills)
    } catch (error) {
      console.error('Error loading skills:', error)
    }
  }

  const loadExistingRequests = async () => {
    if (!user?.id || !mentorId) return

    try {
      const existingRequests = await getStudentRequestsToMentor(user.id, mentorId)
      
      // Extract skills from existing requests (check skill_id field)
      const requestedSkillIds = new Set()
      existingRequests.forEach(request => {
        if (request.skill_id) {
          requestedSkillIds.add(request.skill_id)
        }
        // Also check old format in message (for backward compatibility)
        if (request.message) {
          const skillsMatch = request.message.match(/\[SKILLS:(.+?)\]/)
          if (skillsMatch) {
            try {
              const skillsData = JSON.parse(skillsMatch[1])
              if (skillsData.skills && Array.isArray(skillsData.skills)) {
                skillsData.skills.forEach(skillId => requestedSkillIds.add(skillId))
              }
            } catch (e) {
              console.log('Could not parse skills from message')
            }
          }
        }
      })
      
      setAlreadyRequestedSkills(Array.from(requestedSkillIds))
      
      // Load capacity for each mentor skill
      await loadSkillCapacities()
    } catch (error) {
      console.error('Error loading existing requests:', error)
    }
  }

  const loadSkillCapacities = async () => {
    if (!mentorId || !mentorSkills.length) return

    setCheckingCapacity(true)
    try {
      const capacityPromises = mentorSkills.map(async (mentorSkill) => {
        try {
          const capacity = await getSkillCapacity(mentorId, mentorSkill.skill_id || mentorSkill.id)
          return { skillId: mentorSkill.skill_id || mentorSkill.id, capacity }
        } catch (error) {
          console.error(`Error loading capacity for skill ${mentorSkill.skill_id}:`, error)
          return { skillId: mentorSkill.skill_id || mentorSkill.id, capacity: null }
        }
      })
      
      const results = await Promise.all(capacityPromises)
      const capacitiesMap = {}
      results.forEach(({ skillId, capacity }) => {
        if (capacity) {
          capacitiesMap[skillId] = capacity
        }
      })
      setSkillCapacities(capacitiesMap)
    } catch (error) {
      console.error('Error loading skill capacities:', error)
    } finally {
      setCheckingCapacity(false)
    }
  }

  const selectSkill = async (skillId) => {
    // Check if skill was already requested
    if (alreadyRequestedSkills.includes(skillId)) {
      showWarning('You have already requested mentorship for this skill. Please choose a different skill.')
      return
    }

    // Check capacity
    const capacity = skillCapacities[skillId]
    if (capacity && capacity.is_full) {
      showWarning('This skill has reached its maximum capacity. Requests are no longer being accepted.')
      return
    }

    setSelectedSkill(skillId)
  }

  // Filter available skills to exclude already requested ones and full capacity
  const getFilteredAvailableSkills = () => {
    return availableSkills.filter(skill => {
      // Exclude already requested
      if (alreadyRequestedSkills.includes(skill.id)) return false
      
      // Exclude if capacity is full
      const capacity = skillCapacities[skill.id]
      if (capacity && capacity.is_full) return false
      
      return true
    })
  }

  const getSkillCapacityStatus = (skillId) => {
    const capacity = skillCapacities[skillId]
    if (!capacity) return null
    
    if (capacity.is_full) {
      return { status: 'full', message: 'Requests Closed', remaining: 0 }
    }
    
    if (capacity.max_students === null) {
      return { status: 'unlimited', message: 'Unlimited', remaining: null }
    }
    
    return {
      status: 'available',
      message: `${capacity.remaining} slots remaining`,
      remaining: capacity.remaining,
      max: capacity.max_students,
      current: capacity.current_count
    }
  }

  const onSubmit = async (data) => {
    if (!selectedSkill) {
      showWarning('Please select a skill you need help with')
      return
    }

    // Final duplicate check before submission
    const isDuplicate = await checkDuplicateRequest(user.id, mentorId, selectedSkill)
    if (isDuplicate) {
      showError('You have already requested this skill from this mentor. Please choose a different skill.')
      return
    }

    // Final capacity check
    const capacity = skillCapacities[selectedSkill]
    if (capacity && capacity.is_full) {
      showError('This skill has reached its maximum capacity. Requests are no longer being accepted.')
      return
    }

    setLoading(true)
    try {
      await sendMentorshipRequest(mentorId, data.message, selectedSkill)
      showSuccess('Mentorship request sent successfully!')
      // Small delay to show the toast before navigation
      setTimeout(() => {
        navigate(`/mentors/${mentorId}`)
      }, 1000)
    } catch (error) {
      console.error('Error sending request:', error)
      
      // Handle specific error codes
      if (error.response?.status === 409) {
        const errorData = error.response?.data
        if (errorData?.errors) {
          const firstError = Object.values(errorData.errors)[0]
          showError(Array.isArray(firstError) ? firstError[0] : firstError)
        } else {
          showError('This request conflicts with an existing request. Please choose a different skill.')
        }
      } else {
        showError(error.message || 'Failed to send request')
      }
    } finally {
      setLoading(false)
    }
  }

  if (!mentor) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-blue-900 dark:to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 dark:border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-white/70">Loading mentor profile...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-blue-900 dark:to-slate-900 pb-20 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-700/50 shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">Request Mentorship</h1>
                <p className="text-sm text-slate-600 dark:text-slate-400">Connect with an expert mentor</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Mentor Profile Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <Card className="bg-white/80 dark:bg-slate-800/50 backdrop-blur-sm border-slate-200 dark:border-slate-700/50 shadow-xl overflow-hidden">
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                  {/* Profile Picture */}
                  <div className="relative">
                    <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 p-0.5 shadow-lg">
                      {mentor.profile_photo || mentor.profile_picture_url ? (
                        <img
                          src={mentor.profile_photo || mentor.profile_picture_url}
                          alt={mentor.full_name}
                          className="w-full h-full rounded-2xl object-cover"
                        />
                      ) : (
                        <div className="w-full h-full rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center">
                          <User className="w-12 h-12 text-white" />
                        </div>
                      )}
                    </div>
                    <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-green-500 rounded-full border-4 border-white dark:border-slate-800 flex items-center justify-center">
                      <Award className="w-4 h-4 text-white" />
                    </div>
                  </div>

                  {/* Mentor Info */}
                  <div className="flex-1 text-center sm:text-left">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                      {mentor.full_name}
                    </h2>
                    {mentor.bio && (
                      <p className="text-slate-600 dark:text-slate-400 mb-4 line-clamp-2">
                        {mentor.bio}
                      </p>
                    )}
                    
                    {/* Mentor Skills */}
                    {mentorSkills.length > 0 && (
                      <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                        {mentorSkills.slice(0, 5).map((skill) => {
                          const skillName = skill.skill?.name || skill.skill_name || skill.name || 'Skill'
                          return (
                            <span
                              key={skill.id || skill.skill_id}
                              className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-medium rounded-full"
                            >
                              {skillName}
                            </span>
                          )
                        })}
                        {mentorSkills.length > 5 && (
                          <span className="px-3 py-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-xs font-medium rounded-full">
                            +{mentorSkills.length - 5} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Request Form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="bg-white/80 dark:bg-slate-800/50 backdrop-blur-sm border-slate-200 dark:border-slate-700/50 shadow-xl">
              <CardContent className="p-6 sm:p-8">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
                  {/* Skills Selection */}
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      <label className="text-lg font-semibold text-slate-900 dark:text-white">
                        What skills do you need help with?
                      </label>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                      Select the areas where you'd like guidance from {mentor.full_name?.split(' ')[0] || 'this mentor'}
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {getFilteredAvailableSkills().slice(0, 15).map((skill) => {
                        const isSelected = selectedSkill === skill.id
                        const isAlreadyRequested = alreadyRequestedSkills.includes(skill.id)
                        const capacityStatus = getSkillCapacityStatus(skill.id)
                        const isFull = capacityStatus?.status === 'full'
                        const isDisabled = isAlreadyRequested || isFull
                        
                        return (
                          <motion.button
                            key={skill.id}
                            type="button"
                            onClick={() => selectSkill(skill.id)}
                            disabled={isDisabled}
                            whileHover={!isDisabled ? { scale: 1.05 } : {}}
                            whileTap={!isDisabled ? { scale: 0.95 } : {}}
                            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 flex items-center gap-2 relative ${
                              isSelected
                                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/30'
                                : isDisabled
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-300 dark:border-slate-700 cursor-not-allowed opacity-60'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 border border-slate-200 dark:border-slate-600'
                            }`}
                            title={
                              isAlreadyRequested 
                                ? 'You have already requested this skill' 
                                : isFull 
                                ? 'This skill has reached its maximum capacity'
                                : capacityStatus?.status === 'available'
                                ? `Capacity: ${capacityStatus.current}/${capacityStatus.max} (${capacityStatus.remaining} remaining)`
                                : ''
                            }
                          >
                            {isSelected && <Check className="w-4 h-4" />}
                            <span>{skill.name}</span>
                            {capacityStatus && (
                              <span className={`ml-2 text-xs px-2 py-0.5 rounded ${
                                capacityStatus.status === 'full'
                                  ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                                  : capacityStatus.status === 'available'
                                  ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                                  : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                              }`}>
                                {capacityStatus.status === 'full' && '🚫 Full'}
                                {capacityStatus.status === 'available' && `${capacityStatus.remaining} left`}
                                {capacityStatus.status === 'unlimited' && '∞'}
                              </span>
                            )}
                            {isAlreadyRequested && (
                              <span className="ml-1 text-xs">(requested)</span>
                            )}
                          </motion.button>
                        )
                      })}
                    </div>
                    {alreadyRequestedSkills.length > 0 && (
                      <p className="text-sm text-amber-600 dark:text-amber-400 mt-3 flex items-center gap-2">
                        <span className="text-xs">ℹ️</span>
                        {alreadyRequestedSkills.length} skill{alreadyRequestedSkills.length > 1 ? 's' : ''} already requested. Select a different skill to request.
                      </p>
                    )}
                    {checkingCapacity && (
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-3">
                        Checking capacity...
                      </p>
                    )}
                    {!selectedSkill && (
                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-red-500 dark:text-red-400 text-sm mt-3 flex items-center gap-2"
                      >
                        <X className="w-4 h-4" />
                        Please select a skill
                      </motion.p>
                    )}
                    {selectedSkill && (
                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-green-600 dark:text-green-400 text-sm mt-3 flex items-center gap-2"
                      >
                        <Check className="w-4 h-4" />
                        {selectedSkill ? availableSkills.find(s => s.id === selectedSkill)?.name || 'Skill' : 'No skill'} selected
                      </motion.p>
                    )}
                  </div>

                  {/* Message */}
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      <label htmlFor="message" className="text-lg font-semibold text-slate-900 dark:text-white">
                        Your Message
                      </label>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                      Introduce yourself and explain what you hope to learn
                    </p>
                    <Textarea
                      id="message"
                      {...register('message')}
                      placeholder={`Hi ${mentor.full_name?.split(' ')[0] || 'there'}, I'm interested in learning more about ${availableSkills.find(s => s.id === selectedSkill)?.name || 'your expertise'}. I would love to...`}
                      className="bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 min-h-[140px] text-base focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-blue-500 dark:focus:border-blue-400"
                    />
                    <div className="flex items-center justify-between mt-2">
                      <div>
                        {errors.message && (
                          <p className="text-red-500 dark:text-red-400 text-sm">{errors.message.message}</p>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Minimum 10 characters
                      </p>
                    </div>
                  </div>

                  {/* Meeting Preferences */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Preferred Meeting Frequency */}
                    <div className="relative" ref={frequencyRef}>
                      <div className="flex items-center gap-2 mb-3">
                        <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        <label className="text-base font-semibold text-slate-900 dark:text-white">
                          Meeting Frequency
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowFrequencyDropdown(!showFrequencyDropdown)
                          setShowTimeDropdown(false)
                        }}
                        className="w-full bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-600 rounded-xl px-4 py-3 text-left text-slate-900 dark:text-white flex items-center justify-between hover:border-blue-500 dark:hover:border-blue-400 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          {(() => {
                            const selected = frequencyOptions.find(f => f.value === meetingFrequency)
                            const Icon = selected?.icon || Calendar
                            return <Icon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                          })()}
                          <span className="font-medium">
                            {frequencyOptions.find(f => f.value === meetingFrequency)?.label || 'Weekly'}
                          </span>
                        </div>
                        <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${showFrequencyDropdown ? 'rotate-180' : ''}`} />
                      </button>
                      <AnimatePresence>
                        {showFrequencyDropdown && (
                          <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute z-20 w-full mt-2 bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden"
                          >
                            {frequencyOptions.map((option) => {
                              const Icon = option.icon
                              const isSelected = option.value === meetingFrequency
                              return (
                                <button
                                  key={option.value}
                                  type="button"
                                  onClick={() => {
                                    setValue('meeting_frequency', option.value)
                                    setShowFrequencyDropdown(false)
                                  }}
                                  className={`w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors ${
                                    isSelected ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                                  }`}
                                >
                                  <Icon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                  <span className={`font-medium ${isSelected ? 'text-blue-600 dark:text-blue-400' : 'text-slate-900 dark:text-white'}`}>
                                    {option.label}
                                  </span>
                                  {isSelected && <Check className="w-5 h-5 text-blue-600 dark:text-blue-400 ml-auto" />}
                                </button>
                              )
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Preferred Meeting Time */}
                    <div className="relative" ref={timeRef}>
                      <div className="flex items-center gap-2 mb-3">
                        <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        <label className="text-base font-semibold text-slate-900 dark:text-white">
                          Preferred Time
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowTimeDropdown(!showTimeDropdown)
                          setShowFrequencyDropdown(false)
                        }}
                        className="w-full bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-600 rounded-xl px-4 py-3 text-left text-slate-900 dark:text-white flex items-center justify-between hover:border-blue-500 dark:hover:border-blue-400 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          {(() => {
                            const selected = timeOptions.find(t => t.value === meetingTime)
                            const Icon = selected?.icon || Clock
                            return <Icon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                          })()}
                          <div>
                            <div className="font-medium">
                              {timeOptions.find(t => t.value === meetingTime)?.label || 'Morning'}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {timeOptions.find(t => t.value === meetingTime)?.time || '9 AM - 12 PM'}
                            </div>
                          </div>
                        </div>
                        <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${showTimeDropdown ? 'rotate-180' : ''}`} />
                      </button>
                      <AnimatePresence>
                        {showTimeDropdown && (
                          <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute z-20 w-full mt-2 bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden"
                          >
                            {timeOptions.map((option) => {
                              const Icon = option.icon
                              const isSelected = option.value === meetingTime
                              return (
                                <button
                                  key={option.value}
                                  type="button"
                                  onClick={() => {
                                    setValue('meeting_time', option.value)
                                    setShowTimeDropdown(false)
                                  }}
                                  className={`w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors ${
                                    isSelected ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                                  }`}
                                >
                                  <Icon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                  <div className="flex-1">
                                    <div className={`font-medium ${isSelected ? 'text-blue-600 dark:text-blue-400' : 'text-slate-900 dark:text-white'}`}>
                                      {option.label}
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400">
                                      {option.time}
                                    </div>
                                  </div>
                                  {isSelected && <Check className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
                                </button>
                              )
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-slate-200 dark:border-slate-700">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate(-1)}
                      className="flex-1 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 h-12 text-base font-medium"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={loading || !selectedSkill || (selectedSkill && skillCapacities[selectedSkill]?.is_full)}
                      className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white h-12 text-base font-semibold shadow-lg shadow-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? (
                        <span className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Sending Request...
                        </span>
                      ) : !selectedSkill ? (
                        <span className="flex items-center gap-2">
                          <X className="w-5 h-5" />
                          Please Select a Skill
                        </span>
                      ) : selectedSkill && skillCapacities[selectedSkill]?.is_full ? (
                        <span className="flex items-center gap-2">
                          <X className="w-5 h-5" />
                          🚫 Requests Closed
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <MessageSquare className="w-5 h-5" />
                          Send Mentorship Request
                        </span>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </main>
    </div>
  )
}

export default RequestMentorship

