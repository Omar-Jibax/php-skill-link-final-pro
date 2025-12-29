import { api } from '@/lib/api'

/**
 * Skill Service
 * Handles all API calls for skills and user skills/interests management
 */

// ============ Skills Management ============

/**
 * Get all skills with optional search and category filter
 * @param {string} search - Search query
 * @param {string} category - Category filter
 * @returns {Promise<Array>} List of skills
 */
export const getSkills = async (search = '', category = '') => {
  const params = new URLSearchParams()
  if (search) params.append('search', search)
  if (category) params.append('category', category)

  const query = params.toString()
  const response = await api.get(`/skills${query ? `?${query}` : ''}`)
  return response.data || response || []
}

/**
 * Get a single skill by ID
 * @param {number} skillId - Skill ID
 * @returns {Promise<Object>} Skill data
 */
export const getSkillById = async (skillId) => {
  const response = await api.get(`/skills/${skillId}`)
  return response.data || response
}

/**
 * Create a new skill
 * @param {Object} skillData - Skill data (name, category, description, icon_url)
 * @returns {Promise<Object>} Created skill
 */
export const createSkill = async (skillData) => {
  const response = await api.post('/skills', skillData)
  return response.data || response
}

/**
 * Update an existing skill
 * @param {number} skillId - Skill ID
 * @param {Object} skillData - Updated skill data
 * @returns {Promise<Object>} Updated skill
 */
export const updateSkill = async (skillId, skillData) => {
  const response = await api.put(`/skills/${skillId}`, skillData)
  return response.data || response
}

/**
 * Delete a skill
 * @param {number} skillId - Skill ID
 * @returns {Promise<boolean>} Success status
 */
export const deleteSkill = async (skillId) => {
  const response = await api.delete(`/skills/${skillId}`)
  return response.success !== false
}

// ============ User Skills Management ============

/**
 * Get all user skills for a specific user
 * @param {number} userId - User ID
 * @returns {Promise<Array>} List of user skills
 */
export const getUserSkills = async (userId) => {
  const response = await api.get(`/user-skills/user/${userId}`)
  return response.data || response || []
}

/**
 * Get a single user skill by ID
 * @param {number} userSkillId - User Skill ID
 * @returns {Promise<Object>} User skill data
 */
export const getUserSkillById = async (userSkillId) => {
  const response = await api.get(`/user-skills/${userSkillId}`)
  return response.data || response
}

/**
 * Add a skill to user's skills
 * @param {Object} userSkillData - User skill data (user_id, skill_id, level)
 * @returns {Promise<Object>} Created user skill
 */
export const addUserSkill = async (userSkillData) => {
  const response = await api.post('/user-skills', userSkillData)
  return response.data || response
}

/**
 * Update user skill level
 * @param {number} userSkillId - User Skill ID
 * @param {Object} userSkillData - Updated data (level)
 * @returns {Promise<Object>} Updated user skill
 */
export const updateUserSkill = async (userSkillId, userSkillData) => {
  const response = await api.put(`/user-skills/${userSkillId}`, userSkillData)
  return response.data || response
}

/**
 * Remove a skill from user's skills
 * @param {number} userSkillId - User Skill ID
 * @returns {Promise<boolean>} Success status
 */
export const removeUserSkill = async (userSkillId) => {
  const response = await api.delete(`/user-skills/${userSkillId}`)
  return response.success !== false
}

// ============ Skill Capacity Management ============

/**
 * Update maximum capacity for a mentor's skill
 * @param {number} userId - Mentor User ID
 * @param {number} skillId - Skill ID
 * @param {number|null} maxStudents - Maximum number of students (null for unlimited)
 * @returns {Promise<Object>} Updated user skill
 */
export const updateSkillCapacity = async (userId, skillId, maxStudents) => {
  const response = await api.put(`/user-skills/${userId}/skill/${skillId}/capacity`, { max_students: maxStudents })
  return response.data || response
}

/**
 * Get capacity statistics for a mentor's skill
 * @param {number} userId - Mentor User ID
 * @param {number} skillId - Skill ID
 * @returns {Promise<Object>} Capacity stats
 */
export const getSkillCapacityStats = async (userId, skillId) => {
  const response = await api.get(`/user-skills/${userId}/skill/${skillId}/capacity`)
  return response.data || response
}

// ============ User Interests Management ============

/**
 * Get all user interests for a specific user
 * @param {number} userId - User ID
 * @returns {Promise<Array>} List of user interests
 */
export const getUserInterests = async (userId) => {
  const response = await api.get(`/user-interests/user/${userId}`)
  return response.data || response || []
}

/**
 * Get a single user interest by ID
 * @param {number} userInterestId - User Interest ID
 * @returns {Promise<Object>} User interest data
 */
export const getUserInterestById = async (userInterestId) => {
  const response = await api.get(`/user-interests/${userInterestId}`)
  return response.data || response
}

/**
 * Add an interest to user's interests
 * @param {Object} userInterestData - User interest data (user_id, skill_id, interest_level)
 * @returns {Promise<Object>} Created user interest
 */
export const addUserInterest = async (userInterestData) => {
  const response = await api.post('/user-interests', userInterestData)
  return response.data || response
}

/**
 * Update user interest level
 * @param {number} userInterestId - User Interest ID
 * @param {Object} userInterestData - Updated data (interest_level)
 * @returns {Promise<Object>} Updated user interest
 */
export const updateUserInterest = async (userInterestId, userInterestData) => {
  const response = await api.put(`/user-interests/${userInterestId}`, userInterestData)
  return response.data || response
}

/**
 * Remove an interest from user's interests
 * @param {number} userInterestId - User Interest ID
 * @returns {Promise<boolean>} Success status
 */
export const removeUserInterest = async (userInterestId) => {
  const response = await api.delete(`/user-interests/${userInterestId}`)
  return response.success !== false
}

