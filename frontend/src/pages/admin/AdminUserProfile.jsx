import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, User, Mail, Phone, Calendar, Briefcase, Award, Save } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import AdminPageLayout from '@/layouts/AdminPageLayout'
import { getUsersAdmin, updateUserAdmin } from '@/services/adminService'
import { getUserSkills, getUserInterests } from '@/services/onboardingService'
import { getProjects } from '@/services/projectService'

const AdminUserProfile = () => {
  const { userId } = useParams()
  const navigate = useNavigate()
  const [userProfile, setUserProfile] = useState(null)
  const [skills, setSkills] = useState([])
  const [projects, setProjects] = useState([])
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('profile')

  const { register, handleSubmit, setValue, watch } = useForm()

  useEffect(() => {
    loadUserProfile()
  }, [userId])

  const loadUserProfile = async () => {
    setLoading(true)
    try {
      const users = await getUsersAdmin({ id: userId })
      const user = users.find((u) => u.id === parseInt(userId)) || users[0]
      setUserProfile(user)

      setValue('full_name', user.full_name)
      setValue('student_id', user.student_id || '')
      setValue('role', user.role?.name || '')
      setValue('join_date', user.created_at ? new Date(user.created_at).toISOString().split('T')[0] : '')
      setValue('email', user.email)
      setValue('phone', user.phone || '')

      const [skillsData, projectsData] = await Promise.all([
        getUserSkills(userId),
        getProjects({ ownerId: userId }),
      ])

      setSkills(skillsData)
      setProjects(projectsData)

      setActivity([
        { id: 1, action: 'Created project', project: 'Project Alpha', timestamp: '2 days ago' },
        { id: 2, action: 'Updated profile', timestamp: '1 week ago' },
        { id: 3, action: 'Joined platform', timestamp: '1 month ago' },
      ])
    } catch (error) {
      console.error('Error loading user profile:', error)
    } finally {
      setLoading(false)
    }
  }

  const onSubmit = async (data) => {
    setSaving(true)
    try {
      await updateUserAdmin(userId, data)
      await loadUserProfile()
      alert('User updated successfully!')
    } catch (error) {
      console.error('Error updating user:', error)
      alert(error.message || 'Failed to update user')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-background flex items-center justify-center">
        <div className="text-gray-600 dark:text-white">Loading...</div>
      </div>
    )
  }

  if (!userProfile) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-background flex items-center justify-center">
        <div className="text-gray-600 dark:text-white">User not found</div>
      </div>
    )
  }

  return (
    <AdminPageLayout
      title={userProfile.full_name || 'User Profile'}
      headerActions={
        <Button
          variant="outline"
          onClick={() => navigate('/admin/users')}
          className="border-gray-200 dark:border-border"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
      }
    >
      {/* User Header Card */}
      <Card className="admin-card mb-6">
        <CardContent className="p-6">
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg">
              {userProfile.profile_photo ? (
                <img
                  src={userProfile.profile_photo}
                  alt={userProfile.full_name}
                  className="w-full h-full rounded-xl object-cover"
                />
              ) : (
                <span>{userProfile.full_name?.charAt(0) || 'U'}</span>
              )}
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-foreground mb-1">
                {userProfile.full_name || 'Unknown User'}
              </h2>
              <p className="text-gray-600 dark:text-foreground/70 mb-2">{userProfile.email}</p>
              <div className="flex items-center gap-4 text-sm">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300">
                  {userProfile.role?.name || 'Student'}
                </span>
                <span className="text-gray-500 dark:text-foreground/50">
                  ID: {userProfile.student_id || userProfile.id}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 bg-white dark:bg-background border border-gray-200 dark:border-border mb-6">
          <TabsTrigger value="profile" className="data-[state=active]:bg-blue-50 dark:data-[state=active]:bg-blue-500/10">
            Profile
          </TabsTrigger>
          <TabsTrigger value="skills" className="data-[state=active]:bg-blue-50 dark:data-[state=active]:bg-blue-500/10">
            Skills
          </TabsTrigger>
          <TabsTrigger value="projects" className="data-[state=active]:bg-blue-50 dark:data-[state=active]:bg-blue-500/10">
            Projects
          </TabsTrigger>
          <TabsTrigger value="activity" className="data-[state=active]:bg-blue-50 dark:data-[state=active]:bg-blue-500/10">
            Activity
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Info */}
            <Card className="admin-card">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 dark:bg-blue-500/20 rounded-lg">
                    <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                    Basic Information
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                    Full Name
                  </label>
                  <Input
                    {...register('full_name')}
                    className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                    Student ID
                  </label>
                  <Input
                    {...register('student_id')}
                    className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                    Role
                  </label>
                  <Input
                    {...register('role')}
                    className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                    Join Date
                  </label>
                  <div className="relative">
                    <Calendar 
                      className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 cursor-pointer hover:text-gray-600 dark:hover:text-gray-300 transition-colors z-10" 
                      onClick={(e) => {
                        e.preventDefault()
                        const input = e.currentTarget.nextElementSibling
                        if (input && input.showPicker) {
                          input.showPicker()
                        } else {
                          input?.focus()
                          input?.click()
                        }
                      }}
                    />
                    <Input
                      type="date"
                      {...register('join_date')}
                      className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground pl-10 cursor-pointer"
                      onClick={(e) => {
                        if (e.target.showPicker) {
                          e.target.showPicker()
                        }
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Contact Details */}
            <Card className="admin-card">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 dark:bg-green-500/20 rounded-lg">
                    <Mail className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                    Contact Details
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                    Email Address
                  </label>
                  <Input
                    type="email"
                    {...register('email')}
                    className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                    Phone Number
                  </label>
                  <Input
                    type="tel"
                    {...register('phone')}
                    className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/admin/users')}
                className="flex-1 border-gray-200 dark:border-border"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={saving} 
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Save className="w-4 h-4 mr-2" />
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </TabsContent>

        <TabsContent value="skills">
          <Card className="admin-card">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 dark:bg-purple-500/20 rounded-lg">
                  <Award className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                </div>
                <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                  Skills
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {skills.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {skills.map((userSkill) => (
                    <span
                      key={userSkill.id}
                      className="px-3 py-1.5 bg-blue-100 dark:bg-blue-500/20 border border-blue-200 dark:border-blue-500/30 rounded-lg text-sm font-medium text-blue-800 dark:text-blue-300"
                    >
                      {userSkill.skill?.name || 'Unknown'}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 dark:text-foreground/70">No skills added</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="projects">
          <Card className="admin-card">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-100 dark:bg-orange-500/20 rounded-lg">
                  <Briefcase className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                </div>
                <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                  Projects ({projects.length})
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {projects.length > 0 ? (
                <div className="space-y-3">
                  {projects.map((project) => (
                    <div
                      key={project.id}
                      className="p-4 bg-gray-50 dark:bg-secondary/30 rounded-lg border border-gray-200 dark:border-border cursor-pointer hover:bg-gray-100 dark:hover:bg-secondary/50 transition-colors"
                      onClick={() => navigate(`/projects/${project.id}`)}
                    >
                      <h4 className="font-semibold text-gray-900 dark:text-foreground mb-1">{project.title}</h4>
                      <p className="text-sm text-gray-600 dark:text-foreground/70">{project.description}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 dark:text-foreground/70">No projects found</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card className="admin-card">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-100 dark:bg-indigo-500/20 rounded-lg">
                  <Calendar className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                  Activity
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {activity.length > 0 ? (
                <div className="space-y-3">
                  {activity.map((item) => (
                    <div key={item.id} className="p-4 bg-gray-50 dark:bg-secondary/30 rounded-lg border border-gray-200 dark:border-border">
                      <p className="font-medium text-gray-900 dark:text-foreground mb-1">{item.action}</p>
                      {item.project && (
                        <p className="text-sm text-blue-600 dark:text-blue-400 mb-1">Project: {item.project}</p>
                      )}
                      <p className="text-xs text-gray-500 dark:text-foreground/50">{item.timestamp}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 dark:text-foreground/70">No activity found</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AdminPageLayout>
  )
}

export default AdminUserProfile
