import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { TrendingUp, Award, BarChart3, Target, ArrowUp, ArrowDown, Users, CheckCircle2, Clock, Star, Zap } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { api } from '@/lib/api'
import { showError } from '@/lib/toast'

const SkillsProgressTab = ({ projectId, members, currentUserId }) => {
  const [skillsProgress, setSkillsProgress] = useState([])
  const [teamProgress, setTeamProgress] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadSkillsProgress()
  }, [projectId, members, currentUserId])

  const loadSkillsProgress = async () => {
    setLoading(true)
    try {
      const response = await api.get(`/projects/${projectId}/skills-progress`)
      
      if (response && response.data) {
        setSkillsProgress(response.data.user_skills || [])
        setTeamProgress(response.data.team_skills || [])
        setSummary(response.data.summary || null)
      } else if (response && response.user_skills) {
        // Handle direct response format
        setSkillsProgress(response.user_skills || [])
        setTeamProgress(response.team_skills || [])
        setSummary(response.summary || null)
      } else {
        setSkillsProgress([])
        setTeamProgress([])
        setSummary(null)
      }
    } catch (error) {
      console.error('Error loading skills progress:', error)
      setSkillsProgress([])
      setTeamProgress([])
      setSummary(null)
    } finally {
      setLoading(false)
    }
  }

  const getLevelColor = (level) => {
    if (level >= 4) return 'from-green-500 to-emerald-600'
    if (level >= 3) return 'from-blue-500 to-cyan-600'
    if (level >= 2) return 'from-yellow-500 to-orange-600'
    return 'from-gray-400 to-gray-500'
  }

  const getLevelLabel = (level) => {
    if (level >= 4.5) return 'Expert'
    if (level >= 3.5) return 'Advanced'
    if (level >= 2.5) return 'Intermediate'
    if (level >= 1.5) return 'Beginner'
    return 'Novice'
  }

  const getProgressPercentage = (level) => {
    return Math.min((level / 5) * 100, 100)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading skills progress...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Your Skills Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-500" />
            Your Skills Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          {skillsProgress.length > 0 ? (
            <div className="space-y-3">
              {skillsProgress
                .sort((a, b) => (b.current_level || b.level) - (a.current_level || a.level))
                .map((skillProgress, idx) => {
                  const currentLevel = skillProgress.current_level || skillProgress.level || 1
                  const previousLevel = skillProgress.previous_level || currentLevel
                  const improvement = skillProgress.improvement || 0
                  const tasksCompleted = skillProgress.tasks_completed || 0
                  const progressPercent = getProgressPercentage(currentLevel)
                  
                  return (
                    <motion.div
                      key={skillProgress.skill_id || idx}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="p-4 bg-gradient-to-r from-white to-gray-50 dark:from-background dark:to-gray-900/50 rounded-lg border border-gray-200 dark:border-border hover:shadow-md transition-all"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Award className="w-5 h-5 text-blue-500" />
                            <span className="font-bold text-gray-900 dark:text-white text-lg">
                              {skillProgress.skill?.name || skillProgress.skill_name}
                            </span>
                            {improvement > 0 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400 rounded-full text-xs font-semibold">
                                <ArrowUp className="w-3 h-3" />
                                +{improvement.toFixed(1)}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400 ml-7">
                            <span className="flex items-center gap-1">
                              <Star className="w-4 h-4 text-yellow-500" />
                              {getLevelLabel(currentLevel)}
                            </span>
                            {tasksCompleted > 0 && (
                              <span className="flex items-center gap-1">
                                <CheckCircle2 className="w-4 h-4 text-green-500" />
                                {tasksCompleted} {tasksCompleted === 1 ? 'task' : 'tasks'}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                            {currentLevel.toFixed(1)}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">/ 5.0</div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${progressPercent}%` }}
                            transition={{ delay: idx * 0.05 + 0.2, duration: 0.8, ease: "easeOut" }}
                            className={`h-3 rounded-full bg-gradient-to-r ${getLevelColor(currentLevel)} shadow-sm`}
                          />
                        </div>
                        {previousLevel < currentLevel && (
                          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                            <span>Previous: Level {previousLevel.toFixed(1)}</span>
                            <span className="text-green-600 dark:text-green-400 font-medium">
                              ↑ Improved by {improvement.toFixed(1)} levels
                            </span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )
                })}
            </div>
          ) : (
            <div className="text-center py-8">
              <Award className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400">
                Complete tasks to see your skill improvements here!
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Team Skills Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-purple-500" />
            Team Skills Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          {teamProgress.length > 0 ? (
            <div className="space-y-3">
              {teamProgress.map((skill, idx) => {
                const avgLevel = skill.averageLevel || 0
                const progressPercent = getProgressPercentage(avgLevel)
                const skillGap = skill.skill_gap || 0
                
                return (
                  <motion.div
                    key={skill.skill_id || idx}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="p-4 bg-gradient-to-r from-white to-gray-50 dark:from-background dark:to-gray-900/50 rounded-lg border border-gray-200 dark:border-border hover:shadow-md transition-all"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Target className="w-5 h-5 text-purple-500" />
                          <span className="font-bold text-gray-900 dark:text-white text-lg">
                            {skill.skill_name}
                          </span>
                          <span className="inline-flex items-center px-2 py-0.5 bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-400 rounded-full text-xs font-medium">
                            {skill.memberCount} {skill.memberCount === 1 ? 'member' : 'members'}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400 ml-7">
                          {skill.highestLevel && skill.lowestLevel && (
                            <span>
                              Range: {skill.lowestLevel.toFixed(1)} - {skill.highestLevel.toFixed(1)}
                            </span>
                          )}
                          {skillGap > 0 && (
                            <span className="text-orange-600 dark:text-orange-400">
                              Gap: {skillGap.toFixed(1)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                          {avgLevel.toFixed(1)}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Average</div>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${progressPercent}%` }}
                        transition={{ delay: idx * 0.05 + 0.2, duration: 0.8, ease: "easeOut" }}
                        className={`h-3 rounded-full bg-gradient-to-r ${getLevelColor(avgLevel)} shadow-sm`}
                      />
                    </div>
                  </motion.div>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400">
                Team skills will appear as members complete tasks
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Progress Summary */}
      <Card className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-500/10 dark:to-purple-500/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-blue-500" />
            Collaboration Impact
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="text-center p-4 bg-white dark:bg-background rounded-lg border border-gray-200 dark:border-border hover:shadow-md transition-shadow">
              <div className="flex items-center justify-center mb-2">
                <TrendingUp className="w-6 h-6 text-blue-500" />
              </div>
              <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-1">
                {summary?.skills_improved || skillsProgress.filter(s => (s.improvement || 0) > 0).length}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Skills Improved
              </div>
            </div>
            <div className="text-center p-4 bg-white dark:bg-background rounded-lg border border-gray-200 dark:border-border hover:shadow-md transition-shadow">
              <div className="flex items-center justify-center mb-2">
                <Users className="w-6 h-6 text-purple-500" />
              </div>
              <div className="text-3xl font-bold text-purple-600 dark:text-purple-400 mb-1">
                {summary?.team_skills_count || teamProgress.length}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Team Skills
              </div>
            </div>
            <div className="text-center p-4 bg-white dark:bg-background rounded-lg border border-gray-200 dark:border-border hover:shadow-md transition-shadow">
              <div className="flex items-center justify-center mb-2">
                <CheckCircle2 className="w-6 h-6 text-green-500" />
              </div>
              <div className="text-3xl font-bold text-green-600 dark:text-green-400 mb-1">
                {summary?.tasks_completed_total || 0}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Tasks Completed
              </div>
            </div>
            <div className="text-center p-4 bg-white dark:bg-background rounded-lg border border-gray-200 dark:border-border hover:shadow-md transition-shadow">
              <div className="flex items-center justify-center mb-2">
                <Zap className="w-6 h-6 text-yellow-500" />
              </div>
              <div className="text-3xl font-bold text-yellow-600 dark:text-yellow-400 mb-1">
                {summary?.level_increases_total?.toFixed(1) || skillsProgress.reduce((sum, s) => sum + (s.improvement || 0), 0).toFixed(1)}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Level Increases
              </div>
            </div>
          </div>
          <div className="mt-4 p-4 bg-white dark:bg-background rounded-lg border border-gray-200 dark:border-border">
            <p className="text-sm text-gray-600 dark:text-gray-400 text-center flex items-center justify-center gap-2">
              <Zap className="w-4 h-4 text-blue-500" />
              Your skills improve as you collaborate and complete tasks together!
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default SkillsProgressTab

