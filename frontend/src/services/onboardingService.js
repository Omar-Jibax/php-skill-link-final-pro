import { api } from '@/lib/api'

/**
 * Onboarding Service
 * Handles all API calls for the onboarding flow
 */

// Step 1: Update user profile
export const updateProfile = async (userId, profileData) => {
  const response = await api.put(`/users/${userId}`, profileData)
  return response.data || response
}

// Upload profile photo
export const uploadProfilePhoto = async (userId, file) => {
  const formData = new FormData()
  formData.append('photo', file)
  
  // Use the api service but with FormData
  const response = await api.post(`/users/${userId}/photo`, formData, true)
  // API returns { data: { success: true, data: {...} } } or { data: {...} }
  // Return the inner data if it exists, otherwise return the whole response
  return response.data || response
}

// Step 2: Skills management
export const getSkills = async (search = '', category = '') => {
  const params = new URLSearchParams()
  if (search) params.append('search', search)
  if (category) params.append('category', category)
  
  const query = params.toString()
  const response = await api.get(`/skills${query ? `?${query}` : ''}`)
  return response.data || response || []
}

export const getUserSkills = async (userId) => {
  try {
    const response = await api.get(`/user-skills/user/${userId}`)
    
    // Debug: Log the raw response
    console.log('getUserSkills Raw Response for userId', userId, ':', response)
    
    // Handle API response format: { success: true, data: [...] } or direct array
    // The api.js wrapper returns { ...data, data: data.data } when success is true
    let skills = []
    
    if (response) {
      // If response is already an array, use it directly
      if (Array.isArray(response)) {
        skills = response
      } 
      // If response has a data property
      else if (response.data !== undefined) {
        if (Array.isArray(response.data)) {
          skills = response.data
        } 
        // Handle nested data structure
        else if (response.data && typeof response.data === 'object' && response.data.data && Array.isArray(response.data.data)) {
          skills = response.data.data
        }
      }
      // If response has success and data
      else if (response.success && response.data && Array.isArray(response.data)) {
        skills = response.data
      }
    }
    
    // Debug: Log processed skills
    console.log('getUserSkills Processed for userId', userId, ':', {
      skillsCount: skills.length,
      skills: skills,
      firstSkill: skills[0],
      allSkillNames: skills.map(s => s.skill?.name || s.skill_name || s.name || 'N/A')
    })
    
    return skills
  } catch (error) {
    console.error('Error fetching user skills for userId', userId, ':', error)
    return []
  }
}

export const addUserSkill = async (skillData) => {
  const response = await api.post('/user-skills', skillData)
  return response.data
}

export const updateUserSkill = async (skillId, skillData) => {
  const response = await api.put(`/user-skills/${skillId}`, skillData)
  return response.data
}

export const deleteUserSkill = async (skillId) => {
  const response = await api.delete(`/user-skills/${skillId}`)
  return response.data
}

// Step 3: Interests management
export const getUserInterests = async (userId) => {
  const response = await api.get(`/user-interests/user/${userId}`)
  return response.data || response || []
}

export const addUserInterest = async (interestData) => {
  const response = await api.post('/user-interests', interestData)
  return response.data
}

export const deleteUserInterest = async (interestId) => {
  const response = await api.delete(`/user-interests/${interestId}`)
  return response.data
}

// Step 4: Social Links
export const getUserSocialLinks = async (userId) => {
  const response = await api.get(`/user-social-links/user/${userId}`)
  return response.data || response || []
}

export const addUserSocialLink = async (linkData) => {
  const response = await api.post('/user-social-links', linkData)
  return response.data
}

export const updateUserSocialLink = async (linkId, linkData) => {
  const response = await api.put(`/user-social-links/${linkId}`, linkData)
  return response.data
}

export const deleteUserSocialLink = async (linkId) => {
  const response = await api.delete(`/user-social-links/${linkId}`)
  return response.data
}

// Step 4: Notification Settings
export const upsertNotificationSettings = async (settingsData) => {
  const response = await api.post('/user-notification-settings/upsert', settingsData)
  return response.data
}

// Step 4: Privacy Settings
export const upsertPrivacySettings = async (settingsData) => {
  const response = await api.post('/user-privacy-settings/upsert', settingsData)
  return response.data
}

