import { useState, useEffect, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { Card } from '@/components/ui/card'
import { getSkills, getUserSkills, addUserSkill, updateUserSkill, deleteUserSkill } from '@/services/onboardingService'
import { useAuth } from '@/hooks/useAuth'

const proficiencyLevels = {
  Beginner: 25,
  Intermediate: 50,
  Advanced: 75,
  Expert: 100,
}

const categories = ['All', 'Programming', 'Design', 'Business']

const Step2Skills = ({ onNext }) => {
  const { user } = useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [skills, setSkills] = useState([])
  const [userSkills, setUserSkills] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadSkills()
    loadUserSkills()
  }, [user.id])

  const loadSkills = async () => {
    setLoading(true)
    try {
      const data = await getSkills(searchQuery, selectedCategory === 'All' ? '' : selectedCategory)
      setSkills(data || [])
    } catch (error) {
      console.error('Error loading skills:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadUserSkills = async () => {
    try {
      const data = await getUserSkills(user.id)
      setUserSkills(data || [])
    } catch (error) {
      console.error('Error loading user skills:', error)
    }
  }

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      loadSkills()
    }, 300)

    return () => clearTimeout(debounceTimer)
  }, [searchQuery, selectedCategory])

  const handleAddSkill = useCallback(async (skill) => {
    try {
      const skillData = {
        user_id: user.id,
        skill_id: skill.id,
        level: 1, // Default to level 1 (beginner) - backend expects numeric level 1-5
      }
      const newSkill = await addUserSkill(skillData)
      setUserSkills([...userSkills, { ...newSkill, skill }])
    } catch (error) {
      console.error('Error adding skill:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Failed to add skill'
      const validationErrors = error.response?.data?.errors
      if (validationErrors) {
        const errorText = Object.values(validationErrors).flat().join(', ')
        alert(errorText || errorMessage)
      } else {
        alert(errorMessage)
      }
    }
  }, [user.id, userSkills])

  const handleRemoveSkill = useCallback(async (userSkillId) => {
    try {
      await deleteUserSkill(userSkillId)
      setUserSkills(userSkills.filter((us) => us.id !== userSkillId))
    } catch (error) {
      console.error('Error removing skill:', error)
      alert(error.message || 'Failed to remove skill')
    }
  }, [userSkills])

  const handleProficiencyChange = useCallback(async (userSkillId, newValue) => {
    // Convert slider value (0-100) to level (1-5)
    // 0-20 = 1, 21-40 = 2, 41-60 = 3, 61-80 = 4, 81-100 = 5
    const level = newValue <= 20 ? 1 : newValue <= 40 ? 2 : newValue <= 60 ? 3 : newValue <= 80 ? 4 : 5
    
    try {
      await updateUserSkill(userSkillId, { level })
      setUserSkills(
        userSkills.map((us) =>
          us.id === userSkillId ? { ...us, level } : us
        )
      )
    } catch (error) {
      console.error('Error updating skill:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Failed to update skill'
      alert(errorMessage)
    }
  }, [userSkills])

  const suggestedSkills = useMemo(() => {
    return skills.filter(
      (skill) => !userSkills.some((us) => us.skill_id === skill.id)
    )
  }, [skills, userSkills])

  const handleContinue = async () => {
    setSaving(true)
    try {
      // Skills are already saved as they're added/updated
      onNext()
    } catch (error) {
      console.error('Error:', error)
      alert(error.message || 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const getProficiencyValue = (level) => {
    if (!level) return 25
    // Handle both numeric level (1-5) and string proficiency_level
    if (typeof level === 'number') {
      // Map numeric level (1-5) to slider value (0-100)
      const levelMap = {
        1: 25,   // Beginner
        2: 50,   // Intermediate
        3: 75,   // Advanced
        4: 90,   // Expert
        5: 100,  // Expert+
      }
      return levelMap[level] || 25
    }
    // Handle string proficiency_level for backward compatibility
    const levelMap = {
      beginner: 25,
      intermediate: 50,
      advanced: 75,
      expert: 100,
    }
    return levelMap[level.toLowerCase()] || 25
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="max-w-2xl mx-auto"
    >
      <div className="mb-6">
        <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">Showcase Your Skills</h2>
        <p className="text-white/70">
          Select the skills you're confident in and rate your proficiency.
        </p>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/50" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for skills like Python, UI/UX..."
            className="bg-background border-border text-white placeholder:text-white/50 pl-10"
          />
        </div>
      </div>

      {/* Categories */}
      <div className="flex flex-wrap gap-2 mb-6">
        {categories.map((category) => (
          <Button
            key={category}
            type="button"
            variant={selectedCategory === category ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedCategory(category)}
            className={selectedCategory === category ? '' : 'border-white/20 text-white hover:bg-white/10'}
          >
            {category}
          </Button>
        ))}
      </div>

      {/* User Skills */}
      {userSkills.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-white mb-4">
            Your Skills ({userSkills.length})
          </h3>
          <div className="space-y-4">
            {userSkills.map((userSkill) => (
              <Card key={userSkill.id} className="bg-card/50 border-border/50 p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-medium text-white">
                    {userSkill.skill?.name || 'Unknown Skill'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(userSkill.id)}
                    className="text-destructive hover:text-destructive/80"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <Slider
                  value={getProficiencyValue(userSkill.level || userSkill.proficiency_level)}
                  onChange={(value) => handleProficiencyChange(userSkill.id, value)}
                  min={0}
                  max={100}
                  step={25}
                />
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Suggested Skills */}
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Suggestions</h3>
        <div className="flex flex-wrap gap-2">
          {suggestedSkills.slice(0, 10).map((skill) => (
            <Button
              key={skill.id}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleAddSkill(skill)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              <Plus className="w-4 h-4 mr-1" />
              {skill.name}
            </Button>
          ))}
        </div>
      </div>

      {/* Continue Button */}
      <div className="mt-8">
        <Button
          onClick={handleContinue}
          disabled={saving}
          className="w-full"
          size="lg"
        >
          {saving ? 'Saving...' : 'Continue'}
        </Button>
      </div>
    </motion.div>
  )
}

export default Step2Skills

