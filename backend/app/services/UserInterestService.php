<?php

namespace App\Services;

use App\Repository\UserInterestRepository;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;

/**
 * UserInterest Service
 * Contains business logic for user interest operations
 * Handles validation and data processing before database operations
 */
class UserInterestService
{
    private $userInterestRepository;

    /**
     * Constructor - Initialize the UserInterest repository
     */
    public function __construct()
    {
        $this->userInterestRepository = new UserInterestRepository();
    }

    /**
     * Get all user interests
     * 
     * @return array List of all user interests (with user and skill data)
     */
    public function getAll()
    {
        $userInterests = $this->userInterestRepository->getAll();
        return $this->userInterestRepository->attachRelationsToMany($userInterests);
    }

    /**
     * Get a single user interest by ID
     * 
     * @param int $id UserInterest ID
     * @return array UserInterest data (with user and skill data)
     * @throws NotFoundException If user interest not found
     */
    public function getById($id)
    {
        $userInterest = $this->userInterestRepository->getById($id);
        
        if (!$userInterest) {
            throw new NotFoundException('User interest not found');
        }
        
        // Attach user and skill data
        $userInterest = $this->userInterestRepository->attachRelations($userInterest);
        
        return $userInterest;
    }

    /**
     * Get all interests for a specific user
     * 
     * @param int $userId User ID
     * @return array List of user interests (with skill data)
     */
    public function getByUserId($userId)
    {
        $userInterests = $this->userInterestRepository->getByUserId($userId);
        return $this->userInterestRepository->attachRelationsToMany($userInterests);
    }

    /**
     * Get all users interested in a specific skill
     * 
     * @param int $skillId Skill ID
     * @return array List of user interests (with user data)
     */
    public function getBySkillId($skillId)
    {
        $userInterests = $this->userInterestRepository->getBySkillId($skillId);
        return $this->userInterestRepository->attachRelationsToMany($userInterests);
    }

    /**
     * Create a new user interest
     * Validates data and checks for duplicates before creating
     * 
     * @param array $data UserInterest data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Created user interest data (with user and skill data)
     * @throws ValidationException If validation fails or duplicate exists
     * @throws UnauthorizedException If user tries to add interest for another user
     */
    public function create($data, $currentUserId = null)
    {
        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'user_id' => 'required|numeric',
            'skill_id' => 'required|numeric',
            'interest_level' => 'numeric'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate interest_level if provided (must be between 1 and 5)
        if (isset($data['interest_level'])) {
            $interestLevel = (int)$data['interest_level'];
            if ($interestLevel < 1 || $interestLevel > 5) {
                throw new ValidationException('Interest level must be between 1 and 5', [
                    'interest_level' => ['Interest level must be between 1 and 5']
                ]);
            }
        } else {
            // Set default interest_level to 3 if not provided
            $data['interest_level'] = 3;
        }

        // Authorization check: users can only add interests to their own profile
        if ($currentUserId && $currentUserId != $data['user_id']) {
            throw new UnauthorizedException('You can only add interests to your own profile');
        }

        // Check if user exists
        $user = $this->userInterestRepository->getUserById($data['user_id']);
        if (!$user) {
            throw new NotFoundException('User not found');
        }

        // Check if skill exists
        $skill = $this->userInterestRepository->getSkillById($data['skill_id']);
        if (!$skill) {
            throw new NotFoundException('Skill not found');
        }

        // Check if user already has this interest (unique constraint)
        $existing = $this->userInterestRepository->getByUserAndSkill($data['user_id'], $data['skill_id']);
        if ($existing) {
            throw new ValidationException('User already has this interest. Use update to change the interest level.', [
                'skill_id' => ['User already has this interest']
            ]);
        }

        // Create the user interest
        $userInterest = $this->userInterestRepository->create($data);
        
        // Attach user and skill data
        $userInterest = $this->userInterestRepository->attachRelations($userInterest);
        
        // Automatically recalculate interest matches for this user (async in background)
        $this->recalculateMatches($data['user_id']);
        
        return $userInterest;
    }

    /**
     * Update an existing user interest
     * Validates data before updating
     * 
     * @param int $id UserInterest ID
     * @param array $data Updated user interest data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated user interest data (with user and skill data)
     * @throws NotFoundException If user interest not found
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to update another user's interest
     */
    public function update($id, $data, $currentUserId = null)
    {
        // Check if user interest exists
        $userInterest = $this->userInterestRepository->getById($id);
        if (!$userInterest) {
            throw new NotFoundException('User interest not found');
        }

        // Authorization check: users can only update their own interests
        if ($currentUserId && $currentUserId != $userInterest['user_id']) {
            throw new UnauthorizedException('You can only update your own interests');
        }

        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'interest_level' => 'numeric'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate interest_level if provided
        if (isset($data['interest_level'])) {
            $interestLevel = (int)$data['interest_level'];
            if ($interestLevel < 1 || $interestLevel > 5) {
                throw new ValidationException('Interest level must be between 1 and 5', [
                    'interest_level' => ['Interest level must be between 1 and 5']
                ]);
            }
        }

        // Update the user interest
        $updatedUserInterest = $this->userInterestRepository->update($id, $data);
        
        // Attach user and skill data
        $updatedUserInterest = $this->userInterestRepository->attachRelations($updatedUserInterest);
        
        // Automatically recalculate interest matches for this user (async in background)
        $this->recalculateMatches($userInterest['user_id']);
        
        return $updatedUserInterest;
    }

    /**
     * Delete a user interest
     * 
     * @param int $id UserInterest ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If user interest not found
     * @throws UnauthorizedException If user tries to delete another user's interest
     */
    public function delete($id, $currentUserId = null)
    {
        // Check if user interest exists
        $userInterest = $this->userInterestRepository->getById($id);
        if (!$userInterest) {
            throw new NotFoundException('User interest not found');
        }

        // Authorization check: users can only delete their own interests
        if ($currentUserId && $currentUserId != $userInterest['user_id']) {
            throw new UnauthorizedException('You can only delete your own interests');
        }

        // Get user_id before deleting
        $userId = $userInterest['user_id'];
        
        // Delete the user interest
        $result = $this->userInterestRepository->delete($id);
        
        // Automatically recalculate interest matches for this user (async in background)
        $this->recalculateMatches($userId);
        
        return $result;
    }

    /**
     * Recalculate matches for a user when their interests change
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
            // Log error but don't fail the interest operation
            error_log("Error recalculating matches for user {$userId}: " . $e->getMessage());
        }
    }
}





