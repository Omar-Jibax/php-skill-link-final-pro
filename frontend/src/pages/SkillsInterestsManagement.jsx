import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Plus,
  X,
  Search,
  Star,
  Trash2,
  Edit2,
  Check,
  Sparkles,
  Heart,
  Users
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import BottomNav from '@/components/layout/BottomNav'
import {
  getSkills,
  createSkill,
  getUserSkills,
  addUserSkill,
  updateUserSkill,
  removeUserSkill,
  getUserInterests,
  addUserInterest,
  updateUserInterest,
  removeUserInterest,
  updateSkillCapacity
} from '@/services/skillService'
import { useAuth } from '@/hooks/useAuth'
import { showSuccess, showError, showWarning, showInfo } from '@/lib/toast'
import { useConfirmation } from '@/components/ui/ConfirmationDialog'

const SkillsInterestsManagement = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { showConfirm, ConfirmationDialog } = useConfirmation()
  const [activeTab, setActiveTab] = useState('skills')
  const [searchQuery, setSearchQuery] = useState('')
  const [availableSkills, setAvailableSkills] = useState([])
  const [userSkills, setUserSkills] = useState([])
  const [userInterests, setUserInterests] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateSkill, setShowCreateSkill] = useState(false)
  const [newSkillName, setNewSkillName] = useState('')
  const [newSkillCategory, setNewSkillCategory] = useState('')
  const [newSkillDescription, setNewSkillDescription] = useState('')
  const [creatingSkill, setCreatingSkill] = useState(false)

  // Capacity editing state
  const [editingCapacity, setEditingCapacity] = useState(null) // userSkillId being edited
  const [capacityValue, setCapacityValue] = useState('') // Current input value

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      loadSkills()
    }, 300)
    return () => clearTimeout(debounceTimer)
  }, [searchQuery])

  const loadData = async () => {
    setLoading(true)
    try {
      await Promise.all([
        loadSkills(),
        loadUserSkills(),
        loadUserInterests()
      ])
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadSkills = async () => {
    try {
      const skills = await getSkills(searchQuery)
      setAvailableSkills(skills)
    } catch (error) {
      console.error('Error loading skills:', error)
    }
  }

  const loadUserSkills = async () => {
    try {
      const skills = await getUserSkills(user.id)
      setUserSkills(skills)
    } catch (error) {
      console.error('Error loading user skills:', error)
    }
  }

  const loadUserInterests = async () => {
    try {
      const interests = await getUserInterests(user.id)
      setUserInterests(interests)
    } catch (error) {
      console.error('Error loading user interests:', error)
    }
  }

  const handleCreateSkill = async () => {
    if (!newSkillName.trim()) {
      showWarning('Please enter a skill name')
      return
    }

    setCreatingSkill(true)
    try {
      const skillData = {
        name: newSkillName.trim(),
        category: newSkillCategory.trim() || null,
        description: newSkillDescription.trim() || null
      }

      const newSkill = await createSkill(skillData)
      setAvailableSkills([...availableSkills, newSkill])
      setNewSkillName('')
      setNewSkillCategory('')
      setNewSkillDescription('')
      setShowCreateSkill(false)
      showSuccess('Skill created successfully!')
    } catch (error) {
      console.error('Error creating skill:', error)
      showError(error.message || 'Failed to create skill')
    } finally {
      setCreatingSkill(false)
    }
  }

  const handleAddSkill = async (skill, level = 3) => {
    try {
      // Check if skill already exists
      const existingSkill = userSkills.find(us => us.skill_id === skill.id)
      if (existingSkill) {
        showInfo('This skill is already in your skills list')
        return
      }

      await addUserSkill({
        user_id: user.id,
        skill_id: skill.id,
        level: level
      })

      await loadUserSkills()
      showSuccess('Skill added successfully!')
    } catch (error) {
      console.error('Error adding skill:', error)
      showError(error.message || 'Failed to add skill')
    }
  }

  const handleUpdateSkillLevel = async (userSkillId, newLevel) => {
    try {
      await updateUserSkill(userSkillId, { level: newLevel })
      await loadUserSkills()
      showSuccess('Skill level updated!')
    } catch (error) {
      console.error('Error updating skill level:', error)
      showError(error.message || 'Failed to update skill level')
    }
  }

  const handleRemoveSkill = async (userSkillId) => {
    const userSkill = userSkills.find(us => us.id === userSkillId)
    const skillName = userSkill?.skill?.name || 'this skill'

    const confirmed = await showConfirm({
      title: 'Remove Skill?',
      message: `Are you sure you want to remove "${skillName}" from your skills? This action cannot be undone.`,
      confirmText: 'Remove Skill',
      cancelText: 'Cancel',
      type: 'danger'
    })

    if (!confirmed) {
      return
    }

    try {
      await removeUserSkill(userSkillId)
      await loadUserSkills()
      showSuccess('Skill removed successfully!')
    } catch (error) {
      console.error('Error removing skill:', error)
      showError(error.message || 'Failed to remove skill')
    }
  }

  const handleUpdateCapacity = async (userSkillId, skillId) => {
    try {
      // Convert to integer or null if empty/0
      const maxStudents = capacityValue === '' ? null : parseInt(capacityValue)

      if (maxStudents !== null && (isNaN(maxStudents) || maxStudents < 0)) {
        showWarning('Please enter a valid number of students')
        return
      }

      await updateSkillCapacity(user.id, skillId, maxStudents)
      await loadUserSkills()
      setEditingCapacity(null)
      showSuccess('Capacity updated successfully!')
    } catch (error) {
      console.error('Error updating capacity:', error)
      showError(error.message || 'Failed to update capacity')
    }
  }

  const startEditingCapacity = (userSkill) => {
    setEditingCapacity(userSkill.id)
    setCapacityValue(userSkill.max_students !== null ? userSkill.max_students.toString() : '')
  }

  const handleAddInterest = async (skill, interestLevel = 3) => {
    try {
      // Check if interest already exists
      const existingInterest = userInterests.find(ui => ui.skill_id === skill.id)
      if (existingInterest) {
        showInfo('This interest is already in your interests list')
        return
      }

      await addUserInterest({
        user_id: user.id,
        skill_id: skill.id,
        interest_level: interestLevel
      })

      await loadUserInterests()
      showSuccess('Interest added successfully!')
    } catch (error) {
      console.error('Error adding interest:', error)
      showError(error.message || 'Failed to add interest')
    }
  }

  const handleUpdateInterestLevel = async (userInterestId, newLevel) => {
    try {
      await updateUserInterest(userInterestId, { interest_level: newLevel })
      await loadUserInterests()
      showSuccess('Interest level updated!')
    } catch (error) {
      console.error('Error updating interest level:', error)
      showError(error.message || 'Failed to update interest level')
    }
  }

  const handleRemoveInterest = async (userInterestId) => {
    const userInterest = userInterests.find(ui => ui.id === userInterestId)
    const interestName = userInterest?.skill?.name || 'this interest'

    const confirmed = await showConfirm({
      title: 'Remove Interest?',
      message: `Are you sure you want to remove "${interestName}" from your interests? This action cannot be undone.`,
      confirmText: 'Remove Interest',
      cancelText: 'Cancel',
      type: 'danger'
    })

    if (!confirmed) {
      return
    }

    try {
      await removeUserInterest(userInterestId)
      await loadUserInterests()
      showSuccess('Interest removed successfully!')
    } catch (error) {
      console.error('Error removing interest:', error)
      showError(error.message || 'Failed to remove interest')
    }
  }

  const filteredAvailableSkills = useMemo(() => {
    const userSkillIds = new Set(userSkills.map(us => us.skill_id))
    return availableSkills.filter(skill => !userSkillIds.has(skill.id))
  }, [availableSkills, userSkills])

  const filteredAvailableSkillsForInterests = useMemo(() => {
    const userInterestIds = new Set(userInterests.map(ui => ui.skill_id))
    return availableSkills.filter(skill => !userInterestIds.has(skill.id))
  }, [availableSkills, userInterests])

  const renderStars = (level, maxLevel = 5, onUpdate) => {
    return (
      <div className="flex gap-1">
        {Array.from({ length: maxLevel }, (_, i) => i + 1).map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onUpdate && onUpdate(star)}
            className={`transition-colors ${star <= level
                ? 'text-yellow-500 hover:text-yellow-600'
                : 'text-gray-300 hover:text-gray-400'
              }`}
          >
            <Star className="w-4 h-4 fill-current" />
          </button>
        ))}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-background pb-20 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white dark:bg-background border-b border-gray-200 dark:border-border shadow-sm">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="text-gray-600 dark:text-foreground hover:bg-gray-100 dark:hover:bg-secondary"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <h1 className="text-xl font-semibold text-gray-900 dark:text-foreground">
                Manage Skills & Interests
              </h1>
            </div>
            <Button
              onClick={() => setShowCreateSkill(!showCreateSkill)}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Skill
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-6 space-y-6">
        {/* Create Skill Form */}
        {showCreateSkill && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Card className="admin-card border-blue-200 dark:border-blue-500/30">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                    Create New Skill
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setShowCreateSkill(false)
                      setNewSkillName('')
                      setNewSkillCategory('')
                      setNewSkillDescription('')
                    }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                    Skill Name *
                  </label>
                  <Input
                    value={newSkillName}
                    onChange={(e) => setNewSkillName(e.target.value)}
                    placeholder="e.g., React, Python, Design"
                    className="bg-white dark:bg-background border-gray-200 dark:border-border"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                    Category (optional)
                  </label>
                  <Input
                    value={newSkillCategory}
                    onChange={(e) => setNewSkillCategory(e.target.value)}
                    placeholder="e.g., Programming, Design, Marketing"
                    className="bg-white dark:bg-background border-gray-200 dark:border-border"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                    Description (optional)
                  </label>
                  <Input
                    value={newSkillDescription}
                    onChange={(e) => setNewSkillDescription(e.target.value)}
                    placeholder="Brief description of the skill"
                    className="bg-white dark:bg-background border-gray-200 dark:border-border"
                  />
                </div>
                <Button
                  onClick={handleCreateSkill}
                  disabled={creatingSkill || !newSkillName.trim()}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {creatingSkill ? 'Creating...' : 'Create Skill'}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-white dark:bg-background border border-gray-200 dark:border-border mb-6">
            <TabsTrigger
              value="skills"
              className="data-[state=active]:bg-blue-50 dark:data-[state=active]:bg-blue-500/10"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              My Skills
            </TabsTrigger>
            <TabsTrigger
              value="interests"
              className="data-[state=active]:bg-blue-50 dark:data-[state=active]:bg-blue-500/10"
            >
              <Heart className="w-4 h-4 mr-2" />
              My Interests
            </TabsTrigger>
          </TabsList>

          {/* Skills Tab */}
          <TabsContent value="skills" className="space-y-6">
            {/* My Skills */}
            <Card className="admin-card">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                  My Skills ({userSkills.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-gray-500 dark:text-foreground/70">
                    Loading skills...
                  </div>
                ) : userSkills.length > 0 ? (
                  <div className="space-y-3">
                    {userSkills.map((userSkill) => (
                      <div
                        key={userSkill.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-gray-50 dark:bg-secondary/30 rounded-lg border border-gray-200 dark:border-border gap-4"
                      >
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900 dark:text-foreground mb-2">
                            {userSkill.skill?.name || 'Unknown Skill'}
                          </h4>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                            <div className="flex items-center">
                              <span className="text-sm text-gray-600 dark:text-foreground/70 mr-2 min-w-[50px]">
                                Level:
                              </span>
                              {renderStars(
                                userSkill.level,
                                5,
                                (level) => handleUpdateSkillLevel(userSkill.id, level)
                              )}
                            </div>

                            <div className="flex items-center">
                              <span className="text-sm text-gray-600 dark:text-foreground/70 mr-2 min-w-[50px]">
                                Capacity:
                              </span>
                              {editingCapacity === userSkill.id ? (
                                <div className="flex items-center gap-2">
                                  <div className="relative w-24">
                                    <Users className="absolute left-2 top-1/2 transform -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                                    <Input
                                      type="number"
                                      min="0"
                                      value={capacityValue}
                                      onChange={(e) => setCapacityValue(e.target.value)}
                                      placeholder="∞"
                                      className="h-8 pl-8 pr-2 bg-white dark:bg-background text-sm"
                                      autoFocus
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleUpdateCapacity(userSkill.id, userSkill.skill_id)
                                        if (e.key === 'Escape') setEditingCapacity(null)
                                      }}
                                    />
                                  </div>
                                  <Button
                                    size="sm"
                                    className="h-8 w-8 p-0 bg-green-600 hover:bg-green-700 text-white"
                                    onClick={() => handleUpdateCapacity(userSkill.id, userSkill.skill_id)}
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-8 w-8 p-0"
                                    onClick={() => setEditingCapacity(null)}
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </Button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2 group">
                                  <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-background border border-gray-200 dark:border-border rounded text-sm text-gray-700 dark:text-foreground/80">
                                    <Users className="w-3.5 h-3.5 text-blue-500" />
                                    <span>
                                      {userSkill.max_students !== null ? userSkill.max_students : 'Unlimited'}
                                    </span>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={() => startEditingCapacity(userSkill)}
                                  >
                                    <Edit2 className="w-3.5 h-3.5 text-gray-500" />
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveSkill(userSkill.id)}
                          className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 self-start sm:self-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Sparkles className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-foreground/30" />
                    <p className="text-gray-500 dark:text-foreground/70 mb-4">
                      No skills added yet
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Add Skills */}
            <Card className="admin-card">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                  Add Skills
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search skills..."
                    className="bg-white dark:bg-background border-gray-200 dark:border-border pl-10"
                  />
                </div>
                <div className="max-h-96 overflow-y-auto space-y-2">
                  {filteredAvailableSkills.length > 0 ? (
                    filteredAvailableSkills.map((skill) => (
                      <div
                        key={skill.id}
                        className="flex items-center justify-between p-3 bg-white dark:bg-background border border-gray-200 dark:border-border rounded-lg hover:bg-gray-50 dark:hover:bg-secondary/30"
                      >
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900 dark:text-foreground">
                            {skill.name}
                          </h4>
                          {skill.category && (
                            <p className="text-sm text-gray-500 dark:text-foreground/70">
                              {skill.category}
                            </p>
                          )}
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleAddSkill(skill)}
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Add
                        </Button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500 dark:text-foreground/70">
                      {searchQuery ? 'No skills found' : 'No available skills'}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Interests Tab */}
          <TabsContent value="interests" className="space-y-6">
            {/* My Interests */}
            <Card className="admin-card">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                  My Interests ({userInterests.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-gray-500 dark:text-foreground/70">
                    Loading interests...
                  </div>
                ) : userInterests.length > 0 ? (
                  <div className="space-y-3">
                    {userInterests.map((userInterest) => (
                      <div
                        key={userInterest.id}
                        className="flex items-center justify-between p-4 bg-gray-50 dark:bg-secondary/30 rounded-lg border border-gray-200 dark:border-border"
                      >
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900 dark:text-foreground mb-2">
                            {userInterest.skill?.name || 'Unknown Interest'}
                          </h4>
                          <div className="flex items-center gap-4">
                            <div>
                              <span className="text-sm text-gray-600 dark:text-foreground/70 mr-2">
                                Interest Level:
                              </span>
                              {renderStars(
                                userInterest.interest_level,
                                5,
                                (level) => handleUpdateInterestLevel(userInterest.id, level)
                              )}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveInterest(userInterest.id)}
                          className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Heart className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-foreground/30" />
                    <p className="text-gray-500 dark:text-foreground/70 mb-4">
                      No interests added yet
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Add Interests */}
            <Card className="admin-card">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                  Add Interests
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search interests..."
                    className="bg-white dark:bg-background border-gray-200 dark:border-border pl-10"
                  />
                </div>
                <div className="max-h-96 overflow-y-auto space-y-2">
                  {filteredAvailableSkillsForInterests.length > 0 ? (
                    filteredAvailableSkillsForInterests.map((skill) => (
                      <div
                        key={skill.id}
                        className="flex items-center justify-between p-3 bg-white dark:bg-background border border-gray-200 dark:border-border rounded-lg hover:bg-gray-50 dark:hover:bg-secondary/30"
                      >
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900 dark:text-foreground">
                            {skill.name}
                          </h4>
                          {skill.category && (
                            <p className="text-sm text-gray-500 dark:text-foreground/70">
                              {skill.category}
                            </p>
                          )}
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleAddInterest(skill)}
                          className="bg-purple-600 hover:bg-purple-700 text-white"
                        >
                          <Heart className="w-4 h-4 mr-1" />
                          Add
                        </Button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500 dark:text-foreground/70">
                      {searchQuery ? 'No interests found' : 'No available interests'}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Beautiful Confirmation Dialog */}
      <ConfirmationDialog />

      <BottomNav />
    </div>
  )
}
export default SkillsInterestsManagement

