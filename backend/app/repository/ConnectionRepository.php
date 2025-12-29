<?php

namespace App\Repository;

use App\Models\Connection;
use App\Models\User;

/**
 * Connection Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to connections
 */
class ConnectionRepository
{
    private $connectionModel;

    /**
     * Constructor - Initialize the Connection model
     */
    public function __construct()
    {
        $this->connectionModel = new Connection();
    }

    /**
     * Get all connections from database
     * 
     * @return array List of all connections
     */
    public function getAll()
    {
        return $this->connectionModel->all();
    }

    /**
     * Get a single connection by ID
     * 
     * @param int $id Connection ID
     * @return array|null Connection data or null if not found
     */
    public function getById($id)
    {
        return $this->connectionModel->find($id);
    }

    /**
     * Get connection by user_id and target_user_id
     * 
     * @param int $userId User ID
     * @param int $targetUserId Target user ID
     * @return array|null Connection data or null if not found
     */
    public function getByUserAndTarget($userId, $targetUserId)
    {
        return $this->connectionModel->findByUserAndTarget($userId, $targetUserId);
    }

    /**
     * Get connection by user_id, target_user_id, and skill_id
     * Used to check for duplicate skill requests
     * 
     * @param int $userId User ID (student)
     * @param int $targetUserId Target user ID (mentor)
     * @param int $skillId Skill ID
     * @return array|null Connection data or null if not found
     */
    public function getByUserTargetAndSkill($userId, $targetUserId, $skillId)
    {
        $db = \App\Core\Database::getInstance();
        $stmt = $db->prepare("SELECT * FROM connections WHERE user_id = ? AND target_user_id = ? AND skill_id = ?");
        $stmt->execute([$userId, $targetUserId, $skillId]);
        return $stmt->fetch(\PDO::FETCH_ASSOC) ?: null;
    }

    /**
     * Get all connections by user_id, target_user_id, and skill_id with specific statuses
     * Used to check for duplicate requests (pending or accepted)
     * 
     * @param int $userId User ID (student)
     * @param int $targetUserId Target user ID (mentor)
     * @param int $skillId Skill ID
     * @param array $statuses Array of statuses to check (e.g., ['pending', 'accepted'])
     * @return array List of connections
     */
    public function getByUserTargetSkillAndStatuses($userId, $targetUserId, $skillId, $statuses = ['pending', 'accepted'])
    {
        $db = \App\Core\Database::getInstance();
        $placeholders = implode(',', array_fill(0, count($statuses), '?'));
        $stmt = $db->prepare("SELECT * FROM connections WHERE user_id = ? AND target_user_id = ? AND skill_id = ? AND status IN ($placeholders)");
        $stmt->execute(array_merge([$userId, $targetUserId, $skillId], $statuses));
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    /**
     * Count connections for a mentor's skill (accepted + pending)
     * Used for capacity checking
     * 
     * @param int $mentorId Mentor user ID (target_user_id)
     * @param int $skillId Skill ID
     * @return int Count of connections
     */
    public function countByMentorAndSkill($mentorId, $skillId)
    {
        $db = \App\Core\Database::getInstance();
        $stmt = $db->prepare("SELECT COUNT(*) as count FROM connections WHERE target_user_id = ? AND skill_id = ? AND status IN ('pending', 'accepted')");
        $stmt->execute([$mentorId, $skillId]);
        $result = $stmt->fetch(\PDO::FETCH_ASSOC);
        return (int)($result['count'] ?? 0);
    }

    /**
     * Get all connections where user is the initiator (user_id)
     * 
     * @param int $userId User ID
     * @return array List of connections
     */
    public function getByUserId($userId)
    {
        return $this->connectionModel->findByUserId($userId);
    }

    /**
     * Get all connections where user is the target (target_user_id)
     * 
     * @param int $targetUserId Target user ID
     * @return array List of connections
     */
    public function getByTargetUserId($targetUserId)
    {
        return $this->connectionModel->findByTargetUserId($targetUserId);
    }

    /**
     * Get all connections for a user (both as initiator and target)
     * 
     * @param int $userId User ID
     * @return array List of all connections for the user
     */
    public function getAllByUser($userId)
    {
        $asInitiator = $this->getByUserId($userId);
        $asTarget = $this->getByTargetUserId($userId);
        return array_merge($asInitiator, $asTarget);
    }

    /**
     * Get connections by status
     * 
     * @param string $status Connection status
     * @return array List of connections with the specified status
     */
    public function getByStatus($status)
    {
        return $this->connectionModel->findByStatus($status);
    }

    /**
     * Get pending connections for a user (where user is the target)
     * 
     * @param int $userId User ID
     * @param string|null $type Optional: filter by connection type (e.g., 'request')
     * @return array List of pending connection requests
     */
    public function getPendingRequests($userId, $type = null)
    {
        $connections = $this->getByTargetUserId($userId);
        return array_values(array_filter($connections, function($connection) use ($type) {
            $isPending = $connection['status'] === 'pending';
            if ($type !== null) {
                return $isPending && ($connection['type'] === $type || (!isset($connection['type']) && $type === 'request'));
            }
            return $isPending;
        }));
    }

    /**
     * Get accepted connections for a user
     * 
     * @param int $userId User ID
     * @param string|null $type Optional: filter by connection type (e.g., 'request')
     * @return array List of accepted connections
     */
    public function getAcceptedConnections($userId, $type = null)
    {
        $asInitiator = $this->getByUserId($userId);
        $asTarget = $this->getByTargetUserId($userId);
        $all = array_merge($asInitiator, $asTarget);
        return array_values(array_filter($all, function($connection) use ($type) {
            $isAccepted = $connection['status'] === 'accepted';
            if ($type !== null) {
                return $isAccepted && ($connection['type'] === $type || (!isset($connection['type']) && $type === 'request'));
            }
            return $isAccepted;
        }));
    }

    /**
     * Create a new connection
     * 
     * @param array $data Connection data (must include 'user_id' and 'target_user_id')
     * @return array Created connection data
     */
    public function create($data)
    {
        return $this->connectionModel->create($data);
    }

    /**
     * Update an existing connection
     * 
     * @param int $id Connection ID
     * @param array $data Updated connection data
     * @return array Updated connection data
     */
    public function update($id, $data)
    {
        return $this->connectionModel->update($id, $data);
    }

    /**
     * Delete a connection
     * 
     * @param int $id Connection ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->connectionModel->delete($id);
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
     * Attach user data to connection
     * 
     * @param array $connection Connection data
     * @return array Connection data with user information
     */
    public function attachUsers($connection)
    {
        // Attach initiator user data
        if (isset($connection['user_id'])) {
            $user = $this->getUserById($connection['user_id']);
            if ($user) {
                unset($user['password_hash']); // Remove password for security
                $connection['user'] = $user;
            } else {
                $connection['user'] = null;
            }
        }

        // Attach target user data
        if (isset($connection['target_user_id'])) {
            $targetUser = $this->getUserById($connection['target_user_id']);
            if ($targetUser) {
                unset($targetUser['password_hash']); // Remove password for security
                $connection['target_user'] = $targetUser;
            } else {
                $connection['target_user'] = null;
            }
        }

        return $connection;
    }

    /**
     * Attach user data to multiple connections
     * 
     * @param array $connectionsList Array of connection data
     * @return array Array of connections with user information
     */
    public function attachUsersToMany($connectionsList)
    {
        return array_map([$this, 'attachUsers'], $connectionsList);
    }
    /**
     * Get skill data by ID
     * 
     * @param int $skillId Skill ID
     * @return array|null Skill data or null if not found
     */
    public function getSkillById($skillId)
    {
        $db = \App\Core\Database::getInstance();
        $stmt = $db->prepare("SELECT * FROM skills WHERE id = ?");
        $stmt->execute([$skillId]);
        return $stmt->fetch(\PDO::FETCH_ASSOC) ?: null;
    }

    /**
     * Attach skill data to connection
     * 
     * @param array $connection Connection data
     * @return array Connection data with skill information
     */
    public function attachSkill($connection)
    {
        if (isset($connection['skill_id'])) {
            $skill = $this->getSkillById($connection['skill_id']);
            if ($skill) {
                $connection['skill'] = $skill;
            } else {
                $connection['skill'] = null;
            }
        }
        return $connection;
    }
}

