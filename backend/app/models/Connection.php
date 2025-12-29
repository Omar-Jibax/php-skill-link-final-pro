<?php

namespace App\Models;

use App\Core\Model;

/**
 * Connection Model
 * Handles all database operations for the connections table
 * This table stores user connections (friendships/mentorships)
 */
class Connection extends Model
{
    // Table name in database
    protected $table = 'connections';
    
    // Primary key column name
    protected $primaryKey = 'id';

    /**
     * Find connection by user_id and target_user_id
     * 
     * @param int $userId User ID
     * @param int $targetUserId Target user ID
     * @return array|null Returns connection data or null if not found
     */
    public function findByUserAndTarget($userId, $targetUserId)
    {
        $stmt = $this->db->prepare("SELECT * FROM {$this->table} WHERE user_id = ? AND target_user_id = ?");
        $stmt->execute([$userId, $targetUserId]);
        $result = $stmt->fetch(\PDO::FETCH_ASSOC);
        return $result ?: null;
    }

    /**
     * Find all connections by user_id (where user is the initiator)
     * 
     * @param int $userId User ID
     * @return array List of connections
     */
    public function findByUserId($userId)
    {
        return $this->where('user_id', $userId);
    }

    /**
     * Find all connections by target_user_id (where user is the target)
     * 
     * @param int $targetUserId Target user ID
     * @return array List of connections
     */
    public function findByTargetUserId($targetUserId)
    {
        return $this->where('target_user_id', $targetUserId);
    }

    /**
     * Find connections by status
     * 
     * @param string $status Connection status (pending, accepted, rejected, blocked)
     * @return array List of connections with the specified status
     */
    public function findByStatus($status)
    {
        return $this->where('status', $status);
    }
}

