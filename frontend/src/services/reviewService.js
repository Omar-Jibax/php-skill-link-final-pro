import { api } from '@/lib/api'

/**
 * Review Service
 * Handles review-related API calls
 */

/**
 * Get all reviews for a mentor
 * @param {number} mentorId - Mentor user ID
 * @returns {Promise<Array>} Array of reviews
 */
export const getMentorReviews = async (mentorId) => {
  try {
    const response = await api.get(`/reviews/mentor/${mentorId}`)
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
    console.error('Error fetching mentor reviews:', error)
    return []
  }
}

/**
 * Get average rating for a mentor
 * @param {number} mentorId - Mentor user ID
 * @returns {Promise<number>} Average rating
 */
export const getMentorAverageRating = async (mentorId) => {
  try {
    const response = await api.get(`/reviews/mentor/${mentorId}/average-rating`)
    if (response && typeof response === 'object') {
      if ('data' in response && response.data) {
        return parseFloat(response.data.average_rating || 0)
      }
      if ('average_rating' in response) {
        return parseFloat(response.average_rating || 0)
      }
    }
    return 0
  } catch (error) {
    console.error('Error fetching average rating:', error)
    return 0
  }
}

/**
 * Get review count for a mentor
 * @param {number} mentorId - Mentor user ID
 * @returns {Promise<number>} Review count
 */
export const getMentorReviewCount = async (mentorId) => {
  try {
    const response = await api.get(`/reviews/mentor/${mentorId}/count`)
    if (response && typeof response === 'object') {
      if ('data' in response && response.data) {
        return parseInt(response.data.count || 0)
      }
      if ('count' in response) {
        return parseInt(response.count || 0)
      }
    }
    return 0
  } catch (error) {
    console.error('Error fetching review count:', error)
    return 0
  }
}

/**
 * Create a new review
 * @param {Object} reviewData - Review data { mentor_id, mentee_id, rating, comment }
 * @returns {Promise<Object>} Created review
 */
export const createReview = async (reviewData) => {
  try {
    const response = await api.post('/reviews', reviewData)
    return response.data || response
  } catch (error) {
    console.error('Error creating review:', error)
    throw error
  }
}

/**
 * Update a review
 * @param {number} reviewId - Review ID
 * @param {Object} reviewData - Updated review data
 * @returns {Promise<Object>} Updated review
 */
export const updateReview = async (reviewId, reviewData) => {
  try {
    const response = await api.put(`/reviews/${reviewId}`, reviewData)
    return response.data || response
  } catch (error) {
    console.error('Error updating review:', error)
    throw error
  }
}

/**
 * Delete a review
 * @param {number} reviewId - Review ID
 * @returns {Promise<void>}
 */
export const deleteReview = async (reviewId) => {
  try {
    await api.delete(`/reviews/${reviewId}`)
  } catch (error) {
    console.error('Error deleting review:', error)
    throw error
  }
}

/**
 * Check if a mentee has already reviewed a mentor
 * @param {number} mentorId - Mentor user ID
 * @param {number} menteeId - Mentee user ID
 * @returns {Promise<Object|null>} Review if exists, null otherwise
 */
export const checkExistingReview = async (mentorId, menteeId) => {
  try {
    const reviews = await getMentorReviews(mentorId)
    const existingReview = reviews.find(review => 
      review.mentee_id === menteeId || review.mentee?.id === menteeId
    )
    return existingReview || null
  } catch (error) {
    console.error('Error checking existing review:', error)
    return null
  }
}

/**
 * Format date to relative time (e.g., "2 weeks ago")
 * @param {string} dateString - ISO date string
 * @returns {string} Formatted relative time
 */
export const formatRelativeTime = (dateString) => {
  if (!dateString) return ''
  
  const date = new Date(dateString)
  const now = new Date()
  const diffInSeconds = Math.floor((now - date) / 1000)
  
  if (diffInSeconds < 60) {
    return 'Just now'
  }
  
  const diffInMinutes = Math.floor(diffInSeconds / 60)
  if (diffInMinutes < 60) {
    return `${diffInMinutes} ${diffInMinutes === 1 ? 'minute' : 'minutes'} ago`
  }
  
  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) {
    return `${diffInHours} ${diffInHours === 1 ? 'hour' : 'hours'} ago`
  }
  
  const diffInDays = Math.floor(diffInHours / 24)
  if (diffInDays < 7) {
    return `${diffInDays} ${diffInDays === 1 ? 'day' : 'days'} ago`
  }
  
  const diffInWeeks = Math.floor(diffInDays / 7)
  if (diffInWeeks < 4) {
    return `${diffInWeeks} ${diffInWeeks === 1 ? 'week' : 'weeks'} ago`
  }
  
  const diffInMonths = Math.floor(diffInDays / 30)
  if (diffInMonths < 12) {
    return `${diffInMonths} ${diffInMonths === 1 ? 'month' : 'months'} ago`
  }
  
  const diffInYears = Math.floor(diffInDays / 365)
  return `${diffInYears} ${diffInYears === 1 ? 'year' : 'years'} ago`
}

