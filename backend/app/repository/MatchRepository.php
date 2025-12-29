<?php

namespace App\Repository;

use App\Models\UserMatch;
use App\Models\User;
use App\Models\UserSkill;
use App\Models\UserInterest;

/**
 * Match Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to matches
 */
class MatchRepository
{
    private $matchModel;

    /**
     * Constructor - Initialize the Match model
     */
    public function __construct()
    {
        $this->matchModel = new UserMatch();
    }

    /**
     * Get all matches from database
     * 
     * @return array List of all matches
     */
    public function getAll()
    {
        return $this->matchModel->all();
    }

    /**
     * Get a single match by ID
     * 
     * @param int $id Match ID
     * @return array|null Match data or null if not found
     */
    public function getById($id)
    {
        return $this->matchModel->find($id);
    }

    /**
     * Get match by user_id, matched_user_id, and match_type
     * 
     * @param int $userId User ID
     * @param int $matchedUserId Matched user ID
     * @param string $matchType Match type
     * @return array|null Match data or null if not found
     */
    public function getByUserAndMatchedUserAndType($userId, $matchedUserId, $matchType)
    {
        return $this->matchModel->findByUserAndMatchedUserAndType($userId, $matchedUserId, $matchType);
    }

    /**
     * Get all matches for a user (where user is the initiator)
     * 
     * @param int $userId User ID
     * @return array List of matches
     */
    public function getByUserId($userId)
    {
        return $this->matchModel->findByUserId($userId);
    }

    /**
     * Get all matches by match_type for a user
     * 
     * @param int $userId User ID
     * @param string $matchType Match type
     * @param float $minScore Minimum score threshold (default: 10)
     * @return array List of matches ordered by score DESC
     */
    public function getByUserIdAndType($userId, $matchType, $minScore = 10)
    {
        return $this->matchModel->findByUserIdAndType($userId, $matchType, $minScore);
    }

    /**
     * Get top matches for a user by type
     * 
     * @param int $userId User ID
     * @param string $matchType Match type
     * @param int $limit Number of results to return
     * @return array List of top matches
     */
    public function getTopMatchesByType($userId, $matchType, $limit = 10, $minScore = 10)
    {
        $matches = $this->getByUserIdAndType($userId, $matchType, $minScore);
        return array_slice($matches, 0, $limit);
    }

    /**
     * Create a new match
     * 
     * @param array $data Match data (must include 'user_id', 'matched_user_id', 'score', 'match_type')
     * @return array Created match data
     */
    public function create($data)
    {
        return $this->matchModel->create($data);
    }

    /**
     * Update an existing match
     * 
     * @param int $id Match ID
     * @param array $data Updated match data
     * @return array Updated match data
     */
    public function update($id, $data)
    {
        return $this->matchModel->update($id, $data);
    }

    /**
     * Create or update a match (upsert)
     * 
     * @param int $userId User ID
     * @param int $matchedUserId Matched user ID
     * @param string $matchType Match type
     * @param float $score Match score
     * @return array Created or updated match data
     */
    public function createOrUpdate($userId, $matchedUserId, $matchType, $score)
    {
        $existing = $this->getByUserAndMatchedUserAndType($userId, $matchedUserId, $matchType);
        
        if ($existing) {
            return $this->update($existing['id'], ['score' => $score]);
        } else {
            return $this->create([
                'user_id' => $userId,
                'matched_user_id' => $matchedUserId,
                'match_type' => $matchType,
                'score' => $score
            ]);
        }
    }

    /**
     * Delete a match
     * 
     * @param int $id Match ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->matchModel->delete($id);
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
     * Get user skills
     * 
     * @param int $userId User ID
     * @return array List of user skills
     */
    public function getUserSkills($userId)
    {
        $userSkillModel = new UserSkill();
        return $userSkillModel->findByUserId($userId);
    }

    /**
     * Get user interests
     * 
     * @param int $userId User ID
     * @return array List of user interests
     */
    public function getUserInterests($userId)
    {
        $userInterestModel = new UserInterest();
        return $userInterestModel->findByUserId($userId);
    }

    /**
     * Get common skills between two users (optimized with single query)
     * 
     * @param int $userId User ID
     * @param int $matchedUserId Matched user ID
     * @return array List of common skills with details
     */
    public function getCommonSkills($userId, $matchedUserId)
    {
        $db = \App\Core\Database::getInstance();
        
        // Single optimized query to get common skills with all details
        $sql = "
            SELECT 
                s.id as skill_id,
                s.name as skill_name,
                s.category as skill_category,
                s.description as skill_description,
                s.icon_url as skill_icon_url,
                us1.level as user_level,
                us2.level as matched_user_level
            FROM skills s
            INNER JOIN user_skills us1 ON s.id = us1.skill_id AND us1.user_id = :user_id
            INNER JOIN user_skills us2 ON s.id = us2.skill_id AND us2.user_id = :matched_user_id
            ORDER BY s.name ASC
        ";
        
        try {
            $stmt = $db->prepare($sql);
            $stmt->execute([
                ':user_id' => $userId,
                ':matched_user_id' => $matchedUserId
            ]);
            
            $results = $stmt->fetchAll();
            
            // Format results
            $commonSkills = [];
            foreach ($results as $row) {
                $commonSkills[] = [
                    'skill' => [
                        'id' => $row['skill_id'],
                        'name' => $row['skill_name'],
                        'category' => $row['skill_category'],
                        'description' => $row['skill_description'],
                        'icon_url' => $row['skill_icon_url']
                    ],
                    'user_level' => (int)$row['user_level'],
                    'matched_user_level' => (int)$row['matched_user_level']
                ];
            }
            
            return $commonSkills;
        } catch (\PDOException $e) {
            // Fallback to original method if query fails
            return $this->getCommonSkillsFallback($userId, $matchedUserId);
        }
    }

    /**
     * Fallback method for getting common skills (original implementation)
     * 
     * @param int $userId User ID
     * @param int $matchedUserId Matched user ID
     * @return array List of common skills with details
     */
    private function getCommonSkillsFallback($userId, $matchedUserId)
    {
        $userSkills = $this->getUserSkills($userId);
        $matchedUserSkills = $this->getUserSkills($matchedUserId);

        if (empty($userSkills) || empty($matchedUserSkills)) {
            return [];
        }

        // Create skill ID maps
        $userSkillIds = array_column($userSkills, 'skill_id');
        $matchedUserSkillIds = array_column($matchedUserSkills, 'skill_id');

        // Find common skill IDs
        $commonSkillIds = array_intersect($userSkillIds, $matchedUserSkillIds);

        if (empty($commonSkillIds)) {
            return [];
        }

        // Get skill details for common skills
        $skillModel = new \App\Models\Skill();
        $userSkillModel = new UserSkill();
        $userSkillRepository = new \App\Repository\UserSkillRepository();

        $commonSkills = [];
        foreach ($commonSkillIds as $skillId) {
            // Get skill details
            $skill = $skillModel->find($skillId);
            if (!$skill) {
                continue;
            }

            // Get user's skill level
            $userSkill = $userSkillModel->findByUserAndSkill($userId, $skillId);
            $matchedUserSkill = $userSkillModel->findByUserAndSkill($matchedUserId, $skillId);

            $commonSkills[] = [
                'skill' => $skill,
                'user_level' => $userSkill['level'] ?? null,
                'matched_user_level' => $matchedUserSkill['level'] ?? null,
            ];
        }

        return $commonSkills;
    }

    /**
     * Get common interests between two users (optimized with single query)
     * 
     * @param int $userId User ID
     * @param int $matchedUserId Matched user ID
     * @return array List of common interests with details
     */
    public function getCommonInterests($userId, $matchedUserId)
    {
        $db = \App\Core\Database::getInstance();
        
        // Single optimized query to get common interests with all details
        $sql = "
            SELECT 
                s.id as skill_id,
                s.name as skill_name,
                s.category as skill_category,
                s.description as skill_description,
                s.icon_url as skill_icon_url,
                ui1.interest_level as user_interest_level,
                ui2.interest_level as matched_user_interest_level
            FROM skills s
            INNER JOIN user_interests ui1 ON s.id = ui1.skill_id AND ui1.user_id = :user_id
            INNER JOIN user_interests ui2 ON s.id = ui2.skill_id AND ui2.user_id = :matched_user_id
            ORDER BY s.name ASC
        ";
        
        try {
            $stmt = $db->prepare($sql);
            $stmt->execute([
                ':user_id' => $userId,
                ':matched_user_id' => $matchedUserId
            ]);
            
            $results = $stmt->fetchAll();
            
            // Format results
            $commonInterests = [];
            foreach ($results as $row) {
                $commonInterests[] = [
                    'skill' => [
                        'id' => $row['skill_id'],
                        'name' => $row['skill_name'],
                        'category' => $row['skill_category'],
                        'description' => $row['skill_description'],
                        'icon_url' => $row['skill_icon_url']
                    ],
                    'user_interest_level' => (int)$row['user_interest_level'],
                    'matched_user_interest_level' => (int)$row['matched_user_interest_level']
                ];
            }
            
            return $commonInterests;
        } catch (\PDOException $e) {
            // Fallback to original method if query fails
            return $this->getCommonInterestsFallback($userId, $matchedUserId);
        }
    }

    /**
     * Fallback method for getting common interests (original implementation)
     * 
     * @param int $userId User ID
     * @param int $matchedUserId Matched user ID
     * @return array List of common interests with details
     */
    private function getCommonInterestsFallback($userId, $matchedUserId)
    {
        $userInterests = $this->getUserInterests($userId);
        $matchedUserInterests = $this->getUserInterests($matchedUserId);

        if (empty($userInterests) || empty($matchedUserInterests)) {
            return [];
        }

        // Create skill ID maps (interests use skill_id)
        $userInterestIds = array_column($userInterests, 'skill_id');
        $matchedUserInterestIds = array_column($matchedUserInterests, 'skill_id');

        // Find common interest IDs
        $commonInterestIds = array_intersect($userInterestIds, $matchedUserInterestIds);

        if (empty($commonInterestIds)) {
            return [];
        }

        // Get skill details for common interests
        $skillModel = new \App\Models\Skill();
        $userInterestModel = new UserInterest();

        $commonInterests = [];
        foreach ($commonInterestIds as $skillId) {
            // Get skill details
            $skill = $skillModel->find($skillId);
            if (!$skill) {
                continue;
            }

            // Get user's interest level
            $userInterest = $userInterestModel->findByUserAndSkill($userId, $skillId);
            $matchedUserInterest = $userInterestModel->findByUserAndSkill($matchedUserId, $skillId);

            $commonInterests[] = [
                'skill' => $skill,
                'user_interest_level' => $userInterest['interest_level'] ?? null,
                'matched_user_interest_level' => $matchedUserInterest['interest_level'] ?? null,
            ];
        }

        return $commonInterests;
    }

    /**
     * Attach user data to match
     * 
     * @param array $match Match data
     * @return array Match data with user information
     */
    public function attachUsers($match)
    {
        // Attach user data
        if (isset($match['user_id'])) {
            $user = $this->getUserById($match['user_id']);
            if ($user) {
                unset($user['password_hash']); // Remove password for security
                $match['user'] = $user;
            } else {
                $match['user'] = null;
            }
        }

        // Attach matched user data
        if (isset($match['matched_user_id'])) {
            $matchedUser = $this->getUserById($match['matched_user_id']);
            if ($matchedUser) {
                unset($matchedUser['password_hash']); // Remove password for security
                
                // Attach user skills and interests to matched user
                $userRepository = new UserRepository();
                $matchedUser = $userRepository->attachRole($matchedUser);
                
                // Attach skills
                $userSkillRepository = new \App\Repository\UserSkillRepository();
                $matchedUserSkills = $userSkillRepository->getByUserId($match['matched_user_id']);
                $matchedUser['skills'] = $userSkillRepository->attachRelationsToMany($matchedUserSkills);
                
                // Attach interests
                $userInterestRepository = new \App\Repository\UserInterestRepository();
                $matchedUserInterests = $userInterestRepository->getByUserId($match['matched_user_id']);
                $matchedUser['interests'] = $userInterestRepository->attachRelationsToMany($matchedUserInterests);
                
                $match['matched_user'] = $matchedUser;
            } else {
                $match['matched_user'] = null;
            }
        }

        // Attach common skills/interests based on match type
        if (isset($match['user_id']) && isset($match['matched_user_id'])) {
            if ($match['match_type'] === 'skill') {
                $match['common_skills'] = $this->getCommonSkills($match['user_id'], $match['matched_user_id']);
            } elseif ($match['match_type'] === 'interest') {
                $match['common_interests'] = $this->getCommonInterests($match['user_id'], $match['matched_user_id']);
            } else {
                // For 'all' or 'project' type, include both
                $match['common_skills'] = $this->getCommonSkills($match['user_id'], $match['matched_user_id']);
                $match['common_interests'] = $this->getCommonInterests($match['user_id'], $match['matched_user_id']);
            }
        }

        return $match;
    }

    /**
     * Attach user data to multiple matches
     * 
     * @param array $matchesList Array of match data
     * @return array Array of matches with user information
     */
    public function attachUsersToMany($matchesList)
    {
        return array_map([$this, 'attachUsers'], $matchesList);
    }
}

