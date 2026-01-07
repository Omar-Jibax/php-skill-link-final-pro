<?php

namespace App\Repository;

use App\Models\Review;
use App\Models\User;

/**
 * Review Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to reviews
 */
class ReviewRepository
{
    private $reviewModel;

    /**
     * Constructor - Initialize the Review model
     */
    public function __construct()
    {
        $this->reviewModel = new Review();
    }

    /**
     * Get all reviews from database
     * 
     * @return array List of all reviews
     */
    public function getAll()
    {
        return $this->reviewModel->all();
    }

    /**
     * Get a single review by ID
     * 
     * @param int $id Review ID
     * @return array|null Review data or null if not found
     */
    public function getById($id)
    {
        return $this->reviewModel->find($id);
    }

    /**
     * Get all reviews by mentor_id
     * 
     * @param int $mentorId Mentor ID
     * @return array List of reviews
     */
    public function getByMentorId($mentorId)
    {
        return $this->reviewModel->findByMentorId($mentorId);
    }

    /**
     * Get all reviews by mentee_id
     * 
     * @param int $menteeId Mentee ID
     * @return array List of reviews
     */
    public function getByMenteeId($menteeId)
    {
        return $this->reviewModel->findByMenteeId($menteeId);
    }

    /**
     * Get review by mentor_id and mentee_id
     * 
     * @param int $mentorId Mentor ID
     * @param int $menteeId Mentee ID
     * @return array|null Review data or null if not found
     */
    public function getByMentorAndMentee($mentorId, $menteeId)
    {
        return $this->reviewModel->findByMentorAndMentee($mentorId, $menteeId);
    }

    /**
     * Create a new review
     * 
     * @param array $data Review data
     * @return array Created review data
     */
    public function create($data)
    {
        return $this->reviewModel->create($data);
    }

    /**
     * Update a review
     * 
     * @param int $id Review ID
     * @param array $data Review data to update
     * @return array Updated review data
     */
    public function update($id, $data)
    {
        return $this->reviewModel->update($id, $data);
    }

    /**
     * Delete a review
     * 
     * @param int $id Review ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->reviewModel->delete($id);
    }

    /**
     * Attach user data to a review
     * 
     * @param array $review Review data
     * @return array Review with attached user data
     */
    public function attachUsers($review)
    {
        if (!$review) {
            return $review;
        }

        $userModel = new User();

        // Attach mentor data
        if (isset($review['mentor_id'])) {
            $mentor = $userModel->find($review['mentor_id']);
            $review['mentor'] = $mentor ? $this->formatUser($mentor) : null;
        }

        // Attach mentee data
        if (isset($review['mentee_id'])) {
            $mentee = $userModel->find($review['mentee_id']);
            $review['mentee'] = $mentee ? $this->formatUser($mentee) : null;
        }

        return $review;
    }

    /**
     * Attach user data to multiple reviews
     * 
     * @param array $reviews List of reviews
     * @return array Reviews with attached user data
     */
    public function attachUsersToMany($reviews)
    {
        if (empty($reviews)) {
            return $reviews;
        }

        $userModel = new User();
        $userIds = [];

        // Collect all user IDs
        foreach ($reviews as $review) {
            if (isset($review['mentor_id'])) {
                $userIds[] = $review['mentor_id'];
            }
            if (isset($review['mentee_id'])) {
                $userIds[] = $review['mentee_id'];
            }
        }

        // Fetch all users at once
        $users = [];
        if (!empty($userIds)) {
            $uniqueUserIds = array_unique($userIds);
            foreach ($uniqueUserIds as $userId) {
                $user = $userModel->find($userId);
                if ($user) {
                    $users[$userId] = $this->formatUser($user);
                }
            }
        }

        // Attach user data to reviews
        foreach ($reviews as &$review) {
            if (isset($review['mentor_id']) && isset($users[$review['mentor_id']])) {
                $review['mentor'] = $users[$review['mentor_id']];
            }
            if (isset($review['mentee_id']) && isset($users[$review['mentee_id']])) {
                $review['mentee'] = $users[$review['mentee_id']];
            }
        }

        return $reviews;
    }

    /**
     * Format user data for response
     * 
     * @param array $user User data
     * @return array Formatted user data
     */
    private function formatUser($user)
    {
        return [
            'id' => $user['id'] ?? null,
            'full_name' => $user['full_name'] ?? $user['name'] ?? 'Unknown',
            'email' => $user['email'] ?? null,
            'profile_photo' => $user['profile_photo'] ?? $user['profile_picture_url'] ?? null,
        ];
    }

    /**
     * Get average rating for a mentor
     * 
     * @param int $mentorId Mentor ID
     * @return float Average rating
     */
    public function getAverageRating($mentorId)
    {
        return $this->reviewModel->getAverageRating($mentorId);
    }

    /**
     * Get review count for a mentor
     * 
     * @param int $mentorId Mentor ID
     * @return int Review count
     */
    public function getReviewCount($mentorId)
    {
        return $this->reviewModel->getReviewCount($mentorId);
    }
}







