<?php

namespace App\Repository;

use App\Models\Notification;
use App\Models\User;

/**
 * Notification Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to notifications
 */
class NotificationRepository
{
    private $notificationModel;

    /**
     * Constructor - Initialize the Notification model
     */
    public function __construct()
    {
        $this->notificationModel = new Notification();
    }

    /**
     * Get all notifications from database
     * 
     * @param int|null $limit Maximum number of notifications to return
     * @param string|null $sinceDate Only return notifications created after this date (Y-m-d H:i:s format)
     * @return array List of all notifications
     */
    public function getAll($limit = null, $sinceDate = null)
    {
        $table = $this->notificationModel->getTable();
        // Access database through Database singleton
        $db = \App\Core\Database::getInstance();
        
        $sql = "SELECT * FROM `{$table}`";
        $params = [];
        
        // Add date filter if provided
        if ($sinceDate) {
            $sql .= " WHERE created_at >= ?";
            $params[] = $sinceDate;
        }
        
        // Always order by created_at DESC (newest first)
        $sql .= " ORDER BY created_at DESC";
        
        // Add limit if provided
        // Note: LIMIT must be an integer literal in MySQL/MariaDB, not a bound parameter
        // So we sanitize it and include it directly in the SQL
        if ($limit !== null && $limit > 0) {
            $limit = (int)$limit; // Ensure it's an integer
            $sql .= " LIMIT " . $limit; // Directly include in SQL (safe because we cast to int)
        }
        
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    /**
     * Get a single notification by ID
     * 
     * @param int $id Notification ID
     * @return array|null Notification data or null if not found
     */
    public function getById($id)
    {
        return $this->notificationModel->find($id);
    }

    /**
     * Get all notifications by user_id
     * 
     * @param int $userId User ID
     * @return array List of notifications
     */
    public function getByUserId($userId)
    {
        return $this->notificationModel->findByUserId($userId);
    }

    /**
     * Get notifications by type
     * 
     * @param string $type Notification type
     * @return array List of notifications
     */
    public function getByType($type)
    {
        return $this->notificationModel->findByType($type);
    }

    /**
     * Get unread notifications by user_id
     * 
     * @param int $userId User ID
     * @return array List of unread notifications
     */
    public function getUnreadByUserId($userId)
    {
        return $this->notificationModel->findUnreadByUserId($userId);
    }

    /**
     * Get read notifications by user_id
     * 
     * @param int $userId User ID
     * @return array List of read notifications
     */
    public function getReadByUserId($userId)
    {
        return $this->notificationModel->findReadByUserId($userId);
    }

    /**
     * Count unread notifications by user_id
     * 
     * @param int $userId User ID
     * @return int Number of unread notifications
     */
    public function countUnreadByUserId($userId)
    {
        return $this->notificationModel->countUnreadByUserId($userId);
    }

    /**
     * Create a new notification
     * 
     * @param array $data Notification data (must include 'user_id' and 'message')
     * @return array Created notification data
     */
    public function create($data)
    {
        return $this->notificationModel->create($data);
    }

    /**
     * Update an existing notification
     * 
     * @param int $id Notification ID
     * @param array $data Updated notification data
     * @return array Updated notification data
     */
    public function update($id, $data)
    {
        return $this->notificationModel->update($id, $data);
    }

    /**
     * Mark notification as read
     * 
     * @param int $id Notification ID
     * @return array Updated notification data
     */
    public function markAsRead($id)
    {
        return $this->notificationModel->update($id, ['is_read' => true]);
    }

    /**
     * Mark all notifications as read for a user
     * 
     * @param int $userId User ID
     * @return bool True if updated successfully
     */
    public function markAllAsReadByUserId($userId)
    {
        return $this->notificationModel->markAllAsReadByUserId($userId);
    }

    /**
     * Delete a notification
     * 
     * @param int $id Notification ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->notificationModel->delete($id);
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
     * Attach user data to notification
     * 
     * @param array $notification Notification data
     * @return array Notification data with user information
     */
    public function attachUser($notification)
    {
        // Attach user data
        if (isset($notification['user_id'])) {
            $user = $this->getUserById($notification['user_id']);
            if ($user) {
                unset($user['password_hash']); // Remove password for security
                $notification['user'] = $user;
            } else {
                $notification['user'] = null;
            }
        }

        return $notification;
    }

    /**
     * Attach user data to multiple notifications
     * 
     * @param array $notificationsList Array of notification data
     * @return array Array of notifications with user information
     */
    public function attachUsersToMany($notificationsList)
    {
        return array_map([$this, 'attachUser'], $notificationsList);
    }
}




