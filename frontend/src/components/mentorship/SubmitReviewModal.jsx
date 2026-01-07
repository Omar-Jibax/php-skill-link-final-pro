import { useState } from 'react'
import { motion } from 'framer-motion'
import { Star, X } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { createReview } from '@/services/reviewService'

const SubmitReviewModal = ({ open, onClose, mentorId, mentorName, menteeId, onReviewSubmitted }) => {
  const [rating, setRating] = useState(0)
  const [hoveredRating, setHoveredRating] = useState(0)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (rating === 0) {
      setError('Please select a rating')
      return
    }

    if (!mentorId || !menteeId) {
      setError('Missing required information')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      await createReview({
        mentor_id: mentorId,
        mentee_id: menteeId,
        rating: rating,
        comment: comment.trim() || null
      })

      // Reset form
      setRating(0)
      setHoveredRating(0)
      setComment('')
      
      // Notify parent component
      if (onReviewSubmitted) {
        onReviewSubmitted()
      }
      
      onClose()
    } catch (err) {
      console.error('Error submitting review:', err)
      setError(err.response?.data?.message || err.message || 'Failed to submit review. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleClose = () => {
    if (!submitting) {
      setRating(0)
      setHoveredRating(0)
      setComment('')
      setError('')
      onClose()
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg bg-white border-gray-200">
        <DialogHeader className="relative pb-4 border-b border-gray-200">
          <DialogTitle className="flex items-center gap-2 text-gray-900 text-xl">
            <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center">
              <Star className="w-4 h-4 text-white" />
            </div>
            Rate {mentorName}
          </DialogTitle>
        </DialogHeader>
        <DialogClose className="text-gray-500 hover:text-gray-700" />

        <form onSubmit={handleSubmit} className="mt-4 space-y-6">
          {/* Rating Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Your Rating <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  disabled={submitting}
                  className="focus:outline-none transition-transform hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Star
                    className={`w-10 h-10 transition-colors ${
                      star <= (hoveredRating || rating)
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'fill-gray-200 text-gray-300'
                    }`}
                  />
                </button>
              ))}
              {rating > 0 && (
                <span className="ml-2 text-sm font-semibold text-gray-700">
                  {rating}.0
                </span>
              )}
            </div>
          </div>

          {/* Comment Section */}
          <div>
            <label htmlFor="comment" className="block text-sm font-medium text-gray-700 mb-2">
              Your Review (Optional)
            </label>
            <Textarea
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience with this mentor..."
              rows={5}
              disabled={submitting}
              className="resize-none border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              maxLength={500}
            />
            <p className="mt-1 text-xs text-gray-500">
              {comment.length}/500 characters
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3 bg-red-50 border border-red-200 rounded-lg"
            >
              <p className="text-sm text-red-600">{error}</p>
            </motion.div>
          )}

          {/* Footer Buttons */}
          <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={submitting}
              className="w-full sm:w-auto border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || rating === 0}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Submitting...
                </>
              ) : (
                <>
                  <Star className="w-4 h-4 mr-2" />
                  Submit Review
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default SubmitReviewModal







