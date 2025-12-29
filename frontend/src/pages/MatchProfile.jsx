import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, User, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getMatchDetails, getTopMatches } from '@/services/matchingService'
import { getUserSkills, getUserInterests } from '@/services/onboardingService'
import { useAuth } from '@/hooks/useAuth'

const MatchProfile = () => {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [matchedUser, setMatchedUser] = useState(null)
  const [matchDetails, setMatchDetails] = useState(null)
  const [skills, setSkills] = useState([])
  const [commonGround, setCommonGround] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadMatchProfile()
  }, [userId])

  const loadMatchProfile = async () => {
    setLoading(true)
    try {
      // Load match details
      const [matchData, skillsData, interestsData] = await Promise.all([
        getMatchDetails(user.id, userId),
        getUserSkills(userId),
        getUserInterests(userId),
      ])

      setMatchDetails(matchData)
      setSkills(skillsData)

      // Mock common ground (replace with actual API call)
      setCommonGround([
        'Everest Enterprise',
        'AI & Machine Learning',
        'Mobile App Development',
        'Marketing Projects',
        'University Campus App Initiative',
      ])

      // Get user profile
      const users = await getTopMatches(user.id, 'skills', 50)
      const foundUser = users.find(u => (u.user?.id || u.id) === parseInt(userId))
      setMatchedUser(foundUser?.user || foundUser)
    } catch (error) {
      console.error('Error loading match profile:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStartCollaboration = async () => {
    try {
      // TODO: Integrate with collaboration API
      navigate(`/profile/${userId}`)
    } catch (error) {
      console.error('Error starting collaboration:', error)
      alert(error.message || 'Failed to start collaboration')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  if (!matchedUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-white">User not found</div>
      </div>
    )
  }

  const matchPercentage = matchDetails?.match_percentage || 85

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="text-white"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-lg font-semibold text-white">Match Profile</h1>
            <div className="w-10" />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Profile Header */}
        <div className="text-center mb-6">
          <div className="w-32 h-32 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4 relative">
            {matchedUser.profile_photo ? (
              <img
                src={matchedUser.profile_photo}
                alt={matchedUser.full_name}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <User className="w-16 h-16 text-primary" />
            )}
            <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 bg-green-500 text-white text-sm font-bold rounded-full px-3 py-1">
              {Math.round(matchPercentage)}% Match
            </div>
          </div>
          <h2 className="text-2xl font-bold text-white mb-1">{matchedUser.full_name}</h2>
          <p className="text-white/70 mb-1">{matchedUser.headline || 'Student'}</p>
          {matchedUser.university && (
            <p className="text-white/70">{matchedUser.university}</p>
          )}
        </div>

        {/* Skills Match */}
        <section className="mb-6">
          <h3 className="text-lg font-semibold text-white mb-4">Skills Match</h3>
          <div className="flex flex-wrap gap-2">
            {skills.map((userSkill) => (
              <span
                key={userSkill.id}
                className="px-3 py-1 bg-primary/20 border border-primary/50 rounded-full text-sm text-white"
              >
                {userSkill.skill?.name || 'Unknown'}
              </span>
            ))}
          </div>
        </section>

        {/* Common Ground */}
        <section className="mb-6">
          <h3 className="text-lg font-semibold text-white mb-4">Common Ground</h3>
          <Card className="bg-card/50 border-border/50">
            <CardContent className="p-4">
              <ul className="space-y-2">
                {commonGround.map((item, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <Check className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                    <span className="text-white/80">{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </section>

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button
            variant="outline"
            onClick={() => navigate(`/profile/${userId}`)}
            className="w-full border-white/20 text-white hover:bg-white/10"
            size="lg"
          >
            View Full Profile
          </Button>
          <Button
            onClick={handleStartCollaboration}
            className="w-full"
            size="lg"
          >
            Start Collaboration
          </Button>
        </div>
      </main>
    </div>
  )
}

export default MatchProfile

