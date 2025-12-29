<?php

namespace App\Services;

use App\Repository\UserSkillRepository;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;

/**
 * UserSkill Service
 * Contains business logic for user skill operations
 * Handles validation and data processing before database operations
 */
class UserSkillService
{
    private $userSkillRepository;

    /**
     * Constructor - Initialize the UserSkill repository
     */
    public function __construct()
    {
        $this->userSkillRepository = new UserSkillRepository();
    }

    /**
     * Get all user skills
     * 
     * @return array List of all user skills (with user and skill data)
     */
    public function getAll()
    {
        $userSkills = $this->userSkillRepository->getAll();
        return $this->userSkillRepository->attachRelationsToMany($userSkills);
    }

    /**
     * Get a single user skill by ID
     * 
     * @param int $id UserSkill ID
     * @return array UserSkill data (with user and skill data)
     * @throws NotFoundException If user skill not found
     */
    public function getById($id)
    {
        $userSkill = $this->userSkillRepository->getById($id);
        
        if (!$userSkill) {
            throw new NotFoundException('User skill not found');
        }
        
        // Attach user and skill data
        $userSkill = $this->userSkillRepository->attachRelations($userSkill);
        
        return $userSkill;
    }

    /**
     * Get all skills for a specific user
     * 
     * @param int $userId User ID
     * @return array List of user skills (with skill data)
     */
    public function getByUserId($userId)
    {
        $userSkills = $this->userSkillRepository->getByUserId($userId);
        return $this->userSkillRepository->attachRelationsToMany($userSkills);
    }

    /**
     * Get all users with a specific skill
     * 
     * @param int $skillId Skill ID
     * @return array List of user skills (with user data)
     */
    public function getBySkillId($skillId)
    {
        $userSkills = $this->userSkillRepository->getBySkillId($skillId);
        return $this->userSkillRepository->attachRelationsToMany($userSkills);
    }

    /**
     * Create a new user skill
     * Validates data and checks for duplicates before creating
     * 
     * @param array $data UserSkill data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Created user skill data (with user and skill data)
     * @throws ValidationException If validation fails or duplicate exists
     * @throws UnauthorizedException If user tries to add skill for another user
     */
    public function create($data, $currentUserId = null)
    {
        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'user_id' => 'required|numeric',
            'skill_id' => 'required|numeric',
            'level' => 'required|numeric'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate level is between 1 and 5
        $level = isset($data['level']) ? (int)$data['level'] : 0;
        if ($level < 1 || $level > 5) {
            throw new ValidationException('Skill level must be between 1 and 5', [
                'level' => ['Skill level must be between 1 and 5']
            ]);
        }

        // Authorization check: users can only add skills to their own profile
        if ($currentUserId && $currentUserId != $data['user_id']) {
            throw new UnauthorizedException('You can only add skills to your own profile');
        }

        // Check if user exists
        $user = $this->userSkillRepository->getUserById($data['user_id']);
        if (!$user) {
            throw new NotFoundException('User not found');
        }

        // Check if skill exists
        $skill = $this->userSkillRepository->getSkillById($data['skill_id']);
        if (!$skill) {
            throw new NotFoundException('Skill not found');
        }

        // Check if user already has this skill (unique constraint)
        $existing = $this->userSkillRepository->getByUserAndSkill($data['user_id'], $data['skill_id']);
        if ($existing) {
            throw new ValidationException('User already has this skill. Use update to change the level.', [
                'skill_id' => ['User already has this skill']
            ]);
        }

        // Create the user skill
        $userSkill = $this->userSkillRepository->create($data);
        
        // Attach user and skill data
        $userSkill = $this->userSkillRepository->attachRelations($userSkill);
        
        // Automatically recalculate skill matches for this user (async in background)
        $this->recalculateMatches($data['user_id']);
        
        return $userSkill;
    }

    /**
     * Update an existing user skill
     * Validates data before updating
     * 
     * @param int $id UserSkill ID
     * @param array $data Updated user skill data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated user skill data (with user and skill data)
     * @throws NotFoundException If user skill not found
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to update another user's skill
     */
    public function update($id, $data, $currentUserId = null)
    {
        // Check if user skill exists
        $userSkill = $this->userSkillRepository->getById($id);
        if (!$userSkill) {
            throw new NotFoundException('User skill not found');
        }

        // Authorization check: users can only update their own skills
        if ($currentUserId && $currentUserId != $userSkill['user_id']) {
            throw new UnauthorizedException('You can only update your own skills');
        }

        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'level' => 'numeric'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate level if provided
        if (isset($data['level'])) {
            $level = (int)$data['level'];
            if ($level < 1 || $level > 5) {
                throw new ValidationException('Skill level must be between 1 and 5', [
                    'level' => ['Skill level must be between 1 and 5']
                ]);
            }
        }

        // Update the user skill
        $updatedUserSkill = $this->userSkillRepository->update($id, $data);
        
        // Attach user and skill data
        $updatedUserSkill = $this->userSkillRepository->attachRelations($updatedUserSkill);
        
        // Automatically recalculate skill matches for this user (async in background)
        $this->recalculateMatches($userSkill['user_id']);
        
        return $updatedUserSkill;
    }

    /**
     * Delete a user skill
     * 
     * @param int $id UserSkill ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If user skill not found
     * @throws UnauthorizedException If user tries to delete another user's skill
     */
    public function delete($id, $currentUserId = null)
    {
        // Check if user skill exists
        $userSkill = $this->userSkillRepository->getById($id);
        if (!$userSkill) {
            throw new NotFoundException('User skill not found');
        }

        // Authorization check: users can only delete their own skills
        if ($currentUserId && $currentUserId != $userSkill['user_id']) {
            throw new UnauthorizedException('You can only delete your own skills');
        }

        // Get user_id before deleting
        $userId = $userSkill['user_id'];
        
        // Delete the user skill
        $result = $this->userSkillRepository->delete($id);
        
        // Automatically recalculate skill matches for this user (async in background)
        $this->recalculateMatches($userId);
        
        return $result;
    }

    /**
     * Update max_students capacity for a mentor's skill
     * 
     * @param int $userId Mentor user ID
     * @param int $skillId Skill ID
     * @param int|null $maxStudents Maximum number of students (null = unlimited)
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated user skill data
     * @throws NotFoundException If user skill not found
     * @throws UnauthorizedException If user tries to update another user's skill
     */
    public function updateCapacity($userId, $skillId, $maxStudents, $currentUserId = null)
    {
        // Authorization check
        if ($currentUserId && $currentUserId != $userId) {
            throw new UnauthorizedException('You can only update your own skill capacity');
        }

        // Get existing user skill
        $userSkill = $this->userSkillRepository->getByUserAndSkill($userId, $skillId);
        if (!$userSkill) {
            throw new NotFoundException('User skill not found');
        }

        // Validate max_students (must be positive integer or null)
        if ($maxStudents !== null) {
            $maxStudents = (int)$maxStudents;
            if ($maxStudents < 1) {
                throw new ValidationException('max_students must be a positive integer or null', [
                    'max_students' => ['Maximum students must be at least 1']
                ]);
            }
        }

        // Update max_students
        $updated = $this->userSkillRepository->update($userSkill['id'], ['max_students' => $maxStudents]);
        
        // Attach relations
        $updated = $this->userSkillRepository->attachRelations($updated);
        
        return $updated;
    }

    /**
     * Get capacity statistics for a mentor's skill
     * 
     * @param int $userId Mentor user ID
     * @param int $skillId Skill ID
     * @return array Capacity stats: max_students, current_count (accepted + pending), remaining
     */
    public function getCapacityStats($userId, $skillId)
    {
        // Get user skill
        $userSkill = $this->userSkillRepository->getByUserAndSkill($userId, $skillId);
        if (!$userSkill) {
            throw new NotFoundException('User skill not found');
        }

        // Count current requests (accepted + pending)
        $connectionRepository = new \App\Repository\ConnectionRepository();
        $currentCount = $connectionRepository->countByMentorAndSkill($userId, $skillId);

        $maxStudents = $userSkill['max_students'] ?? null;
        $remaining = $maxStudents !== null ? max(0, $maxStudents - $currentCount) : null;
        $isFull = $maxStudents !== null && $currentCount >= $maxStudents;

        return [
            'max_students' => $maxStudents,
            'current_count' => $currentCount,
            'remaining' => $remaining,
            'is_full' => $isFull,
            'skill_id' => $skillId,
            'skill_name' => $userSkill['skill']['name'] ?? 'Unknown'
        ];
    }

    /**
     * Recalculate matches for a user when their skills change
     * This runs in the background to avoid blocking the request
     * 
     * @param int $userId User ID
     */
    private function recalculateMatches($userId)
    {
        // Run match recalculation in background to avoid blocking
        // In production, you might want to use a job queue system
        try {
            $matchService = new MatchService();
            // Recalculate both skill and interest matches
            $matchService->calculateAndStoreSkillMatches($userId);
            $matchService->calculateAndStoreInterestMatches($userId);
        } catch (\Exception $e) {
            // Log error but don't fail the skill operation
            error_log("Error recalculating matches for user {$userId}: " . $e->getMessage());
        }
    }
}





