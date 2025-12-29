<?php

namespace App\Services;

use App\Repository\MatchRepository;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;

/**
 * Match Service
 * Contains business logic for match operations
 * Handles validation, score calculation, and data processing
 */
class MatchService
{
    private $matchRepository;

    /**
     * Constructor - Initialize the Match repository
     */
    public function __construct()
    {
        $this->matchRepository = new MatchRepository();
    }

    /**
     * Get all matches
     * 
     * @return array List of all matches (with user data)
     */
    public function getAll()
    {
        $matches = $this->matchRepository->getAll();
        return $this->matchRepository->attachUsersToMany($matches);
    }

    /**
     * Get a single match by ID
     * 
     * @param int $id Match ID
     * @return array Match data (with user data)
     * @throws NotFoundException If match not found
     */
    public function getById($id)
    {
        $match = $this->matchRepository->getById($id);
        
        if (!$match) {
            throw new NotFoundException('Match not found');
        }
        
        // Attach user data
        $match = $this->matchRepository->attachUsers($match);
        
        return $match;
    }

    /**
     * Get all matches for a user
     * 
     * @param int $userId User ID
     * @return array List of matches (with user data)
     */
    public function getByUserId($userId)
    {
        $matches = $this->matchRepository->getByUserId($userId);
        return $this->matchRepository->attachUsersToMany($matches);
    }

    /**
     * Get matches by type for a user
     * 
     * @param int $userId User ID
     * @param string $matchType Match type (skill, interest, project)
     * @param float $minScore Minimum score threshold (default: 10)
     * @return array List of matches ordered by score DESC (with user data)
     */
    public function getByUserIdAndType($userId, $matchType, $minScore = 10)
    {
        // Validate match type
        $allowedTypes = ['skill', 'interest', 'project'];
        if (!in_array($matchType, $allowedTypes)) {
            throw new ValidationException('Invalid match type', [
                'match_type' => ['Match type must be: skill, interest, or project']
            ]);
        }

        // Ensure minimum score is reasonable (between 0 and 100)
        $minScore = max(0, min(100, (float)$minScore));

        $matches = $this->matchRepository->getByUserIdAndType($userId, $matchType, $minScore);
        return $this->matchRepository->attachUsersToMany($matches);
    }

    /**
     * Get top matches for a user by type
     * 
     * @param int $userId User ID
     * @param string $matchType Match type
     * @param int $limit Number of results (default: 10)
     * @param float $minScore Minimum score threshold (default: 10)
     * @return array List of top matches (with user data)
     */
    public function getTopMatches($userId, $matchType, $limit = 10, $minScore = 10)
    {
        // Validate match type
        $allowedTypes = ['skill', 'interest', 'project'];
        if (!in_array($matchType, $allowedTypes)) {
            throw new ValidationException('Invalid match type', [
                'match_type' => ['Match type must be: skill, interest, or project']
            ]);
        }

        // Ensure minimum score is reasonable (between 0 and 100)
        $minScore = max(0, min(100, (float)$minScore));

        $matches = $this->matchRepository->getTopMatchesByType($userId, $matchType, $limit, $minScore);
        return $this->matchRepository->attachUsersToMany($matches);
    }

    /**
     * Calculate skill match score between two users
     * Score is based on common skills and their levels
     * 
     * @param int $userId User ID
     * @param int $matchedUserId Matched user ID
     * @return float Match score (0-100)
     */
    public function calculateSkillMatch($userId, $matchedUserId)
    {
        // Get skills for both users
        $userSkills = $this->matchRepository->getUserSkills($userId);
        $matchedUserSkills = $this->matchRepository->getUserSkills($matchedUserId);

        if (empty($userSkills) || empty($matchedUserSkills)) {
            return 0;
        }

        // Create arrays of skill IDs with levels
        $userSkillMap = [];
        foreach ($userSkills as $skill) {
            $userSkillMap[$skill['skill_id']] = $skill['level'];
        }

        $matchedUserSkillMap = [];
        foreach ($matchedUserSkills as $skill) {
            $matchedUserSkillMap[$skill['skill_id']] = $skill['level'];
        }

        // Find common skills
        $commonSkills = array_intersect_key($userSkillMap, $matchedUserSkillMap);
        
        if (empty($commonSkills)) {
            return 0;
        }

        // Calculate score based on:
        // 1. Number of common skills (max 50 points)
        // 2. Average skill level match (max 50 points)
        $totalSkills = count($userSkillMap) + count($matchedUserSkillMap);
        $commonCount = count($commonSkills);
        
        // Points for common skills (max 50)
        $commonScore = min(50, ($commonCount / max($totalSkills / 2, 1)) * 50);
        
        // Points for skill level similarity (max 50)
        $levelScore = 0;
        $levelSum = 0;
        foreach ($commonSkills as $skillId => $userLevel) {
            $matchedLevel = $matchedUserSkillMap[$skillId];
            // Calculate similarity: 1 - (difference / 5)
            $similarity = 1 - (abs($userLevel - $matchedLevel) / 5);
            $levelSum += $similarity;
        }
        $levelScore = ($levelSum / count($commonSkills)) * 50;

        return round($commonScore + $levelScore, 2);
    }

    /**
     * Calculate interest match score between two users
     * Score is based on common interests and their levels
     * 
     * @param int $userId User ID
     * @param int $matchedUserId Matched user ID
     * @return float Match score (0-100)
     */
    public function calculateInterestMatch($userId, $matchedUserId)
    {
        // Get interests for both users
        $userInterests = $this->matchRepository->getUserInterests($userId);
        $matchedUserInterests = $this->matchRepository->getUserInterests($matchedUserId);

        if (empty($userInterests) || empty($matchedUserInterests)) {
            return 0;
        }

        // Create arrays of skill IDs with interest levels
        $userInterestMap = [];
        foreach ($userInterests as $interest) {
            $userInterestMap[$interest['skill_id']] = $interest['interest_level'];
        }

        $matchedUserInterestMap = [];
        foreach ($matchedUserInterests as $interest) {
            $matchedUserInterestMap[$interest['skill_id']] = $interest['interest_level'];
        }

        // Find common interests
        $commonInterests = array_intersect_key($userInterestMap, $matchedUserInterestMap);
        
        if (empty($commonInterests)) {
            return 0;
        }

        // Calculate score similar to skill match
        $totalInterests = count($userInterestMap) + count($matchedUserInterestMap);
        $commonCount = count($commonInterests);
        
        // Points for common interests (max 50)
        $commonScore = min(50, ($commonCount / max($totalInterests / 2, 1)) * 50);
        
        // Points for interest level similarity (max 50)
        $levelScore = 0;
        $levelSum = 0;
        foreach ($commonInterests as $skillId => $userLevel) {
            $matchedLevel = $matchedUserInterestMap[$skillId];
            // Calculate similarity: 1 - (difference / 5)
            $similarity = 1 - (abs($userLevel - $matchedLevel) / 5);
            $levelSum += $similarity;
        }
        $levelScore = ($levelSum / count($commonInterests)) * 50;

        return round($commonScore + $levelScore, 2);
    }

    /**
     * Calculate and store skill matches for a user
     * Compares user with all other users and creates/updates match records
     * 
     * @param int $userId User ID
     * @return array List of created/updated matches
     */
    public function calculateAndStoreSkillMatches($userId)
    {
        // Check if user exists
        $user = $this->matchRepository->getUserById($userId);
        if (!$user) {
            throw new NotFoundException('User not found');
        }

        // Get all other users
        $userModel = new \App\Models\User();
        $allUsers = $userModel->all();
        
        $matches = [];
        foreach ($allUsers as $otherUser) {
            if ($otherUser['id'] == $userId) {
                continue; // Skip self
            }

            // Calculate skill match score
            $score = $this->calculateSkillMatch($userId, $otherUser['id']);
            
            // Only store matches with score >= 10 (meaningful matches only)
            // This prevents storing very weak matches (1-9%) that aren't useful
            if ($score >= 10) {
                $match = $this->matchRepository->createOrUpdate(
                    $userId,
                    $otherUser['id'],
                    'skill',
                    $score
                );
                $matches[] = $match;
            }
        }

        return $matches;
    }

    /**
     * Calculate and store interest matches for a user
     * Compares user with all other users and creates/updates match records
     * 
     * @param int $userId User ID
     * @return array List of created/updated matches
     */
    public function calculateAndStoreInterestMatches($userId)
    {
        // Check if user exists
        $user = $this->matchRepository->getUserById($userId);
        if (!$user) {
            throw new NotFoundException('User not found');
        }

        // Get all other users
        $userModel = new \App\Models\User();
        $allUsers = $userModel->all();
        
        $matches = [];
        foreach ($allUsers as $otherUser) {
            if ($otherUser['id'] == $userId) {
                continue; // Skip self
            }

            // Calculate interest match score
            $score = $this->calculateInterestMatch($userId, $otherUser['id']);
            
            // Only store matches with score >= 10 (meaningful matches only)
            // This prevents storing very weak matches (1-9%) that aren't useful
            if ($score >= 10) {
                $match = $this->matchRepository->createOrUpdate(
                    $userId,
                    $otherUser['id'],
                    'interest',
                    $score
                );
                $matches[] = $match;
            }
        }

        return $matches;
    }

    /**
     * Create a new match
     * 
     * @param array $data Match data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Created match data (with user data)
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to create match for another user
     */
    public function create($data, $currentUserId = null)
    {
        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'user_id' => 'required|numeric',
            'matched_user_id' => 'required|numeric',
            'score' => 'required',
            'match_type' => 'required|max:20'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate that user_id != matched_user_id
        if ($data['user_id'] == $data['matched_user_id']) {
            throw new ValidationException('Cannot create match', [
                'matched_user_id' => ['You cannot create a match with yourself']
            ]);
        }

        // Validate score range (0-100)
        $score = (float)$data['score'];
        if ($score < 0 || $score > 100) {
            throw new ValidationException('Invalid score', [
                'score' => ['Score must be between 0 and 100']
            ]);
        }

        // Validate match_type enum
        $allowedTypes = ['skill', 'interest', 'project'];
        if (!in_array($data['match_type'], $allowedTypes)) {
            throw new ValidationException('Invalid match type', [
                'match_type' => ['Match type must be: skill, interest, or project']
            ]);
        }

        // Authorization check: users can only create matches for themselves
        if ($currentUserId && $currentUserId != $data['user_id']) {
            throw new UnauthorizedException('You can only create matches for yourself');
        }

        // Check if user exists
        $user = $this->matchRepository->getUserById($data['user_id']);
        if (!$user) {
            throw new NotFoundException('User not found');
        }

        // Check if matched user exists
        $matchedUser = $this->matchRepository->getUserById($data['matched_user_id']);
        if (!$matchedUser) {
            throw new NotFoundException('Matched user not found');
        }

        // Check if match already exists
        $existing = $this->matchRepository->getByUserAndMatchedUserAndType(
            $data['user_id'],
            $data['matched_user_id'],
            $data['match_type']
        );
        if ($existing) {
            throw new ValidationException('Match already exists', [
                'match_type' => ['A match of this type already exists between these users']
            ]);
        }

        // Create the match
        $match = $this->matchRepository->create($data);
        
        // Attach user data
        $match = $this->matchRepository->attachUsers($match);
        
        return $match;
    }

    /**
     * Update an existing match
     * 
     * @param int $id Match ID
     * @param array $data Updated match data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated match data (with user data)
     * @throws NotFoundException If match not found
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to update another user's match
     */
    public function update($id, $data, $currentUserId = null)
    {
        // Check if match exists
        $match = $this->matchRepository->getById($id);
        if (!$match) {
            throw new NotFoundException('Match not found');
        }

        // Authorization check: users can only update their own matches
        if ($currentUserId && $currentUserId != $match['user_id']) {
            throw new UnauthorizedException('You can only update your own matches');
        }

        // Validate score if provided
        if (isset($data['score'])) {
            $score = (float)$data['score'];
            if ($score < 0 || $score > 100) {
                throw new ValidationException('Invalid score', [
                    'score' => ['Score must be between 0 and 100']
                ]);
            }
        }

        // Validate match_type if provided
        if (isset($data['match_type'])) {
            $allowedTypes = ['skill', 'interest', 'project'];
            if (!in_array($data['match_type'], $allowedTypes)) {
                throw new ValidationException('Invalid match type', [
                    'match_type' => ['Match type must be: skill, interest, or project']
                ]);
            }
        }

        // Don't allow updating user_id or matched_user_id
        unset($data['user_id']);
        unset($data['matched_user_id']);

        // Update the match
        $updatedMatch = $this->matchRepository->update($id, $data);
        
        // Attach user data
        $updatedMatch = $this->matchRepository->attachUsers($updatedMatch);
        
        return $updatedMatch;
    }

    /**
     * Delete a match
     * 
     * @param int $id Match ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If match not found
     * @throws UnauthorizedException If user tries to delete another user's match
     */
    public function delete($id, $currentUserId = null)
    {
        // Check if match exists
        $match = $this->matchRepository->getById($id);
        if (!$match) {
            throw new NotFoundException('Match not found');
        }

        // Authorization check: users can only delete their own matches
        if ($currentUserId && $currentUserId != $match['user_id']) {
            throw new UnauthorizedException('You can only delete your own matches');
        }

        // Delete the match
        return $this->matchRepository->delete($id);
    }
}




