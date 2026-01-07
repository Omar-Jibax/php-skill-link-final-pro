import { api } from '@/lib/api'

/**
 * Mentorship Service
 * Handles mentorship-related API calls
 */

export const getMentorshipRequests = async (userId) => {
  try {
    // Using connections API for mentorship requests, filtering by type='request'
    const response = await api.get(`/connections/pending/${userId}?type=request`)
    // Handle API response format: { success: true, data: [...] } or direct array
    if (response && typeof response === 'object') {
      if ('data' in response && response.data) {
        return Array.isArray(response.data) ? response.data : []
      }
      if (Array.isArray(response)) {
        return response
      }
    }
    return []
  } catch (error) {
    console.error('Error fetching mentorship requests:', error)
    return []
  }
}

export const acceptMentorshipRequest = async (connectionId) => {
  const response = await api.put(`/connections/${connectionId}/accept`)
  return response.data || response
}

export const declineMentorshipRequest = async (connectionId) => {
  const response = await api.put(`/connections/${connectionId}/reject`)
  return response.data || response
}

export const getMentees = async (userId) => {
  try {
    // Get accepted connections where current user is the mentor (target), filtering by type='request' and role='mentor'
    // This ensures we only get connections where the user received requests (is the mentor), not where they sent requests
    const response = await api.get(`/connections/accepted/${userId}?type=request&role=mentor`)
    // Handle API response format: { success: true, data: [...] } or direct array
    if (response && typeof response === 'object') {
      if ('data' in response && response.data) {
        return Array.isArray(response.data) ? response.data : []
      }
      if (Array.isArray(response)) {
        return response
      }
    }
    return []
  } catch (error) {
    console.error('Error fetching mentees:', error)
    return []
  }
}

export const sendMentorshipRequest = async (mentorId, message, skillId) => {
  // Send request with skill_id for proper tracking
  // Backend will validate duplicates and capacity
  const response = await api.post('/connections', {
    target_user_id: mentorId,
    skill_id: skillId, // Single skill per request
    type: 'request',
    message: message || 'I would like to connect with you for mentorship',
  })
  return response.data || response
}

// Check if student has already requested this skill from this mentor
export const checkDuplicateRequest = async (studentId, mentorId, skillId) => {
  try {
    const response = await api.get(`/connections/user/${studentId}`)
    let connections = []
    if (response && typeof response === 'object') {
      if ('data' in response && response.data) {
        connections = Array.isArray(response.data) ? response.data : []
      } else if (Array.isArray(response)) {
        connections = response
      }
    }
    
    // Check for duplicate: same mentor, same skill, pending or accepted status
    const duplicate = connections.find(conn => 
      conn.target_user_id === parseInt(mentorId) &&
      conn.skill_id === parseInt(skillId) &&
      (conn.status === 'pending' || conn.status === 'accepted')
    )
    
    return !!duplicate
  } catch (error) {
    console.error('Error checking duplicate request:', error)
    return false
  }
}

// Get capacity statistics for a mentor's skill
export const getSkillCapacity = async (mentorId, skillId) => {
  try {
    const response = await api.get(`/user-skills/${mentorId}/skill/${skillId}/capacity`)
    return response.data || response
  } catch (error) {
    console.error('Error fetching skill capacity:', error)
    return null
  }
}

// Get student's existing requests to a specific mentor
export const getStudentRequestsToMentor = async (studentId, mentorId) => {
  try {
    // Get all connections where student is initiator
    const response = await api.get(`/connections/user/${studentId}`)
    let connections = []
    if (response && typeof response === 'object') {
      if ('data' in response && response.data) {
        connections = Array.isArray(response.data) ? response.data : []
      } else if (Array.isArray(response)) {
        connections = response
      }
    }
    
    // Filter for requests to this specific mentor
    return connections.filter(conn => 
      conn.target_user_id === parseInt(mentorId) && 
      (conn.type === 'request' || !conn.type) &&
      (conn.status === 'pending' || !conn.status)
    )
  } catch (error) {
    console.error('Error fetching student requests:', error)
    return []
  }
}

