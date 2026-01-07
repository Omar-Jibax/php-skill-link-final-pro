import { toast } from 'sonner'

/**
 * Toast Notification Utility
 * Provides easy-to-use toast notifications for success, error, warning, and info messages
 */

/**
 * Show a success toast notification
 * @param {string} message - The success message to display
 * @param {object} options - Additional toast options (duration, position, etc.)
 */
export const showSuccess = (message, options = {}) => {
  return toast.success(message, {
    duration: 4000,
    ...options,
  })
}

/**
 * Show an error toast notification
 * @param {string} message - The error message to display
 * @param {object} options - Additional toast options
 */
export const showError = (message, options = {}) => {
  return toast.error(message, {
    duration: 5000,
    ...options,
  })
}

/**
 * Show a warning toast notification
 * @param {string} message - The warning message to display
 * @param {object} options - Additional toast options
 */
export const showWarning = (message, options = {}) => {
  return toast.warning(message, {
    duration: 4000,
    ...options,
  })
}

/**
 * Show an info toast notification
 * @param {string} message - The info message to display
 * @param {object} options - Additional toast options
 */
export const showInfo = (message, options = {}) => {
  return toast.info(message, {
    duration: 4000,
    ...options,
  })
}

/**
 * Show a promise toast (for async operations)
 * @param {Promise} promise - The promise to track
 * @param {object} messages - Object with loading, success, and error messages
 * @param {object} options - Additional toast options
 */
export const showPromise = (promise, messages, options = {}) => {
  return toast.promise(promise, {
    loading: messages.loading || 'Loading...',
    success: messages.success || 'Success!',
    error: messages.error || 'An error occurred',
    ...options,
  })
}

// Export default toast for advanced usage
export { toast }


























