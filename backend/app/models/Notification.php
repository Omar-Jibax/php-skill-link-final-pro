<?php

namespace App\Models;

use App\Core\Model;

/**
 * Notification Model
 * Handles all database operations for the notifications table
 * This table stores real-time notifications/alerts for users
 */
class Notification extends Model
{
    // Table name in database
    protected $table = 'notifications';
    
    // Primary key column name
    protected $primaryKey = 'id';

    /**
     * Find all notifications by user_id
     * 
     * @param int $userId User ID
     * @return array List of notifications
     */
    public function findByUserId($userId)
    {
        return $this->where('user_id', $userId);
    }

    /**
     * Find notifications by type
     * 
     * @param string $type Notification type
     * @return array List of notifications
     */
    public function findByType($type)
    {
        return $this->where('type', $type);
    }

    /**
     * Find unread notifications by user_id
     * 
     * @param int $userId User ID
     * @return array List of unread notifications
     */
    public function findUnreadByUserId($userId)
    {
        $stmt = $this->db->prepare("SELECT * FROM `{$this->table}` WHERE user_id = ? AND is_read = 0 ORDER BY created_at DESC");
        $stmt->execute([$userId]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    /**
     * Find read notifications by user_id
     * 
     * @param int $userId User ID
     * @return array List of read notifications
     */
    public function findReadByUserId($userId)
    {
        $stmt = $this->db->prepare("SELECT * FROM `{$this->table}` WHERE user_id = ? AND is_read = 1 ORDER BY created_at DESC");
        $stmt->execute([$userId]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    /**
     * Count unread notifications by user_id
     * 
     * @param int $userId User ID
     * @return int Number of unread notifications
     */
    public function countUnreadByUserId($userId)
    {
        $stmt = $this->db->prepare("SELECT COUNT(*) FROM `{$this->table}` WHERE user_id = ? AND is_read = 0");
        $stmt->execute([$userId]);
        return (int)$stmt->fetchColumn();
    }

    /**
     * Mark all notifications as read for a user
     * 
     * @param int $userId User ID
     * @return bool True if updated successfully
     */
    public function markAllAsReadByUserId($userId)
    {
        $stmt = $this->db->prepare("UPDATE `{$this->table}` SET is_read = 1 WHERE user_id = ? AND is_read = 0");
        return $stmt->execute([$userId]);
    }
}




