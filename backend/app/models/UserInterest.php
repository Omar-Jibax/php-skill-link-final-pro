<?php

namespace App\Models;

use App\Core\Model;
use App\Core\Database;

/**
 * UserInterest Model
 * Handles all database operations for the user_interests table
 * This is a pivot table linking users to skills with interest levels
 */
class UserInterest extends Model
{
    // Table name in database
    protected $table = 'user_interests';
    
    // Primary key column name
    protected $primaryKey = 'id';

    /**
     * Find user interest by user_id and skill_id
     * Useful for checking if a user already has an interest in a skill
     * 
     * @param int $userId User ID
     * @param int $skillId Skill ID
     * @return array|null Returns user interest data or null if not found
     */
    public function findByUserAndSkill($userId, $skillId)
    {
        $db = Database::getInstance();
        $stmt = $db->prepare("SELECT * FROM {$this->table} WHERE user_id = ? AND skill_id = ?");
        $stmt->execute([$userId, $skillId]);
        return $stmt->fetch(\PDO::FETCH_ASSOC);
    }

    /**
     * Find all interests for a specific user
     * 
     * @param int $userId User ID
     * @return array List of user interests
     */
    public function findByUserId($userId)
    {
        return $this->where('user_id', $userId);
    }

    /**
     * Find all users interested in a specific skill
     * 
     * @param int $skillId Skill ID
     * @return array List of user interests
     */
    public function findBySkillId($skillId)
    {
        return $this->where('skill_id', $skillId);
    }
}





