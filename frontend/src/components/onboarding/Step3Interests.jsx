import { useState, useEffect, useMemo, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getUserInterests, addUserInterest, deleteUserInterest, getSkills } from '@/services/onboardingService'
import { useAuth } from '@/hooks/useAuth'

const interestCategories = {
  General: ['Marketing', 'UI/UX Design', 'Web Development', 'Mobile App Dev', 'Data Science'],
  Technology: ['Artificial Intelligence', 'Cybersecurity', 'Cloud Computing', 'Blockchain'],
  Business: ['Project Management', 'Entrepreneurship', 'Finance', 'Digital Marketing'],
}

const Step3Interests = ({ onNext, onSkip }) => {
  const { user } = useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedInterests, setSelectedInterests] = useState([])
  const [availableInterests, setAvailableInterests] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadUserInterests()
    loadAvailableInterests()
  }, [user.id])

  const loadUserInterests = async () => {
    try {
      const data = await getUserInterests(user.id)
      setSelectedInterests(data || [])
    } catch (error) {
      console.error('Error loading interests:', error)
    }
  }

  const loadAvailableInterests = async () => {
    setLoading(true)
    try {
      // Using skills API as interests might be similar
      const data = await getSkills(searchQuery)
      // Filter to get unique interests
      const allInterests = [
        ...Object.values(interestCategories).flat(),
        ...(data || []).map((s) => s.name),
      ]
      const uniqueInterests = [...new Set(allInterests)]
      setAvailableInterests(uniqueInterests.map((name) => ({ name, id: name })))
    } catch (error) {
      console.error('Error loading interests:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      loadAvailableInterests()
    }, 300)

    return () => clearTimeout(debounceTimer)
  }, [searchQuery])

  const handleAddInterest = useCallback(async (interest) => {
    if (selectedInterests.some((i) => i.name === interest.name || i.skill?.name === interest.name)) {
      return
    }

    try {
      // Find skill by name or create interest
      const skills = await getSkills(interest.name)
      const skill = skills.find((s) => s.name.toLowerCase() === interest.name.toLowerCase())

      if (skill) {
        const interestData = {
          user_id: user.id,
          skill_id: skill.id,
        }
        const newInterest = await addUserInterest(interestData)
        setSelectedInterests([...selectedInterests, newInterest])
      } else {
        // If skill doesn't exist, we might need to create it first
        // For now, just add to selected list
        setSelectedInterests([...selectedInterests, { name: interest.name, id: Date.now() }])
      }
    } catch (error) {
      console.error('Error adding interest:', error)
      alert(error.message || 'Failed to add interest')
    }
  }, [user.id, selectedInterests])

  const handleRemoveInterest = useCallback(async (interest) => {
    try {
      if (interest.id && typeof interest.id === 'number' && interest.id > 1000000) {
        // Temporary interest (created client-side)
        setSelectedInterests(selectedInterests.filter((i) => i.id !== interest.id))
      } else {
        await deleteUserInterest(interest.id)
        setSelectedInterests(selectedInterests.filter((i) => i.id !== interest.id))
      }
    } catch (error) {
      console.error('Error removing interest:', error)
      alert(error.message || 'Failed to remove interest')
    }
  }, [selectedInterests])

  const filteredInterests = useMemo(() => {
    if (!searchQuery) return availableInterests
    return availableInterests.filter((interest) =>
      interest.name.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [availableInterests, searchQuery])

  const handleContinue = async () => {
    if (selectedInterests.length < 3) {
      alert('Please select at least 3 interests')
      return
    }

    setSaving(true)
    try {
      onNext()
    } catch (error) {
      console.error('Error:', error)
      alert(error.message || 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="max-w-2xl mx-auto"
    >
      <div className="mb-6">
        <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">
          What are you passionate about?
        </h2>
        <p className="text-white/70">
          Select at least 3 interests to help us personalize your experience.
        </p>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/50" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for interests like Machine Learning"
            className="bg-background border-border text-white placeholder:text-white/50 pl-10"
          />
        </div>
      </div>

      {/* Selected Interests */}
      {selectedInterests.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-white mb-4">
            Selected Interests ({selectedInterests.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {selectedInterests.map((interest) => (
              <div
                key={interest.id}
                className="flex items-center gap-2 bg-primary/20 border border-primary/50 rounded-full px-4 py-2"
              >
                <span className="text-white text-sm">
                  {interest.name || interest.skill?.name}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveInterest(interest)}
                  className="text-white hover:text-destructive"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Suggested Interests by Category */}
      <div className="space-y-6">
        {Object.entries(interestCategories).map(([category, interests]) => (
          <div key={category}>
            <h3 className="text-lg font-semibold text-white mb-3">{category}</h3>
            <div className="flex flex-wrap gap-2">
              {interests
                .filter((interest) =>
                  !selectedInterests.some(
                    (si) => si.name === interest || si.skill?.name === interest
                  )
                )
                .map((interest) => (
                  <Button
                    key={interest}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddInterest({ name: interest })}
                    className="border-white/20 text-white hover:bg-white/10"
                  >
                    {interest}
                  </Button>
                ))}
            </div>
          </div>
        ))}
      </div>

      {/* Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 mt-8 pt-4">
        <Button
          onClick={handleContinue}
          disabled={saving || selectedInterests.length < 3}
          className="flex-1"
          size="lg"
        >
          {saving ? 'Saving...' : 'Continue'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={onSkip}
          className="text-white/70 hover:text-white"
        >
          Skip for now
        </Button>
      </div>
    </motion.div>
  )
}

export default Step3Interests

