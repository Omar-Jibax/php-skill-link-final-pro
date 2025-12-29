<?php

namespace App\Repository;

use App\Models\UserInterest;
use App\Models\User;
use App\Models\Skill;

/**
 * UserInterest Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to user interests
 */
class UserInterestRepository
{
    private $userInterestModel;

    /**
     * Constructor - Initialize the UserInterest model
     */
    public function __construct()
    {
        $this->userInterestModel = new UserInterest();
    }

    /**
     * Get all user interests from database
     * 
     * @return array List of all user interests
     */
    public function getAll()
    {
        return $this->userInterestModel->all();
    }

    /**
     * Get a single user interest by ID
     * 
     * @param int $id UserInterest ID
     * @return array|null UserInterest data or null if not found
     */
    public function getById($id)
    {
        return $this->userInterestModel->find($id);
    }

    /**
     * Get user interest by user_id and skill_id
     * 
     * @param int $userId User ID
     * @param int $skillId Skill ID
     * @return array|null UserInterest data or null if not found
     */
    public function getByUserAndSkill($userId, $skillId)
    {
        return $this->userInterestModel->findByUserAndSkill($userId, $skillId);
    }

    /**
     * Get all interests for a specific user
     * 
     * @param int $userId User ID
     * @return array List of user interests
     */
    public function getByUserId($userId)
    {
        return $this->userInterestModel->findByUserId($userId);
    }

    /**
     * Get all users interested in a specific skill
     * 
     * @param int $skillId Skill ID
     * @return array List of user interests
     */
    public function getBySkillId($skillId)
    {
        return $this->userInterestModel->findBySkillId($skillId);
    }

    /**
     * Create a new user interest
     * 
     * @param array $data UserInterest data (must include 'user_id', 'skill_id')
     * @return array Created user interest data
     */
    public function create($data)
    {
        return $this->userInterestModel->create($data);
    }

    /**
     * Update an existing user interest
     * 
     * @param int $id UserInterest ID
     * @param array $data Updated user interest data
     * @return array Updated user interest data
     */
    public function update($id, $data)
    {
        return $this->userInterestModel->update($id, $data);
    }

    /**
     * Delete a user interest
     * 
     * @param int $id UserInterest ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->userInterestModel->delete($id);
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
     * Attach user and skill data to user interest
     * 
     * @param array $userInterest UserInterest data
     * @return array UserInterest data with user and skill information
     */
    public function attachRelations($userInterest)
    {
        // Attach user data
        if (isset($userInterest['user_id'])) {
            $user = $this->getUserById($userInterest['user_id']);
            if ($user) {
                unset($user['password_hash']); // Remove password for security
                $userInterest['user'] = $user;
            } else {
                $userInterest['user'] = null;
            }
        }

        // Attach skill data
        if (isset($userInterest['skill_id'])) {
            $skill = $this->getSkillById($userInterest['skill_id']);
            $userInterest['skill'] = $skill;
        }

        return $userInterest;
    }

    /**
     * Attach user and skill data to multiple user interests
     * 
     * @param array $userInterests Array of user interest data
     * @return array Array of user interests with user and skill information
     */
    public function attachRelationsToMany($userInterests)
    {
        return array_map([$this, 'attachRelations'], $userInterests);
    }
}





