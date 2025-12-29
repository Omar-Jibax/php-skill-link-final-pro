import { api } from '@/lib/api'

/**
 * Task Service
 * Handles all API calls related to tasks
 * Note: This assumes tasks are part of projects
 */

export const getProjectTasks = async (projectId, filters = {}) => {
  const params = new URLSearchParams()
  if (filters.status) params.append('status', filters.status)
  if (filters.assignee_id) params.append('assignee_id', filters.assignee_id)
  if (filters.priority) params.append('priority', filters.priority)
  
  const query = params.toString()
  // Use the tasks API endpoint
  const response = await api.get(`/tasks/project/${projectId}${query ? `?${query}` : ''}`)
  return response.data || response || []
}

export const getTask = async (taskId) => {
  try {
    const response = await api.get(`/tasks/${taskId}`)
    // Backend returns { success: true, data: {...} }
    // Return data property if it exists, otherwise return the whole response
    if (response && typeof response === 'object') {
      if ('data' in response && response.data) {
        return response.data
      }
      if ('success' in response && response.success && 'data' in response) {
        return response.data
      }
      // If response has id property, it's likely the task itself
      if ('id' in response) {
        return response
      }
    }
    return response
  } catch (error) {
    console.error('Error fetching task:', error)
    throw error
  }
}

export const createTask = async (taskData) => {
  const response = await api.post('/tasks', taskData)
  return response.data || response
}

export const updateTask = async (taskId, taskData) => {
  const response = await api.put(`/tasks/${taskId}`, taskData)
  return response.data || response
}

export const deleteTask = async (taskId) => {
  const response = await api.delete(`/tasks/${taskId}`)
  return response.data || response
}

export const updateTaskStatus = async (taskId, status) => {
  const response = await api.put(`/tasks/${taskId}`, { status })
  return response.data || response
}

export const assignTask = async (taskId, assigneeIds) => {
  const response = await api.put(`/tasks/${taskId}`, { assignee_ids: assigneeIds })
  return response.data || response
}

export const addTaskComment = async (taskId, comment) => {
  const response = await api.post(`/tasks/${taskId}/comments`, { comment })
  return response.data || response
}

export const getTaskComments = async (taskId) => {
  const response = await api.get(`/tasks/${taskId}/comments`)
  return response.data || response || []
}

