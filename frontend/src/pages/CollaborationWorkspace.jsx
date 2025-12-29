import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  ArrowLeft,
  Bell,
  Users,
  CheckCircle2,
  Clock,
  Circle,
  MoreVertical,
  MessageSquare,
  UserPlus,
  X,
  Send,
  Paperclip,
  Smile,
  FileText,
  Folder,
  Link as LinkIcon,
  Github,
  TrendingUp,
  Award,
  Target,
  Calendar,
  BarChart3
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getProject, getProjectMembers, getUserPermissions } from '@/services/projectService'
import { getProjectTasks } from '@/services/taskService'
import { useAuth } from '@/hooks/useAuth'
import { showSuccess, showError } from '@/lib/toast'
import BottomNav from '@/components/layout/BottomNav'
import CollaborationHeader from '@/components/collaboration/CollaborationHeader'
import TeamMembersSidebar from '@/components/collaboration/TeamMembersSidebar'
import OverviewTab from '@/components/collaboration/OverviewTab'
import ChatTab from '@/components/collaboration/ChatTab'
import TasksTab from '@/components/collaboration/TasksTab'
import FilesTab from '@/components/collaboration/FilesTab'
import SkillsProgressTab from '@/components/collaboration/SkillsProgressTab'

const CollaborationWorkspace = () => {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [project, setProject] = useState(null)
  const [members, setMembers] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [userPermissions, setUserPermissions] = useState(null)
  const [userRole, setUserRole] = useState('viewer') // 'viewer', 'member', 'owner'

  useEffect(() => {
    loadCollaborationData()
  }, [projectId])

  // Reset active tab if viewer tries to access hidden tabs
  useEffect(() => {
    if (userRole === 'viewer' && activeTab !== 'overview') {
      setActiveTab('overview')
    }
  }, [userRole, activeTab])

  const loadCollaborationData = async () => {
    setLoading(true)
    try {
      const [projectData, membersData, tasksData, permissionsData] = await Promise.all([
        getProject(projectId),
        getProjectMembers(projectId),
        getProjectTasks(projectId),
        getUserPermissions(projectId).catch(() => null) // Gracefully handle if endpoint doesn't exist
      ])
      setProject(projectData)
      setMembers(membersData || [])
      setTasks(tasksData || [])
      
      // Determine user role and permissions
      if (permissionsData) {
        setUserPermissions(permissionsData.permissions || {})
        if (permissionsData.is_owner) {
          setUserRole('owner')
        } else if (permissionsData.is_member) {
          setUserRole('member')
        } else {
          setUserRole('viewer')
        }
      } else {
        // Fallback: determine role from members array
        const isOwner = projectData?.owner_id === user?.id
        const isMember = (membersData || []).some(m => (m.user_id || m.user?.id) === user?.id)
        
        if (isOwner) {
          setUserRole('owner')
          setUserPermissions({}) // Owner has all permissions
        } else if (isMember) {
          setUserRole('member')
          setUserPermissions({}) // Default no permissions for members
        } else {
          setUserRole('viewer')
          setUserPermissions({})
        }
      }
    } catch (error) {
      console.error('Error loading collaboration data:', error)
      showError('Failed to load collaboration workspace')
    } finally {
      setLoading(false)
    }
  }

  // Determine user role and permissions
  const currentUserMember = members.find(m => (m.user_id || m.user?.id) === user?.id)
  const currentUserRole = currentUserMember?.role || 'Member'
  const isOwner = userRole === 'owner' || project?.owner_id === user?.id
  const isMember = userRole === 'member' || userRole === 'owner'
  const isViewer = userRole === 'viewer'
  
  // Check if member has task permissions
  const canCreateTasks = isOwner || userPermissions?.can_create_tasks || userPermissions?.can_manage_tasks
  const canEditTasks = isOwner || userPermissions?.can_edit_tasks || userPermissions?.can_manage_tasks
  const canDeleteTasks = isOwner || userPermissions?.can_delete_tasks || userPermissions?.can_manage_tasks
  const canAssignTasks = isOwner || userPermissions?.can_assign_tasks || userPermissions?.can_manage_tasks

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading collaboration workspace...</p>
        </div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 dark:text-gray-400 mb-4">Project not found</p>
          <Button onClick={() => navigate(-1)}>Go Back</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-background pb-20 md:pb-0">
      {/* Header */}
      <CollaborationHeader 
        project={project}
        currentUserRole={currentUserRole}
        isOwner={isOwner}
        isViewer={isViewer}
        projectId={projectId}
        onRefresh={loadCollaborationData}
      />

      <div className="flex h-[calc(100vh-80px)]">
        {/* Team Members Sidebar - Hidden for viewers */}
        {!isViewer && (
          <TeamMembersSidebar
            members={members}
            currentUserId={user?.id}
            isOwner={isOwner}
            projectId={projectId}
            onMemberUpdate={loadCollaborationData}
            open={sidebarOpen}
            onToggle={() => setSidebarOpen(!sidebarOpen)}
          />
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
            <div className="border-b border-gray-200 dark:border-border bg-white dark:bg-background px-4 sm:px-6 lg:px-8">
              <TabsList className="w-full justify-start bg-transparent h-auto p-0">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-blue-500/10 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 rounded-lg px-4 py-2"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Overview
                </TabsTrigger>
                {/* Chat, Tasks, Files, Skills tabs - Hidden for viewers */}
                {!isViewer && (
                  <>
                    <TabsTrigger 
                      value="chat"
                      className="data-[state=active]:bg-blue-500/10 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 rounded-lg px-4 py-2"
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Chat
                    </TabsTrigger>
                    <TabsTrigger 
                      value="tasks"
                      className="data-[state=active]:bg-blue-500/10 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 rounded-lg px-4 py-2"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Tasks
                    </TabsTrigger>
                    <TabsTrigger 
                      value="files"
                      className="data-[state=active]:bg-blue-500/10 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 rounded-lg px-4 py-2"
                    >
                      <Folder className="w-4 h-4 mr-2" />
                      Files
                    </TabsTrigger>
                    <TabsTrigger 
                      value="skills"
                      className="data-[state=active]:bg-blue-500/10 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 rounded-lg px-4 py-2"
                    >
                      <TrendingUp className="w-4 h-4 mr-2" />
                      Skills & Progress
                    </TabsTrigger>
                  </>
                )}
              </TabsList>
            </div>

            <div className="flex-1 overflow-auto px-4 sm:px-6 lg:px-8 py-6">
              <TabsContent value="overview" className="mt-0">
                <OverviewTab 
                  project={project}
                  members={members}
                  tasks={tasks}
                  isViewer={isViewer}
                />
              </TabsContent>

              {/* Chat, Tasks, Files, Skills tabs - Hidden for viewers */}
              {!isViewer && (
                <>
                  <TabsContent value="chat" className="mt-0 h-full">
                    <ChatTab 
                      projectId={projectId}
                      currentUserId={user?.id}
                      members={members}
                    />
                  </TabsContent>

                  <TabsContent value="tasks" className="mt-0 h-full">
                    <TasksTab 
                      projectId={projectId}
                      tasks={tasks}
                      members={members}
                      currentUserId={user?.id}
                      isOwner={isOwner}
                      canCreateTasks={canCreateTasks}
                      canEditTasks={canEditTasks}
                      canDeleteTasks={canDeleteTasks}
                      canAssignTasks={canAssignTasks}
                      onTaskUpdate={loadCollaborationData}
                    />
                  </TabsContent>

                  <TabsContent value="files" className="mt-0 h-full">
                    <FilesTab 
                      projectId={projectId}
                      project={project}
                      isOwner={isOwner}
                      isMember={isMember}
                    />
                  </TabsContent>

                  <TabsContent value="skills" className="mt-0 h-full">
                    <SkillsProgressTab 
                      projectId={projectId}
                      members={members}
                      currentUserId={user?.id}
                    />
                  </TabsContent>
                </>
              )}
            </div>
          </Tabs>
        </div>
      </div>

      <BottomNav />
    </div>
  )
}

export default CollaborationWorkspace

