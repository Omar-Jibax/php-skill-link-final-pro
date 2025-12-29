import { api } from '@/lib/api'

/**
 * Session Service
 * Handles mentorship session-related API calls
 */

export const getSessions = async (filters = {}) => {
  const params = new URLSearchParams()
  if (filters.mentorId) params.append('mentor_id', filters.mentorId)
  if (filters.menteeId) params.append('mentee_id', filters.menteeId)
  if (filters.status) params.append('status', filters.status)
  
  const query = params.toString()
  const response = await api.get(`/sessions${query ? `?${query}` : ''}`)
  return response.data || response || []
}

export const getSessionById = async (sessionId) => {
  const response = await api.get(`/sessions/${sessionId}`)
  return response.data || response
}

export const getSessionsByMentor = async (mentorId) => {
  const response = await api.get(`/sessions/mentor/${mentorId}`)
  return response.data || response || []
}

export const getActiveSessions = async (mentorId) => {
  try {
    const response = await api.get(`/sessions/mentor/${mentorId}/active`)
    // Handle different response structures
    if (Array.isArray(response)) {
      return response
    }
    if (response && typeof response === 'object') {
      // If response has 'data' property, use it
      if (Array.isArray(response.data)) {
        return response.data
      }
      // If response.data is an object with a 'data' property (nested)
      if (response.data && Array.isArray(response.data.data)) {
        return response.data.data
      }
    }
    return []
  } catch (error) {
    console.error('Error fetching active sessions:', error)
    return []
  }
}

export const getUpcomingSessions = async (mentorId) => {
  const response = await api.get(`/sessions/mentor/${mentorId}/upcoming`)
  return response.data || response || []
}

export const getSessionsByMentee = async (menteeId) => {
  const response = await api.get(`/sessions/mentee/${menteeId}`)
  return response.data || response || []
}

export const createSession = async (sessionData) => {
  const response = await api.post('/sessions', sessionData)
  return response.data || response
}

export const updateSession = async (sessionId, sessionData) => {
  const response = await api.put(`/sessions/${sessionId}`, sessionData)
  return response.data || response
}

export const deleteSession = async (sessionId) => {
  const response = await api.delete(`/sessions/${sessionId}`)
  return response.data || response
}


















