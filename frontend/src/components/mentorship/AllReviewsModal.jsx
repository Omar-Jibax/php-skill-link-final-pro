import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Star, X } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog'
import { getMentorReviews, formatRelativeTime } from '@/services/reviewService'

const AllReviewsModal = ({ open, onClose, mentorId, mentorName }) => {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (open && mentorId) {
      loadReviews()
    }
  }, [open, mentorId])

  const loadReviews = async () => {
    setLoading(true)
    try {
      const reviewsData = await getMentorReviews(mentorId)
      setReviews(reviewsData)
    } catch (error) {
      console.error('Error loading reviews:', error)
      setReviews([])
    } finally {
      setLoading(false)
    }
  }

  const averageRating = reviews.length > 0 
    ? (reviews.reduce((sum, r) => sum + parseFloat(r.rating || 0), 0) / reviews.length).toFixed(1)
    : 0

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-white border-gray-200">
        <DialogHeader className="relative pb-4 border-b border-gray-200">
          <DialogTitle className="flex items-center gap-2 text-gray-900 text-xl">
            <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center">
              <Star className="w-4 h-4 text-white" />
            </div>
            All Reviews for {mentorName}
          </DialogTitle>
          {reviews.length > 0 && (
            <div className="flex items-center gap-2 mt-2">
              <div className="flex items-center gap-1">
                <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                <span className="text-lg font-semibold text-gray-900">{averageRating}</span>
              </div>
              <span className="text-sm text-gray-600">({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})</span>
            </div>
          )}
        </DialogHeader>
        <DialogClose className="text-gray-500 hover:text-gray-700" />

        <div className="mt-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : reviews.length === 0 ? (
            <div className="text-center py-12">
              <Star className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No reviews yet</p>
              <p className="text-sm text-gray-500 mt-2">Be the first to review this mentor!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((review) => {
                const mentee = review.mentee || {}
                const menteeName = mentee.full_name || 'Anonymous'
                const menteeInitial = menteeName.charAt(0).toUpperCase()
                const rating = parseFloat(review.rating || 0)
                const comment = review.comment || ''
                const date = formatRelativeTime(review.created_at)

                return (
                  <motion.div
                    key={review.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 rounded-lg bg-gray-50 border border-gray-200 hover:border-gray-300 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center">
                          <span className="text-sm font-bold text-white">
                            {menteeInitial}
                          </span>
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{menteeName}</p>
                          {date && (
                            <p className="text-xs text-gray-500">{date}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        <span className="font-semibold text-gray-900">{rating.toFixed(1)}</span>
                      </div>
                    </div>
                    {comment && (
                      <p className="text-sm text-gray-700 italic leading-relaxed">
                        "{comment}"
                      </p>
                    )}
                  </motion.div>
                )
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default AllReviewsModal







