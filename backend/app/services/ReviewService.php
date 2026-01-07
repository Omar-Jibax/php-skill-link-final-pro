<?php

namespace App\Services;

use App\Repository\ReviewRepository;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;

/**
 * Review Service
 * Contains business logic for review operations
 * Handles validation and data processing before database operations
 */
class ReviewService
{
    private $reviewRepository;

    /**
     * Constructor - Initialize the Review repository
     */
    public function __construct()
    {
        $this->reviewRepository = new ReviewRepository();
    }

    /**
     * Get all reviews
     * 
     * @return array List of all reviews (with user data)
     */
    public function getAll()
    {
        $reviews = $this->reviewRepository->getAll();
        return $this->reviewRepository->attachUsersToMany($reviews);
    }

    /**
     * Get a single review by ID
     * 
     * @param int $id Review ID
     * @return array Review data (with user data)
     * @throws NotFoundException If review not found
     */
    public function getById($id)
    {
        $review = $this->reviewRepository->getById($id);
        
        if (!$review) {
            throw new NotFoundException('Review not found');
        }
        
        // Attach user data
        $review = $this->reviewRepository->attachUsers($review);
        
        return $review;
    }

    /**
     * Get all reviews for a mentor
     * 
     * @param int $mentorId Mentor ID
     * @return array List of reviews (with user data), sorted by most recent first
     */
    public function getByMentorId($mentorId)
    {
        $reviews = $this->reviewRepository->getByMentorId($mentorId);
        $reviewsWithUsers = $this->reviewRepository->attachUsersToMany($reviews);
        
        // Sort by created_at descending (most recent first)
        usort($reviewsWithUsers, function($a, $b) {
            $dateA = strtotime($a['created_at'] ?? 0);
            $dateB = strtotime($b['created_at'] ?? 0);
            return $dateB - $dateA;
        });
        
        return $reviewsWithUsers;
    }

    /**
     * Get all reviews by a mentee
     * 
     * @param int $menteeId Mentee ID
     * @return array List of reviews (with user data)
     */
    public function getByMenteeId($menteeId)
    {
        $reviews = $this->reviewRepository->getByMenteeId($menteeId);
        return $this->reviewRepository->attachUsersToMany($reviews);
    }

    /**
     * Create a new review
     * 
     * @param array $data Review data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Created review data (with user data)
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user is not authorized
     */
    public function create($data, $currentUserId = null)
    {
        // Validate required fields
        ValidationHelper::validateRequired($data, ['mentor_id', 'mentee_id', 'rating']);
        
        // Validate rating range
        $rating = (float)$data['rating'];
        if ($rating < 1.0 || $rating > 5.0) {
            throw new ValidationException('Rating must be between 1.0 and 5.0');
        }
        
        // Authorization: Only the mentee can create a review for themselves
        if ($currentUserId && (int)$data['mentee_id'] !== (int)$currentUserId) {
            throw new UnauthorizedException('You can only create reviews as yourself');
        }
        
        // Check if review already exists
        $existingReview = $this->reviewRepository->getByMentorAndMentee(
            $data['mentor_id'],
            $data['mentee_id']
        );
        
        if ($existingReview) {
            throw new ValidationException('You have already reviewed this mentor');
        }
        
        // Prepare data
        $reviewData = [
            'mentor_id' => (int)$data['mentor_id'],
            'mentee_id' => (int)$data['mentee_id'],
            'rating' => $rating,
            'comment' => $data['comment'] ?? null,
        ];
        
        // Create review
        $review = $this->reviewRepository->create($reviewData);
        
        // Attach user data
        $review = $this->reviewRepository->attachUsers($review);
        
        return $review;
    }

    /**
     * Update a review
     * 
     * @param int $id Review ID
     * @param array $data Review data to update
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated review data (with user data)
     * @throws NotFoundException If review not found
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user is not authorized
     */
    public function update($id, $data, $currentUserId = null)
    {
        $review = $this->reviewRepository->getById($id);
        
        if (!$review) {
            throw new NotFoundException('Review not found');
        }
        
        // Authorization: Only the mentee who created the review can update it
        if ($currentUserId && (int)$review['mentee_id'] !== (int)$currentUserId) {
            throw new UnauthorizedException('You can only update your own reviews');
        }
        
        // Validate rating if provided
        if (isset($data['rating'])) {
            $rating = (float)$data['rating'];
            if ($rating < 1.0 || $rating > 5.0) {
                throw new ValidationException('Rating must be between 1.0 and 5.0');
            }
            $data['rating'] = $rating;
        }
        
        // Update review
        $updatedReview = $this->reviewRepository->update($id, $data);
        
        // Attach user data
        $updatedReview = $this->reviewRepository->attachUsers($updatedReview);
        
        return $updatedReview;
    }

    /**
     * Delete a review
     * 
     * @param int $id Review ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If review not found
     * @throws UnauthorizedException If user is not authorized
     */
    public function delete($id, $currentUserId = null)
    {
        $review = $this->reviewRepository->getById($id);
        
        if (!$review) {
            throw new NotFoundException('Review not found');
        }
        
        // Authorization: Only the mentee who created the review can delete it
        if ($currentUserId && (int)$review['mentee_id'] !== (int)$currentUserId) {
            throw new UnauthorizedException('You can only delete your own reviews');
        }
        
        return $this->reviewRepository->delete($id);
    }

    /**
     * Get average rating for a mentor
     * 
     * @param int $mentorId Mentor ID
     * @return float Average rating
     */
    public function getAverageRating($mentorId)
    {
        return $this->reviewRepository->getAverageRating($mentorId);
    }

    /**
     * Get review count for a mentor
     * 
     * @param int $mentorId Mentor ID
     * @return int Review count
     */
    public function getReviewCount($mentorId)
    {
        return $this->reviewRepository->getReviewCount($mentorId);
    }
}







