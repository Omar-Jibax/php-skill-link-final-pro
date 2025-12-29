<?php

namespace App\Repository;

use App\Models\UserSkill;
use App\Models\User;
use App\Models\Skill;

/**
 * UserSkill Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to user skills
 */
class UserSkillRepository
{
    private $userSkillModel;

    /**
     * Constructor - Initialize the UserSkill model
     */
    public function __construct()
    {
        $this->userSkillModel = new UserSkill();
    }

    /**
     * Get all user skills from database
     * 
     * @return array List of all user skills
     */
    public function getAll()
    {
        return $this->userSkillModel->all();
    }

    /**
     * Get a single user skill by ID
     * 
     * @param int $id UserSkill ID
     * @return array|null UserSkill data or null if not found
     */
    public function getById($id)
    {
        return $this->userSkillModel->find($id);
    }

    /**
     * Get user skill by user_id and skill_id
     * 
     * @param int $userId User ID
     * @param int $skillId Skill ID
     * @return array|null UserSkill data or null if not found
     */
    public function getByUserAndSkill($userId, $skillId)
    {
        return $this->userSkillModel->findByUserAndSkill($userId, $skillId);
    }

    /**
     * Get all skills for a specific user
     * 
     * @param int $userId User ID
     * @return array List of user skills
     */
    public function getByUserId($userId)
    {
        return $this->userSkillModel->findByUserId($userId);
    }

    /**
     * Get all users with a specific skill
     * 
     * @param int $skillId Skill ID
     * @return array List of user skills
     */
    public function getBySkillId($skillId)
    {
        return $this->userSkillModel->findBySkillId($skillId);
    }

    /**
     * Create a new user skill
     * 
     * @param array $data UserSkill data (must include 'user_id', 'skill_id', 'level')
     * @return array Created user skill data
     */
    public function create($data)
    {
        return $this->userSkillModel->create($data);
    }

    /**
     * Update an existing user skill
     * 
     * @param int $id UserSkill ID
     * @param array $data Updated user skill data
     * @return array Updated user skill data
     */
    public function update($id, $data)
    {
        return $this->userSkillModel->update($id, $data);
    }

    /**
     * Delete a user skill
     * 
     * @param int $id UserSkill ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->userSkillModel->delete($id);
    }

    /**
     * Get user data by ID
     * 
     * @param int $userId User ID
     * @return array|null User data or null if not found
     */
    public function getUserById($userId)
    {
        $userModel = new User();
        return $userModel->find($userId);
    }

    /**
     * Get skill data by ID
     * 
     * @param int $skillId Skill ID
     * @return array|null Skill data or null if not found
     */
    public function getSkillById($skillId)
    {
        $skillModel = new Skill();
        return $skillModel->find($skillId);
    }

    /**
     * Attach user and skill data to user skill
     * 
     * @param array $userSkill UserSkill data
     * @return array UserSkill data with user and skill information
     */
    public function attachRelations($userSkill)
    {
        // Attach user data
        if (isset($userSkill['user_id'])) {
            $user = $this->getUserById($userSkill['user_id']);
            if ($user) {
                unset($user['password_hash']); // Remove password for security
                $userSkill['user'] = $user;
            } else {
                $userSkill['user'] = null;
            }
        }

        // Attach skill data
        if (isset($userSkill['skill_id'])) {
            $skill = $this->getSkillById($userSkill['skill_id']);
            $userSkill['skill'] = $skill;
        }

        return $userSkill;
    }

    /**
     * Attach user and skill data to multiple user skills
     * 
     * @param array $userSkills Array of user skill data
     * @return array Array of user skills with user and skill information
     */
    public function attachRelationsToMany($userSkills)
    {
        return array_map([$this, 'attachRelations'], $userSkills);
    }
}





