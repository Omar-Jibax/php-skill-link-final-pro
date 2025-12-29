import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search, Filter, MessageCircle, UserPlus, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import BottomNav from '@/components/layout/BottomNav'
import { findCollaborators, getTopMatches } from '@/services/matchingService'
import { useAuth } from '@/hooks/useAuth'

const FindCollaborators = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(false)
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    loadMatches()
  }, [])

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (searchQuery) {
        searchMatches()
      } else {
        loadMatches()
      }
    }, 300)

    return () => clearTimeout(debounceTimer)
  }, [searchQuery])

  const loadMatches = async () => {
    setLoading(true)
    try {
      const data = await getTopMatches(user.id, 'skills', 20)
      setMatches(data)
    } catch (error) {
      console.error('Error loading matches:', error)
    } finally {
      setLoading(false)
    }
  }

  const searchMatches = async () => {
    setLoading(true)
    try {
      const data = await findCollaborators({
        userId: user.id,
        search: searchQuery,
      })
      setMatches(data)
    } catch (error) {
      console.error('Error searching matches:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleViewProfile = (userId) => {
    navigate(`/matches/${userId}`)
  }

  const handleConnect = async (userId) => {
    try {
      // TODO: Integrate with connection API
      alert('Connection request sent!')
    } catch (error) {
      console.error('Error sending connection:', error)
      alert(error.message || 'Failed to send connection request')
    }
  }

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-xl font-bold text-white mb-4">Find Collaborators</h1>
          
          {/* Search and Filter */}
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/50" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or keyword"
                className="bg-background border-border text-white placeholder:text-white/50 pl-10"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              <Filter className="w-4 h-4 mr-2" />
              Filter
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Match Results */}
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-white">Match Results</h2>
        </div>

        {loading ? (
          <div className="text-center text-white/70 py-12">Loading matches...</div>
        ) : matches.length > 0 ? (
          <div className="grid grid-cols-2 gap-4">
            {matches.map((match, index) => {
              const matchedUser = match.user || match
              const matchPercentage = match.match_percentage || match.percentage || 0
              
              return (
                <motion.div
                  key={matchedUser.id || index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="bg-card/50 border-border/50">
                    <CardContent className="p-4">
                      <div className="flex flex-col items-center mb-3">
                        <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mb-2 relative">
                          {matchedUser.profile_photo ? (
                            <img
                              src={matchedUser.profile_photo}
                              alt={matchedUser.full_name}
                              className="w-full h-full rounded-full object-cover"
                            />
                          ) : (
                            <User className="w-8 h-8 text-primary" />
                          )}
                          <div className="absolute -top-1 -right-1 bg-green-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                            {Math.round(matchPercentage)}%
                          </div>
                        </div>
                        <h3 className="font-semibold text-white text-center text-sm mb-1">
                          {matchedUser.full_name || 'Unknown User'}
                        </h3>
                        <p className="text-xs text-white/70 text-center mb-2">
                          {matchedUser.university || 'No university'}
                        </p>
                        <p className="text-xs font-semibold text-primary mb-2">
                          {Math.round(matchPercentage)}% Match
                        </p>
                      </div>

                      {/* Skills */}
                      {matchedUser.skills && matchedUser.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {matchedUser.skills.slice(0, 3).map((skill, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 bg-primary/20 border border-primary/50 rounded text-xs text-white"
                            >
                              {skill.name || skill}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewProfile(matchedUser.id)}
                          className="flex-1 border-white/20 text-white hover:bg-white/10 text-xs"
                        >
                          <MessageCircle className="w-3 h-3 mr-1" />
                          Message
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleConnect(matchedUser.id)}
                          className="flex-1 text-xs"
                        >
                          <UserPlus className="w-3 h-3 mr-1" />
                          Add
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        ) : (
          <div className="text-center text-white/70 py-12">
            <p>No matches found</p>
            <p className="text-sm mt-2">Try adjusting your search or filters</p>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  )
}

export default FindCollaborators

