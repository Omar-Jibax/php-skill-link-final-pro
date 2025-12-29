import { api } from '@/lib/api'

/**
 * Project Service
 * Handles all API calls related to projects
 */

export const getProjects = async (filters = {}) => {
  const params = new URLSearchParams()
  if (filters.search) params.append('search', filters.search)
  if (filters.status) params.append('status', filters.status)
  if (filters.visibility) params.append('visibility', filters.visibility)
  if (filters.ownerId) params.append('owner_id', filters.ownerId)

  const query = params.toString()
  const response = await api.get(`/projects${query ? `?${query}` : ''}`)
  return response.data || response || []
}

export const getProject = async (projectId) => {
  const response = await api.get(`/projects/${projectId}`)
  return response.data || response
}

export const createProject = async (projectData) => {
  const response = await api.post('/projects', projectData)
  return response.data || response
}

export const updateProject = async (projectId, projectData) => {
  const response = await api.put(`/projects/${projectId}`, projectData)
  return response.data || response
}

export const deleteProject = async (projectId) => {
  const response = await api.delete(`/projects/${projectId}`)
  return response.data || response
}

export const getProjectMembers = async (projectId) => {
  const response = await api.get(`/project-members/project/${projectId}`)
  return response.data || response || []
}

export const addProjectMember = async (memberData) => {
  const response = await api.post('/project-members', memberData)
  return response.data || response
}

export const removeProjectMember = async (memberId) => {
  const response = await api.delete(`/project-members/${memberId}`)
  return response.data || response
}

export const requestToJoinProject = async (projectId, receiverId, message) => {
  const response = await api.post('/project-invitations', {
    project_id: projectId,
    receiver_id: receiverId, // Project owner ID - required for validation
    message: message || 'I would like to join this project',
  })
  return response.data || response
}

export const getProjectSkills = async (projectId) => {
  const response = await api.get(`/project-skills/project/${projectId}`)
  return response.data || response || []
}

export const addProjectSkill = async (skillData) => {
  const response = await api.post('/project-skills', skillData)
  return response.data || response
}

export const removeProjectSkill = async (projectId, skillId) => {
  const response = await api.delete(`/project-skills/project/${projectId}/skill/${skillId}`)
  return response.data || response
}

// Helper function to get users (if available)
export const getUsers = async (filters = {}) => {
  const params = new URLSearchParams()
  if (filters.search) params.append('search', filters.search)
  if (filters.exclude) params.append('exclude', filters.exclude)
  if (filters.role) params.append('role', filters.role)
  if (filters.role_id) params.append('role_id', filters.role_id)

  const query = params.toString()
  const response = await api.get(`/users${query ? `?${query}` : ''}`)
  return response.data || response || []
}

// Send project invitation
// Note: sender_id is automatically set from JWT token on the backend
export const sendProjectInvitation = async (projectId, receiverId, message) => {
  const response = await api.post('/project-invitations', {
    project_id: projectId,
    receiver_id: receiverId,
    message: message || 'I would like to invite you to join this project',
  })
  return response.data || response
}

// =====================
// Permission Management
// =====================

// Get current user's permissions for a project
export const getUserPermissions = async (projectId) => {
  const response = await api.get(`/projects/${projectId}/user-permissions`)
  return response.data || response
}

// Get member's permissions
export const getMemberPermissions = async (memberId) => {
  const response = await api.get(`/project-members/${memberId}/permissions`)
  return response.data || response
}

// Update member's permissions (owner only)
export const updateMemberPermissions = async (memberId, permissions) => {
  const response = await api.put(`/project-members/${memberId}/permissions`, {
    permissions
  })
  return response.data || response
}

// Get list of available permissions
export const getAvailablePermissions = async () => {
  const response = await api.get('/project-members/available-permissions')
  return response.data || response
}
