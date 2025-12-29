<?php

namespace App\Models;

use App\Core\Model;
use App\Core\Database;

/**
 * UserSkill Model
 * Handles all database operations for the user_skills table
 * This is a pivot table linking users to skills with proficiency levels
 */
class UserSkill extends Model
{
    // Table name in database
    protected $table = 'user_skills';
    
    // Primary key column name
    protected $primaryKey = 'id';

    /**
     * Find user skill by user_id and skill_id
     * Useful for checking if a user already has a skill
     * 
     * @param int $userId User ID
     * @param int $skillId Skill ID
     * @return array|null Returns user skill data or null if not found
     */
    public function findByUserAndSkill($userId, $skillId)
    {
        $db = Database::getInstance();
        $stmt = $db->prepare("SELECT * FROM {$this->table} WHERE user_id = ? AND skill_id = ?");
        $stmt->execute([$userId, $skillId]);
        return $stmt->fetch(\PDO::FETCH_ASSOC);
    }

    /**
     * Find all skills for a specific user
     * 
     * @param int $userId User ID
     * @return array List of user skills
     */
    public function findByUserId($userId)
    {
        return $this->where('user_id', $userId);
    }

    /**
     * Find all users with a specific skill
     * 
     * @param int $skillId Skill ID
     * @return array List of user skills
     */
    public function findBySkillId($skillId)
    {
        return $this->where('skill_id', $skillId);
    }
}

