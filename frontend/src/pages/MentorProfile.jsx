import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  ArrowLeft, 
  MoreVertical, 
  Star, 
  Clock, 
  Award, 
  GraduationCap, 
  Briefcase,
  Users,
  Calendar,
  ExternalLink,
  UserPlus,
  Linkedin,
  Github,
  CheckCircle2,
  Loader2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import CalendarComponent from '@/components/ui/calendar'
import { getUsers } from '@/services/projectService'
import { getUserSkills, getUserInterests } from '@/services/onboardingService'
import { getMentees, sendMentorshipRequest } from '@/services/mentorshipService'
import { getMentorReviews, formatRelativeTime } from '@/services/reviewService'
import { useAuth } from '@/hooks/useAuth'
import AllReviewsModal from '@/components/mentorship/AllReviewsModal'
import SubmitReviewModal from '@/components/mentorship/SubmitReviewModal'
import { api } from '@/lib/api'
import { showSuccess, showError } from '@/lib/toast'

const MentorProfile = () => {
  const { mentorId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [mentor, setMentor] = useState(null)
  const [skills, setSkills] = useState([])
  const [mentees, setMentees] = useState([])
  const [reviews, setReviews] = useState([])
  const [selectedDate, setSelectedDate] = useState(null)
  const [selectedTime, setSelectedTime] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showAllReviews, setShowAllReviews] = useState(false)
  const [showSubmitReview, setShowSubmitReview] = useState(false)
  const [isMentee, setIsMentee] = useState(false)
  const [hasReviewed, setHasReviewed] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState(null) // null, 'pending', 'accepted', 'none'
  const [connecting, setConnecting] = useState(false)

  const timeSlots = ['09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM']

  // Mock available dates (replace with actual API call)
  const availableDates = [
    new Date(2024, 9, 11),
    new Date(2024, 9, 12),
    new Date(2024, 9, 13),
    new Date(2024, 9, 14),
    new Date(2024, 9, 15),
    new Date(2024, 9, 16),
    new Date(2024, 9, 17),
  ]

  useEffect(() => {
    loadMentorProfile()
  }, [mentorId])

  const loadMentorProfile = async () => {
    setLoading(true)
    try {
      const users = await getUsers({ id: mentorId })
      const mentorProfile = users.find(u => u.id === parseInt(mentorId)) || users[0]
      setMentor(mentorProfile)

      const [skillsData, menteesData] = await Promise.all([
        getUserSkills(mentorId),
        getMentees(mentorId),
      ])

      setSkills(skillsData)
      
      // Debug: Log raw mentees data
      console.log('Raw mentees data from API:', menteesData)
      console.log('Mentor ID:', mentorId)
      
      // Filter mentees: Only show connections where mentor is the target (received the request)
      // For a mentor's mentees, we want connections where:
      // - mentor is target_user_id (they received the request)
      // - mentee is user_id (they initiated the request)
      const filteredMentees = (menteesData || []).filter(connection => {
        // Check if mentor is the target (received the request)
        const mentorIsTarget = connection.target_user_id === parseInt(mentorId)
        
        // Also check if mentor is NOT the initiator (safety check)
        const mentorIsNotInitiator = connection.user_id !== parseInt(mentorId)
        
        if (!mentorIsTarget || !mentorIsNotInitiator) {
          // If mentor is not the target or is the initiator, skip this connection
          return false
        }
        
        // Get the mentee user (the one who initiated the request)
        // The mentee should be in connection.user (attached by backend)
        const menteeUser = connection.user || connection.sender
        const menteeId = menteeUser?.id || connection.user_id
        
        // Exclude if the mentee ID matches the mentor's ID (safety check)
        if (!menteeId || menteeId === parseInt(mentorId)) {
          return false
        }
        
        // Only include if we have a valid mentee user
        return menteeUser && menteeId
      })
      
      console.log('Filtered mentees count:', filteredMentees.length)
      if (filteredMentees.length > 0) {
        console.log('Sample filtered mentee:', filteredMentees[0])
      }
      
      setMentees(filteredMentees)

      // Load real reviews from API
      try {
        const reviewsData = await getMentorReviews(mentorId)
        // Format reviews with relative time
        const formattedReviews = reviewsData.map(review => ({
          ...review,
          date: formatRelativeTime(review.created_at)
        }))
        setReviews(formattedReviews)
        
        // Check if current user has already reviewed this mentor
        if (user) {
          const userReview = reviewsData.find(review => 
            review.mentee_id === user.id || review.mentee?.id === user.id
          )
          setHasReviewed(!!userReview)
        }
      } catch (error) {
        console.error('Error loading reviews:', error)
        setReviews([])
      }
      
      // Check if current user is a mentee of this mentor and connection status
      if (user) {
        try {
          // Check accepted connections
          const acceptedResponse = await api.get(`/connections/accepted/${user.id}?type=request`)
          let acceptedConnections = []
          if (acceptedResponse && typeof acceptedResponse === 'object') {
            if ('data' in acceptedResponse && acceptedResponse.data) {
              acceptedConnections = Array.isArray(acceptedResponse.data) ? acceptedResponse.data : []
            } else if (Array.isArray(acceptedResponse)) {
              acceptedConnections = acceptedResponse
            }
          }
          
          // Check if there's an accepted connection where user is mentee and mentor is target
          const isMenteeOfMentor = acceptedConnections.some(conn => {
            const targetId = conn.target_user_id || conn.target_user?.id
            return targetId === parseInt(mentorId) && conn.status === 'accepted'
          })
          
          setIsMentee(isMenteeOfMentor)
          
          // Check all connections to determine button state
          const allConnectionsResponse = await api.get(`/connections/user/${user.id}`)
          let allConnections = []
          if (allConnectionsResponse && typeof allConnectionsResponse === 'object') {
            if ('data' in allConnectionsResponse && allConnectionsResponse.data) {
              allConnections = Array.isArray(allConnectionsResponse.data) ? allConnectionsResponse.data : []
            } else if (Array.isArray(allConnectionsResponse)) {
              allConnections = allConnectionsResponse
            }
          }
          
          // Find connection to this mentor (check both directions)
          // Connection can exist where:
          // 1. Current user is initiator (user_id = user.id, target_user_id = mentorId)
          // 2. Current user is target (user_id = mentorId, target_user_id = user.id)
          const connectionToMentor = allConnections.find(conn => {
            const connUserId = conn.user_id || conn.user?.id
            const targetId = conn.target_user_id || conn.target_user?.id
            const mentorUserId = parseInt(mentorId)
            const currentUserId = user.id
            
            // Check if connection is between current user and mentor
            return (connUserId === currentUserId && targetId === mentorUserId) ||
                   (connUserId === mentorUserId && targetId === currentUserId)
          })
          
          if (connectionToMentor) {
            setConnectionStatus(connectionToMentor.status) // 'pending', 'accepted', 'rejected'
          } else {
            setConnectionStatus('none')
          }
        } catch (error) {
          console.error('Error checking connection status:', error)
          setIsMentee(false)
          setConnectionStatus('none')
        }
      }
    } catch (error) {
      console.error('Error loading mentor profile:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRequestMentorship = () => {
    navigate(`/mentorship/request/${mentorId}`)
  }

  const handleScheduleSession = () => {
    navigate(`/mentors/${mentorId}/schedule`)
  }

  const handleConnect = async () => {
    if (!user) {
      // Redirect to login if not authenticated
      navigate('/login')
      return
    }

    // Don't allow connecting if already connected or pending
    if (connectionStatus === 'accepted' || connectionStatus === 'pending') {
      return
    }

    setConnecting(true)
    try {
      // Send connection request with professional message
      await api.post('/connections', {
        target_user_id: parseInt(mentorId),
        type: 'request',
        status: 'pending',
        message: `I would like to connect with you as a real and expert professional. I'm interested in learning from your expertise and experience.`
      })
      
      // Update connection status
      setConnectionStatus('pending')
      
      // Show success message
      showSuccess('Connection request sent successfully! The mentor will be notified and can accept your request from their dashboard.')
      
      // Reload connection status after a short delay to ensure it's updated
      setTimeout(() => {
        loadMentorProfile()
      }, 1000)
    } catch (error) {
      console.error('Error sending connection request:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Failed to send connection request'
      
      // Handle specific error cases
      if (errorMessage.toLowerCase().includes('already') || errorMessage.toLowerCase().includes('duplicate')) {
        // Connection already exists, update status
        setConnectionStatus('pending')
        showSuccess('You have already sent a connection request to this mentor. Waiting for their response.')
      } else {
        showError(errorMessage)
      }
    } finally {
      setConnecting(false)
    }
  }

  const handleReviewSubmitted = () => {
    // Reload reviews after submission
    loadMentorProfile()
  }

  const averageRating = reviews.length > 0 
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : 0

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading mentor profile...</p>
        </div>
      </div>
    )
  }

  if (!mentor) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Mentor not found</p>
          <Button onClick={() => navigate(-1)}>Go Back</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-lg font-semibold text-gray-900">Mentor Profile</h1>
            <Button 
              variant="ghost" 
              size="icon" 
              className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
            >
              <MoreVertical className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 max-w-4xl">
        {/* Mentor Introduction Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative mb-6"
        >
          <Card className="bg-white border-gray-200 rounded-2xl shadow-lg overflow-hidden">
            {/* Banner */}
            <div className="h-24 bg-gradient-to-r from-emerald-50 to-amber-50"></div>
            
            <CardContent className="pt-0 pb-6">
              <div className="flex flex-col items-center text-center -mt-16">
                {/* Profile Picture */}
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.2, duration: 0.5 }}
                  className="relative mb-4"
                >
                  <div className="w-32 h-32 rounded-full border-4 border-white overflow-hidden bg-gray-100 shadow-xl">
                    {mentor.profile_photo ? (
                      <img
                        src={mentor.profile_photo}
                        alt={mentor.full_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-600">
                        <span className="text-4xl font-bold text-white">
                          {mentor.full_name?.charAt(0) || 'M'}
                        </span>
                      </div>
                    )}
                  </div>
                </motion.div>

                {/* Name */}
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  {mentor.full_name}
                </h2>

                {/* Rating */}
                {reviews.length > 0 && (
                  <div className="flex items-center gap-1 mb-2">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span className="text-gray-900 font-semibold">{averageRating}</span>
                    <span className="text-gray-600 text-sm">({reviews.length} reviews)</span>
                  </div>
                )}

                {/* Title */}
                {mentor.headline && (
                  <p className="text-gray-700 mb-4 font-medium">{mentor.headline}</p>
                )}

                {/* Bio */}
                {mentor.bio && (
                  <p className="text-gray-600 text-sm max-w-2xl mb-6 leading-relaxed">
                    {mentor.bio}
                  </p>
                )}

                {/* Action Buttons */}
                <div className="flex gap-3 mb-4 justify-center">
                  {connectionStatus === 'accepted' ? (
                    <Button
                      disabled
                      className="bg-green-600 hover:bg-green-700 text-white shadow-md cursor-not-allowed"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Connected
                    </Button>
                  ) : connectionStatus === 'pending' ? (
                    <div className="flex flex-col items-center gap-2">
                      <Button
                        disabled
                        variant="outline"
                        className="border-yellow-300 text-yellow-700 bg-yellow-50 cursor-not-allowed"
                        title="Waiting for mentor to accept your connection request"
                      >
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Pending
                      </Button>
                      <p className="text-xs text-gray-500 dark:text-gray-400 text-center max-w-xs">
                        Your request has been sent. The mentor will review and respond soon.
                      </p>
                    </div>
                  ) : (
                    <Button
                      onClick={handleConnect}
                      disabled={connecting || !user}
                      className="bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {connecting ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Connecting...
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4 mr-2" />
                          Connect
                        </>
                      )}
                    </Button>
                  )}
                </div>

                {/* Social Icons */}
                <div className="flex gap-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                  >
                    <Linkedin className="w-5 h-5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                  >
                    <Github className="w-5 h-5" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* About Section */}
        {mentor.bio && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-6"
          >
            <Card className="bg-white border-gray-200 rounded-2xl shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-gray-900">
                  <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center">
                    <Users className="w-3 h-3 text-white" />
                  </div>
                  About
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 leading-relaxed">{mentor.bio}</p>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Areas of Expertise */}
        {skills.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-6"
          >
            <Card className="bg-white border-gray-200 rounded-2xl shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-gray-900">
                  <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center">
                    <CheckCircle2 className="w-3 h-3 text-white" />
                  </div>
                  Areas of Expertise
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {skills.map((userSkill) => (
                    <span
                      key={userSkill.id}
                      className="px-4 py-2 border border-blue-200 rounded-full text-sm font-medium text-blue-700 bg-blue-50 hover:border-blue-300 hover:bg-blue-100 transition-colors"
                    >
                      {userSkill.skill?.name || 'Unknown'}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* My Mentees */}
        {mentees.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mb-6"
          >
            <Card className="bg-white border-gray-200 rounded-2xl shadow-lg">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-gray-900">
                    <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center">
                      <Users className="w-3 h-3 text-white" />
                    </div>
                    My Mentees
                  </CardTitle>
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
                    {mentees.length} Active
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {mentees.map((connection) => {
                    // Since we filtered for connections where mentor is target_user_id,
                    // the mentee is the user who initiated (user_id)
                    // Try different possible locations for the user data
                    const menteeUser = connection.user || connection.sender
                    const menteeId = menteeUser?.id || connection.user_id
                    
                    // Safety check: skip if this is somehow the mentor
                    if (menteeId === parseInt(mentorId)) {
                      return null
                    }
                    
                    const menteeName = menteeUser?.full_name || menteeUser?.name || 'Unknown'
                    const menteePhoto = menteeUser?.profile_photo || menteeUser?.profile_picture_url
                    const menteeInitial = menteeName !== 'Unknown' 
                      ? menteeName.charAt(0).toUpperCase() 
                      : (menteeUser?.email?.charAt(0).toUpperCase() || 'M')
                    
                    return (
                      <div key={connection.id || menteeId} className="text-center">
                        <div className="w-16 h-16 mx-auto mb-2 rounded-full border-2 border-gray-200 overflow-hidden bg-gray-100">
                          {menteePhoto ? (
                            <img
                              src={menteePhoto}
                              alt={menteeName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-blue-600">
                              <span className="text-lg font-bold text-white">
                                {menteeInitial}
                              </span>
                            </div>
                          )}
                        </div>
                        <p className="text-xs text-gray-600 truncate font-medium">
                          {menteeName}
                        </p>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Write a Review Button - Show if user is mentee and hasn't reviewed */}
        {isMentee && !hasReviewed && user && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="mb-6"
          >
            <Card className="bg-white border-gray-200 rounded-2xl shadow-lg border-2 border-blue-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      Share Your Experience
                    </h3>
                    <p className="text-sm text-gray-600">
                      Help others by rating and reviewing this mentor
                    </p>
                  </div>
                  <Button
                    onClick={() => setShowSubmitReview(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg"
                  >
                    <Star className="w-4 h-4 mr-2" />
                    Write a Review
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* What Mentees Are Saying */}
        {(reviews.length > 0 || (isMentee && hasReviewed)) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mb-6"
          >
            <Card className="bg-white border-gray-200 rounded-2xl shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-gray-900">
                  <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center">
                    <Star className="w-3 h-3 text-white" />
                  </div>
                  What Mentees Are Saying
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {reviews.length > 0 ? (
                    reviews.slice(0, 2).map((review) => (
                      <div
                        key={review.id}
                        className="p-4 rounded-lg bg-gray-50 border border-gray-200"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center">
                              <span className="text-sm font-bold text-white">
                                {(review.mentee?.full_name || 'A').charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{review.mentee?.full_name || 'Anonymous'}</p>
                              {review.date && (
                                <p className="text-xs text-gray-500">{review.date}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                            <span className="font-semibold text-gray-900">{parseFloat(review.rating || 0).toFixed(1)}</span>
                          </div>
                        </div>
                        {review.comment && (
                          <p className="text-sm text-gray-700 italic leading-relaxed">
                            "{review.comment}"
                          </p>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <Star className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-600">No reviews yet</p>
                    </div>
                  )}
                  <Button
                    variant="outline"
                    onClick={() => setShowAllReviews(true)}
                    className="w-full border-gray-300 text-blue-600 hover:bg-gray-50 hover:border-blue-400"
                  >
                    View All Reviews
                    <ExternalLink className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Schedule a Session */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mb-6"
        >
          <Card className="bg-white border-gray-200 rounded-2xl shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-900">
                <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center">
                  <Calendar className="w-3 h-3 text-white" />
                </div>
                Schedule a Session
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <CalendarComponent
                selectedDates={selectedDate ? [selectedDate] : []}
                onDateSelect={setSelectedDate}
                availableDates={availableDates}
              />
              
              {selectedDate && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-3"
                >
                  <h4 className="text-sm font-semibold text-gray-900">Available Times</h4>
                  <div className="flex flex-wrap gap-2">
                    {timeSlots.map((time) => (
                      <Button
                        key={time}
                        variant={selectedTime === time ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSelectedTime(time)}
                        className={selectedTime === time 
                          ? "bg-blue-600 hover:bg-blue-700 text-white" 
                          : "border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
                        }
                      >
                        <Clock className="w-3.5 h-3.5 mr-1" />
                        {time}
                      </Button>
                    ))}
                  </div>
                  {selectedTime && (
                    <Button 
                      onClick={handleScheduleSession} 
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg transition-all"
                      size="lg"
                    >
                      <Calendar className="w-4 h-4 mr-2" />
                      Schedule Session
                    </Button>
                  )}
                </motion.div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Request Mentorship Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="fixed bottom-0 left-0 right-0 p-4 bg-white/95 backdrop-blur-md border-t border-gray-200 shadow-lg md:relative md:mt-8 md:p-0 md:bg-transparent md:border-0 md:shadow-none"
        >
          <Button 
            onClick={handleRequestMentorship} 
            className="w-full md:w-full bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg transition-all" 
            size="lg"
          >
            Request Mentorship
          </Button>
        </motion.div>
      </main>

      {/* All Reviews Modal */}
      <AllReviewsModal
        open={showAllReviews}
        onClose={() => setShowAllReviews(false)}
        mentorId={mentorId}
        mentorName={mentor?.full_name || 'Mentor'}
      />

      {/* Submit Review Modal */}
      {user && (
        <SubmitReviewModal
          open={showSubmitReview}
          onClose={() => setShowSubmitReview(false)}
          mentorId={mentorId}
          mentorName={mentor?.full_name || 'Mentor'}
          menteeId={user.id}
          onReviewSubmitted={handleReviewSubmitted}
        />
      )}
    </div>
  )
}

export default MentorProfile
