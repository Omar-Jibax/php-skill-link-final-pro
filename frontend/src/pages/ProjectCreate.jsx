import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { X, ArrowLeft, Bold, Italic, Underline, Link as LinkIcon, Plus, Trash2, Save, Calendar, Eye, Globe, Lock, Users } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { createProject, updateProject, getProject, getProjectSkills, addProjectSkill, removeProjectSkill } from '@/services/projectService'
import { getSkills } from '@/services/onboardingService'
import { useAuth } from '@/hooks/useAuth'
import { showSuccess, showError } from '@/lib/toast'

const projectSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  visibility: z.enum(['public', 'private', 'connections_only']),
  deadline: z.string().optional(),
  max_requests: z.union([z.number().int().positive(), z.null()]).optional(),
  unlimited_requests: z.boolean().optional(),
})

const ProjectCreate = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const isEdit = !!id
  const searchParams = new URLSearchParams(window.location.search)
  const collaborateUserId = searchParams.get('collaborate')
  const [activeTab, setActiveTab] = useState('form')
  const [selectedSkills, setSelectedSkills] = useState([])
  const [availableSkills, setAvailableSkills] = useState([])
  const [skillSearch, setSkillSearch] = useState('')
  const [projectLinks, setProjectLinks] = useState([{ label: '', url: '' }])
  const [loading, setLoading] = useState(false)
  const [formattingState, setFormattingState] = useState({ bold: false, italic: false, underline: false })
  const [unlimitedRequests, setUnlimitedRequests] = useState(true)
  const textareaRef = useRef(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      visibility: 'public',
    },
  })

  useEffect(() => {
    if (isEdit) {
      loadProject()
    }
    loadSkills()
  }, [id])

  const loadProject = async () => {
    try {
      const project = await getProject(id)
      setValue('title', project.title)
      setValue('description', project.description)
      setValue('visibility', project.visibility)
      setValue('deadline', project.deadline ? new Date(project.deadline).toISOString().split('T')[0] : '')
      if (project.max_requests !== null && project.max_requests !== undefined) {
        setValue('max_requests', project.max_requests)
        setUnlimitedRequests(false)
      } else {
        setUnlimitedRequests(true)
        setValue('max_requests', null)
      }

      const skills = await getProjectSkills(id)
      setSelectedSkills(skills)

      if (project.links) {
        setProjectLinks(project.links)
      }
    } catch (error) {
      console.error('Error loading project:', error)
    }
  }

  const loadSkills = async () => {
    try {
      const skills = await getSkills(skillSearch)
      setAvailableSkills(skills)
    } catch (error) {
      console.error('Error loading skills:', error)
    }
  }

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      loadSkills()
    }, 300)
    return () => clearTimeout(debounceTimer)
  }, [skillSearch])

  const handleAddSkill = (skill) => {
    if (!selectedSkills.find((s) => s.skill_id === skill.id)) {
      setSelectedSkills([...selectedSkills, { skill, skill_id: skill.id }])
    }
  }

  const handleRemoveSkill = (skillId) => {
    setSelectedSkills(selectedSkills.filter((s) => s.skill_id !== skillId))
  }

  const handleAddLink = () => {
    setProjectLinks([...projectLinks, { label: '', url: '' }])
  }

  const handleRemoveLink = (index) => {
    setProjectLinks(projectLinks.filter((_, i) => i !== index))
  }

  const handleLinkChange = (index, field, value) => {
    const newLinks = [...projectLinks]
    newLinks[index][field] = value
    setProjectLinks(newLinks)
  }

  const applyFormatting = (format) => {
    const textarea = textareaRef.current
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selectedText = textarea.value.substring(start, end)
    const beforeText = textarea.value.substring(0, start)
    const afterText = textarea.value.substring(end)

    let formattedText = ''
    switch (format) {
      case 'bold':
        formattedText = `**${selectedText}**`
        break
      case 'italic':
        formattedText = `*${selectedText}*`
        break
      case 'underline':
        formattedText = `<u>${selectedText}</u>`
        break
      case 'link':
        const url = prompt('Enter URL:')
        if (url) {
          formattedText = `[${selectedText || 'link'}](${url})`
        } else {
          return
        }
        break
      default:
        formattedText = selectedText
    }

    const newValue = beforeText + formattedText + afterText
    setValue('description', newValue)
    
    setTimeout(() => {
      textarea.focus()
      textarea.setSelectionRange(start + formattedText.length, start + formattedText.length)
    }, 0)
  }

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      // Prepare project data - exclude 'links' and 'unlimited_requests' as they're not database fields
      const { links, unlimited_requests, ...projectFields } = data
      const projectData = {
        ...projectFields,
        owner_id: user.id,
        status: 'ongoing', // Valid values: 'ongoing', 'completed', 'cancelled'
        // Set max_requests to null if unlimited, otherwise use the provided value
        max_requests: unlimitedRequests ? null : (data.max_requests || null),
        // Note: links are not stored in projects table, they can be handled separately if needed
      }

      let project
      if (isEdit) {
        project = await updateProject(id, projectData)
      } else {
        project = await createProject(projectData)
      }

      if (project.id) {
        const currentSkills = await getProjectSkills(project.id)
        for (const skill of currentSkills) {
          await removeProjectSkill(project.id, skill.skill_id)
        }

        for (const skill of selectedSkills) {
          await addProjectSkill({
            project_id: project.id,
            skill_id: skill.skill_id,
          })
        }
      }

      if (isEdit) {
        showSuccess('Project updated successfully!')
        navigate(`/projects/${project.id || id}`)
      } else {
        showSuccess('Project created successfully!')
        
        // If this was created from a collaboration request, send invitation and navigate to workspace
        if (collaborateUserId) {
          try {
            // Send project invitation to the matched user
            const { sendProjectInvitation } = await import('@/services/projectService')
            await sendProjectInvitation(project.id, collaborateUserId, 'Let\'s collaborate on this project!')
            
            // Navigate to collaboration workspace
            navigate(`/collaboration/${project.id}`)
          } catch (error) {
            console.error('Error sending collaboration invitation:', error)
            // Still navigate to collaboration workspace even if invitation fails
            navigate(`/collaboration/${project.id}`)
          }
        } else {
          navigate(`/projects/${project.id || id}`)
        }
      }
    } catch (error) {
      console.error('Error saving project:', error)
      showError(error.message || 'Failed to save project')
    } finally {
      setLoading(false)
    }
  }

  const title = watch('title')
  const description = watch('description')
  const visibility = watch('visibility')

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white dark:bg-background border-b border-gray-200 dark:border-border shadow-sm">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="text-gray-600 dark:text-foreground hover:bg-gray-100 dark:hover:bg-secondary rounded-full transition-all hover:scale-110"
                title="Go back"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <h1 className="text-xl font-semibold text-gray-900 dark:text-foreground">
                {isEdit ? 'Edit Project' : 'Create Project'}
              </h1>
            </div>
            <Button
              onClick={handleSubmit(onSubmit)}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Save className="w-4 h-4 mr-2" />
              {loading ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-white dark:bg-background border border-gray-200 dark:border-border mb-6">
            <TabsTrigger 
              value="form" 
              className="data-[state=active]:bg-blue-50 dark:data-[state=active]:bg-blue-500/10 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400"
            >
              Form
            </TabsTrigger>
            <TabsTrigger 
              value="preview"
              className="data-[state=active]:bg-blue-50 dark:data-[state=active]:bg-blue-500/10 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400"
            >
              Preview
            </TabsTrigger>
          </TabsList>

          <TabsContent value="form" className="space-y-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Project Title */}
              <Card className="admin-card">
                <CardContent className="p-6">
                  <div>
                    <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                      Project Title
                    </label>
                    <Input
                      id="title"
                      {...register('title')}
                      placeholder="Enter a title for your project"
                      className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground placeholder:text-gray-400 dark:placeholder:text-foreground/50"
                    />
                    {errors.title && (
                      <p className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.title.message}</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Description with Rich Text Editor */}
              <Card className="admin-card">
                <CardContent className="p-0">
                  <div>
                    <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2 px-6 pt-6">
                      Description
                    </label>
                    {/* Rich Text Editor Toolbar */}
                    <div className="flex items-center gap-1 px-6 pb-2 border-b border-gray-200 dark:border-border">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => applyFormatting('bold')}
                        className={`h-8 w-8 p-0 ${formattingState.bold ? 'bg-gray-100 dark:bg-secondary' : ''}`}
                        title="Bold"
                      >
                        <Bold className="w-4 h-4 text-gray-700 dark:text-foreground" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => applyFormatting('italic')}
                        className={`h-8 w-8 p-0 ${formattingState.italic ? 'bg-gray-100 dark:bg-secondary' : ''}`}
                        title="Italic"
                      >
                        <Italic className="w-4 h-4 text-gray-700 dark:text-foreground" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => applyFormatting('underline')}
                        className={`h-8 w-8 p-0 ${formattingState.underline ? 'bg-gray-100 dark:bg-secondary' : ''}`}
                        title="Underline"
                      >
                        <Underline className="w-4 h-4 text-gray-700 dark:text-foreground" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => applyFormatting('link')}
                        className="h-8 w-8 p-0"
                        title="Add Link"
                      >
                        <LinkIcon className="w-4 h-4 text-gray-700 dark:text-foreground" />
                      </Button>
                    </div>
                    <Textarea
                      id="description"
                      ref={textareaRef}
                      {...register('description')}
                      placeholder="Describe your project in detail..."
                      className="bg-white dark:bg-background border-0 border-t border-gray-200 dark:border-border text-gray-900 dark:text-foreground placeholder:text-gray-400 dark:placeholder:text-foreground/50 min-h-[200px] resize-y rounded-none px-6 py-4"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Additional Fields */}
              <Card className="admin-card">
                <CardContent className="p-6 space-y-6">
                  {/* Visibility */}
                  <div>
                    <label htmlFor="visibility" className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                      Visibility
                    </label>
                    <div className="relative">
                      <select
                        id="visibility"
                        {...register('visibility')}
                        className="w-full bg-white dark:bg-background border border-gray-200 dark:border-border rounded-md px-3 py-2 text-gray-900 dark:text-foreground appearance-none pr-10"
                      >
                        <option value="public">Public - Anyone can view</option>
                        <option value="team">Team - Only team members</option>
                        <option value="private">Private - Only you</option>
                      </select>
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
                        {visibility === 'public' ? (
                          <Globe className="w-4 h-4 text-gray-400" />
                        ) : visibility === 'team' ? (
                          <Users className="w-4 h-4 text-gray-400" />
                        ) : (
                          <Lock className="w-4 h-4 text-gray-400" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Deadline */}
                  <div>
                    <label htmlFor="deadline" className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                      Deadline
                    </label>
                    <div className="relative">
                      <Input
                        id="deadline"
                        type="date"
                        {...register('deadline')}
                        className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground pr-10 cursor-pointer"
                        onClick={(e) => {
                          if (e.target.showPicker) {
                            e.target.showPicker()
                          }
                        }}
                      />
                      <Calendar 
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 cursor-pointer hover:text-gray-600 dark:hover:text-gray-300 transition-colors z-10" 
                        onClick={(e) => {
                          e.preventDefault()
                          const input = e.currentTarget.previousElementSibling
                          if (input && input.showPicker) {
                            input.showPicker()
                          } else {
                            input?.focus()
                            input?.click()
                          }
                        }}
                      />
                    </div>
                  </div>

                  {/* Maximum Join Requests */}
                  <div>
                    <label htmlFor="max_requests" className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                      Maximum Join Requests
                    </label>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                      Set the maximum number of students who can request to join this project.
                      Once the limit is reached, new requests will be automatically closed.
                    </p>
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="unlimited_requests"
                          checked={unlimitedRequests}
                          onChange={(e) => {
                            setUnlimitedRequests(e.target.checked)
                            if (e.target.checked) {
                              setValue('max_requests', null)
                            }
                          }}
                          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                        />
                        <label htmlFor="unlimited_requests" className="text-sm text-gray-700 dark:text-foreground cursor-pointer">
                          Unlimited requests
                        </label>
                      </div>
                      {!unlimitedRequests && (
                        <Input
                          id="max_requests"
                          type="number"
                          min="1"
                          {...register('max_requests', {
                            valueAsNumber: true,
                            validate: (value) => {
                              if (!unlimitedRequests && (!value || value < 1)) {
                                return 'Maximum requests must be at least 1'
                              }
                              return true
                            }
                          })}
                          placeholder="e.g., 5, 10, 20, 30"
                          className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground placeholder:text-gray-400 dark:placeholder:text-foreground/50"
                        />
                      )}
                      {errors.max_requests && (
                        <p className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.max_requests.message}</p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Skills Required */}
              <Card className="admin-card">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                    Skills Required
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Selected Skills */}
                  {selectedSkills.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {selectedSkills.map((skill) => (
                        <div
                          key={skill.skill_id}
                          className="flex items-center gap-2 px-3 py-1.5 bg-blue-100 dark:bg-blue-500/20 border border-blue-200 dark:border-blue-500/30 rounded-lg"
                        >
                          <span className="text-sm font-medium text-blue-800 dark:text-blue-300">
                            {skill.skill?.name || 'Unknown'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSkill(skill.skill_id)}
                            className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Skill Search */}
                  <div className="relative">
                    <Input
                      value={skillSearch}
                      onChange={(e) => setSkillSearch(e.target.value)}
                      placeholder="Search and add skills..."
                      className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground placeholder:text-gray-400 dark:placeholder:text-foreground/50"
                    />
                    {skillSearch && availableSkills.length > 0 && (
                      <div className="absolute z-10 w-full mt-1 bg-white dark:bg-background border border-gray-200 dark:border-border rounded-md shadow-lg max-h-48 overflow-y-auto">
                        {availableSkills
                          .filter(
                            (skill) =>
                              !selectedSkills.find((s) => s.skill_id === skill.id)
                          )
                          .slice(0, 5)
                          .map((skill) => (
                            <button
                              key={skill.id}
                              type="button"
                              onClick={() => {
                                handleAddSkill(skill)
                                setSkillSearch('')
                              }}
                              className="w-full text-left px-4 py-2 hover:bg-gray-50 dark:hover:bg-secondary text-gray-900 dark:text-foreground"
                            >
                              {skill.name}
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Project Links */}
              <Card className="admin-card">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                    Project Links
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {projectLinks.map((link, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        placeholder="Label (e.g., GitHub)"
                        value={link.label}
                        onChange={(e) => handleLinkChange(index, 'label', e.target.value)}
                        className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground placeholder:text-gray-400 dark:placeholder:text-foreground/50"
                      />
                      <Input
                        placeholder="https://..."
                        value={link.url}
                        onChange={(e) => handleLinkChange(index, 'url', e.target.value)}
                        className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground placeholder:text-gray-400 dark:placeholder:text-foreground/50 flex-1"
                      />
                      {projectLinks.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveLink(index)}
                          className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddLink}
                    className="w-full border-gray-200 dark:border-border"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Link
                  </Button>
                </CardContent>
              </Card>
            </form>
          </TabsContent>

          <TabsContent value="preview">
            <Card className="admin-card">
              <CardContent className="p-8">
                <div className="space-y-6">
                  <div>
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-foreground mb-4">
                      {title || 'Project Title'}
                    </h2>
                    <div className="flex items-center gap-4 mb-6">
                      <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium ${
                        visibility === 'public' 
                          ? 'bg-green-100 dark:bg-green-500/20 text-green-800 dark:text-green-300'
                          : visibility === 'team'
                          ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300'
                          : 'bg-gray-100 dark:bg-gray-500/20 text-gray-800 dark:text-gray-300'
                      }`}>
                        {visibility === 'public' ? (
                          <>
                            <Globe className="w-3 h-3" />
                            Public
                          </>
                        ) : visibility === 'team' ? (
                          <>
                            <Users className="w-3 h-3" />
                            Team
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" />
                            Private
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                  
                  <div className="prose prose-lg max-w-none dark:prose-invert">
                    <div className="text-gray-700 dark:text-foreground/80 whitespace-pre-wrap leading-relaxed">
                      {description || 'No description provided'}
                    </div>
                  </div>

                  {selectedSkills.length > 0 && (
                    <div className="pt-6 border-t border-gray-200 dark:border-border">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-foreground mb-3">Required Skills</h3>
                      <div className="flex flex-wrap gap-2">
                        {selectedSkills.map((skill) => (
                          <span
                            key={skill.skill_id}
                            className="px-3 py-1.5 bg-blue-100 dark:bg-blue-500/20 border border-blue-200 dark:border-blue-500/30 rounded-lg text-sm font-medium text-blue-800 dark:text-blue-300"
                          >
                            {skill.skill?.name || 'Unknown'}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {projectLinks.filter((link) => link.label && link.url).length > 0 && (
                    <div className="pt-6 border-t border-gray-200 dark:border-border">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-foreground mb-3">Project Links</h3>
                      <div className="space-y-2">
                        {projectLinks
                          .filter((link) => link.label && link.url)
                          .map((link, index) => (
                            <a
                              key={index}
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                            >
                              <LinkIcon className="w-4 h-4" />
                              <span>{link.label}</span>
                            </a>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}

export default ProjectCreate
