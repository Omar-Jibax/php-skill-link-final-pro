import { useState, useEffect } from 'react'
import { Calendar, Target, Award, BarChart3, Users, CheckCircle2, Clock } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { motion } from 'framer-motion'
import { getProjectSkills } from '@/services/projectService'

const OverviewTab = ({ project, members, tasks, isViewer }) => {
  const [projectSkills, setProjectSkills] = useState([])
  const [loadingSkills, setLoadingSkills] = useState(true)

  useEffect(() => {
    const fetchProjectSkills = async () => {
      if (project?.id) {
        try {
          setLoadingSkills(true)
          const skills = await getProjectSkills(project.id)
          setProjectSkills(skills || [])
        } catch (error) {
          console.error('Error fetching project skills:', error)
          setProjectSkills([])
        } finally {
          setLoadingSkills(false)
        }
      }
    }

    fetchProjectSkills()
  }, [project?.id])
  const calculateProgress = () => {
    if (!tasks || tasks.length === 0) return project?.progress || 0
    
    const completedTasks = tasks.filter(t => t.status === 'done').length
    const totalTasks = tasks.length
    return totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
  }

  const progress = calculateProgress()
  const completedTasks = tasks?.filter(t => t.status === 'done').length || 0
  const totalTasks = tasks?.length || 0
  const inProgressTasks = tasks?.filter(t => t.status === 'in_progress').length || 0
  const todoTasks = tasks?.filter(t => t.status === 'todo').length || 0

  const getRequiredSkills = () => {
    // Return fetched project skills
    return projectSkills || []
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Not set'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    })
  }

  return (
    <div className="space-y-6">
      {/* Project Description */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-blue-500" />
            Project Description
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
            {project?.description || project?.summary || 'No description provided.'}
          </p>
        </CardContent>
      </Card>

      {/* Goals */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-green-500" />
            Goals
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <p className="text-gray-700 dark:text-gray-300">
              {project?.summary || 'Build a collaborative project to enhance skills and create meaningful work.'}
            </p>
            {project?.deadline && (
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 mt-4">
                <Calendar className="w-4 h-4" />
                <span>Deadline: {formatDate(project.deadline)}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Progress Bar - Hidden for viewers */}
      {!isViewer && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-purple-500" />
              Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Overall Progress
                  </span>
                  <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                    {progress}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.5 }}
                    className="h-3 rounded-full bg-gradient-to-r from-blue-500 to-purple-600"
                  />
                </div>
              </div>

              {/* Task Stats */}
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-gray-200 dark:border-border">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {todoTasks}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">To Do</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                    {inProgressTasks}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">In Progress</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {completedTasks}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">Done</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Required Skills */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="w-5 h-5 text-orange-500" />
            Required Skills
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingSkills ? (
            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-orange-500"></div>
              <span>Loading skills...</span>
            </div>
          ) : getRequiredSkills().length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {getRequiredSkills().map((projectSkill, idx) => {
                const skill = projectSkill.skill || projectSkill
                return (
                  <span
                    key={idx}
                    className="px-3 py-1.5 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-500/20 dark:to-purple-500/20 border border-blue-200 dark:border-blue-500/30 rounded-full text-sm font-medium text-blue-700 dark:text-blue-300"
                  >
                    {skill.name || skill}
                  </span>
                )
              })}
            </div>
          ) : (
            <p className="text-gray-500 dark:text-gray-400 text-sm">
              No specific skills required. All skill levels welcome!
            </p>
          )}
        </CardContent>
      </Card>

      {/* Team Stats - Hidden for viewers */}
      {!isViewer && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-500" />
              Team Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Team Members</span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {members.length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Created</span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {formatDate(project?.created_at)}
                </span>
              </div>
              {project?.updated_at && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Last Updated</span>
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">
                    {formatDate(project.updated_at)}
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default OverviewTab

