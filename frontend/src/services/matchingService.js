import { api } from '@/lib/api'

/**
 * Matching Service
 * Handles collaborator matching and user discovery
 */

export const findCollaborators = async (filters = {}) => {
  // Use the matches API endpoint
  const params = new URLSearchParams()
  if (filters.search) params.append('search', filters.search)
  if (filters.skill_id) params.append('skill_id', filters.skill_id)
  if (filters.min_match_percentage) params.append('min_match', filters.min_match_percentage)
  
  const query = params.toString()
  // Get matches for the user
  const response = await api.get(`/matches/user/${filters.userId}${query ? `?${query}` : ''}`)
  const matches = response.data || response || []
  
  // Extract user data from matches
  return matches.map(match => ({
    ...match.matched_user || match.user,
    match_percentage: match.score,
    percentage: match.score
  }))
}

export const getTopMatches = async (userId, matchType = 'skill', limit = 20) => {
  try {
    const response = await api.get(`/matches/user/${userId}/top/${matchType}?limit=${limit}`)
    const matches = response.data || response || []
    
    // Return matches with proper structure
    return matches.map(match => ({
      ...match,
      matched_user: match.matched_user || match.user,
      score: match.score || 0,
      match_type: match.match_type || matchType
    }))
  } catch (error) {
    console.error('Error getting top matches:', error)
    return []
  }
}

export const getMatchDetails = async (userId, targetUserId) => {
  const response = await api.get(`/matches/user/${userId}/target/${targetUserId}`)
  return response.data || response
}

export const calculateMatches = async (userId, matchType = 'skills') => {
  const endpoint = matchType === 'skills' 
    ? `/matches/calculate-skills/${userId}`
    : `/matches/calculate-interests/${userId}`
  const response = await api.post(endpoint)
  return response.data || response
}

