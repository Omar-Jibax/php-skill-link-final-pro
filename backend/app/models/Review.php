<?php

namespace App\Models;

use App\Core\Model;

/**
 * Review Model
 * Handles all database operations for the reviews table
 * This table stores reviews/ratings given by mentees to mentors
 */
class Review extends Model
{
    // Table name in database
    protected $table = 'reviews';
    
    // Primary key column name
    protected $primaryKey = 'id';

    /**
     * Find all reviews by mentor_id
     * 
     * @param int $mentorId Mentor ID
     * @return array List of reviews
     */
    public function findByMentorId($mentorId)
    {
        return $this->where('mentor_id', $mentorId);
    }

    /**
     * Find all reviews by mentee_id
     * 
     * @param int $menteeId Mentee ID
     * @return array List of reviews
     */
    public function findByMenteeId($menteeId)
    {
        return $this->where('mentee_id', $menteeId);
    }

    /**
     * Find review by mentor_id and mentee_id
     * 
     * @param int $mentorId Mentor ID
     * @param int $menteeId Mentee ID
     * @return array|null Returns review data or null if not found
     */
    public function findByMentorAndMentee($mentorId, $menteeId)
    {
        $stmt = $this->db->prepare("SELECT * FROM {$this->table} WHERE mentor_id = ? AND mentee_id = ?");
        $stmt->execute([$mentorId, $menteeId]);
        $result = $stmt->fetch(\PDO::FETCH_ASSOC);
        return $result ?: null;
    }

    /**
     * Get average rating for a mentor
     * 
     * @param int $mentorId Mentor ID
     * @return float Average rating
     */
    public function getAverageRating($mentorId)
    {
        $stmt = $this->db->prepare("SELECT AVG(rating) as avg_rating FROM {$this->table} WHERE mentor_id = ?");
        $stmt->execute([$mentorId]);
        $result = $stmt->fetch(\PDO::FETCH_ASSOC);
        return $result ? (float)$result['avg_rating'] : 0.0;
    }

    /**
     * Get review count for a mentor
     * 
     * @param int $mentorId Mentor ID
     * @return int Review count
     */
    public function getReviewCount($mentorId)
    {
        $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM {$this->table} WHERE mentor_id = ?");
        $stmt->execute([$mentorId]);
        $result = $stmt->fetch(\PDO::FETCH_ASSOC);
        return $result ? (int)$result['count'] : 0;
    }
}







