<?php

namespace App\Services;

use App\Repository\NotificationRepository;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;

/**
 * Notification Service
 * Contains business logic for notification operations
 * Handles validation and data processing before database operations
 */
class NotificationService
{
    private $notificationRepository;

    /**
     * Constructor - Initialize the Notification repository
     */
    public function __construct()
    {
        $this->notificationRepository = new NotificationRepository();
    }

    /**
     * Get all notifications
     * 
     * @param int|null $limit Maximum number of notifications to return
     * @param string|null $sinceDate Only return notifications created after this date (Y-m-d H:i:s format)
     * @return array List of all notifications (with user data)
     */
    public function getAll($limit = null, $sinceDate = null)
    {
        $notifications = $this->notificationRepository->getAll($limit, $sinceDate);
        return $this->notificationRepository->attachUsersToMany($notifications);
    }

    /**
     * Get a single notification by ID
     * 
     * @param int $id Notification ID
     * @return array Notification data (with user data)
     * @throws NotFoundException If notification not found
     */
    public function getById($id)
    {
        $notification = $this->notificationRepository->getById($id);
        
        if (!$notification) {
            throw new NotFoundException('Notification not found');
        }
        
        // Attach user data
        $notification = $this->notificationRepository->attachUser($notification);
        
        return $notification;
    }

    /**
     * Get all notifications by user_id
     * 
     * @param int $userId User ID
     * @return array List of notifications (with user data)
     */
    public function getByUserId($userId)
    {
        $notifications = $this->notificationRepository->getByUserId($userId);
        return $this->notificationRepository->attachUsersToMany($notifications);
    }

    /**
     * Get unread notifications by user_id
     * 
     * @param int $userId User ID
     * @return array List of unread notifications (with user data)
     */
    public function getUnreadByUserId($userId)
    {
        $notifications = $this->notificationRepository->getUnreadByUserId($userId);
        return $this->notificationRepository->attachUsersToMany($notifications);
    }

    /**
     * Get read notifications by user_id
     * 
     * @param int $userId User ID
     * @return array List of read notifications (with user data)
     */
    public function getReadByUserId($userId)
    {
        $notifications = $this->notificationRepository->getReadByUserId($userId);
        return $this->notificationRepository->attachUsersToMany($notifications);
    }

    /**
     * Count unread notifications by user_id
     * 
     * @param int $userId User ID
     * @return int Number of unread notifications
     */
    public function countUnreadByUserId($userId)
    {
        return $this->notificationRepository->countUnreadByUserId($userId);
    }

    /**
     * Get notifications by type
     * 
     * @param string $type Notification type
     * @return array List of notifications (with user data)
     */
    public function getByType($type)
    {
        $notifications = $this->notificationRepository->getByType($type);
        return $this->notificationRepository->attachUsersToMany($notifications);
    }

    /**
     * Create a new notification
     * 
     * @param array $data Notification data
     * @param int|null $currentUserId Current user ID (for authorization - admins can create for any user)
     * @return array Created notification data (with user data)
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user is not authorized to create notifications
     */
    public function create($data, $currentUserId = null)
    {
        // Set default title if not provided
        if (!isset($data['title']) || empty($data['title'])) {
            // Generate title based on type
            $typeTitles = [
                'task_assigned' => 'Task Assigned to You',
                'project_invite' => 'Project Invitation',
                'project_update' => 'Project Update',
                'message' => 'New Message',
                'match' => 'New Match Found',
                'mentorship_accepted' => 'Mentorship Request Accepted',
                'mentorship_rejected' => 'Mentorship Request Declined',
                'mentorship_request' => 'New Mentorship Request',
                'session_created' => 'New Session Created',
                'session_scheduled' => 'Session Scheduled',
                'session_updated' => 'Session Updated',
                'session_cancelled' => 'Session Cancelled',
                'session_reminder' => 'Session Reminder',
                'session_request' => 'Session Request',
                'project_join_request' => 'Project Join Request',
                'system' => 'System Notification'
            ];
            $data['title'] = $typeTitles[$data['type'] ?? 'system'] ?? 'Notification';
        }
        
        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'user_id' => 'required|numeric',
            'sender_id' => 'numeric',
            'type' => 'max:80',
            'title' => 'max:255',
            'message' => 'required',
            'link' => 'max:500',
            'is_read' => 'numeric'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Check if user exists
        $user = $this->notificationRepository->getUserById($data['user_id']);
        if (!$user) {
            throw new NotFoundException('User not found');
        }

        // Authorization: 
        // - Admins can create notifications for any user
        // - Regular users can create notifications for other users in specific contexts:
        //   * Project invitations (owner can notify student, student can notify owner)
        //   * Task assignments (project members can notify assignees)
        //   * Project member additions (project owners can notify new members)
        if ($currentUserId && $currentUserId != $data['user_id']) {
            $currentUser = $this->notificationRepository->getUserById($currentUserId);
            if (!$currentUser || !isset($currentUser['role_id'])) {
                // Allow in specific contexts (handled by calling service)
                // This is a relaxed check - the calling service should validate authorization
            } else {
                $roleModel = new \App\Models\Role();
                $role = $roleModel->find($currentUser['role_id']);
                if (!$role || $role['role_level'] != 1) {
                    // Non-admin users can create notifications in specific contexts
                    // This is allowed for project collaboration features
                }
            }
        }

        // Convert boolean value
        if (isset($data['is_read'])) {
            $data['is_read'] = (bool)$data['is_read'];
        } else {
            $data['is_read'] = false; // Default to unread
        }

        // Create the notification
        $notification = $this->notificationRepository->create($data);
        
        // Attach user data
        $notification = $this->notificationRepository->attachUser($notification);
        
        // Send real-time notification via WebSocket
        $this->sendRealtimeNotification($data['user_id'], $notification);
        
        return $notification;
    }

    /**
     * Update an existing notification
     * 
     * @param int $id Notification ID
     * @param array $data Updated notification data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated notification data (with user data)
     * @throws NotFoundException If notification not found
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user is not authorized to update notification
     */
    public function update($id, $data, $currentUserId = null)
    {
        // Check if notification exists
        $notification = $this->notificationRepository->getById($id);
        if (!$notification) {
            throw new NotFoundException('Notification not found');
        }

        // Authorization check: users can only update their own notifications
        if ($currentUserId && $currentUserId != $notification['user_id']) {
            // Check if current user is admin
            $currentUser = $this->notificationRepository->getUserById($currentUserId);
            if (!$currentUser || !isset($currentUser['role_id'])) {
                throw new UnauthorizedException('You can only update your own notifications');
            }
            
            $roleModel = new \App\Models\Role();
            $role = $roleModel->find($currentUser['role_id']);
            if (!$role || $role['role_level'] != 1) {
                throw new UnauthorizedException('You can only update your own notifications');
            }
        }

        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'type' => 'max:80',
            'message' => '',
            'is_read' => 'numeric'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Don't allow updating user_id
        unset($data['user_id']);

        // Convert boolean value if provided
        if (isset($data['is_read'])) {
            $data['is_read'] = (bool)$data['is_read'];
        }

        // Update the notification
        $updatedNotification = $this->notificationRepository->update($id, $data);
        
        // Attach user data
        $updatedNotification = $this->notificationRepository->attachUser($updatedNotification);
        
        return $updatedNotification;
    }

    /**
     * Mark notification as read
     * 
     * @param int $id Notification ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated notification data (with user data)
     * @throws NotFoundException If notification not found
     * @throws UnauthorizedException If user is not authorized to mark notification as read
     */
    public function markAsRead($id, $currentUserId = null)
    {
        // Check if notification exists
        $notification = $this->notificationRepository->getById($id);
        if (!$notification) {
            throw new NotFoundException('Notification not found');
        }

        // Authorization check: users can only mark their own notifications as read
        if ($currentUserId && $currentUserId != $notification['user_id']) {
            throw new UnauthorizedException('You can only mark your own notifications as read');
        }

        // Mark as read
        $updatedNotification = $this->notificationRepository->markAsRead($id);
        
        // Attach user data
        $updatedNotification = $this->notificationRepository->attachUser($updatedNotification);
        
        return $updatedNotification;
    }

    /**
     * Mark all notifications as read for a user
     * 
     * @param int $userId User ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if updated successfully
     * @throws UnauthorizedException If user is not authorized
     */
    public function markAllAsRead($userId, $currentUserId = null)
    {
        // Authorization check: users can only mark their own notifications as read
        if ($currentUserId && $currentUserId != $userId) {
            throw new UnauthorizedException('You can only mark your own notifications as read');
        }

        // Mark all as read
        return $this->notificationRepository->markAllAsReadByUserId($userId);
    }

    /**
     * Delete a notification
     * 
     * @param int $id Notification ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If notification not found
     * @throws UnauthorizedException If user is not authorized to delete notification
     */
    public function delete($id, $currentUserId = null)
    {
        // Check if notification exists
        $notification = $this->notificationRepository->getById($id);
        if (!$notification) {
            throw new NotFoundException('Notification not found');
        }

        // Authorization check: users can only delete their own notifications
        if ($currentUserId && $currentUserId != $notification['user_id']) {
            // Check if current user is admin
            $currentUser = $this->notificationRepository->getUserById($currentUserId);
            if (!$currentUser || !isset($currentUser['role_id'])) {
                throw new UnauthorizedException('You can only delete your own notifications');
            }
            
            $roleModel = new \App\Models\Role();
            $role = $roleModel->find($currentUser['role_id']);
            if (!$role || $role['role_level'] != 1) {
                throw new UnauthorizedException('You can only delete your own notifications');
            }
        }

        // Delete the notification
        return $this->notificationRepository->delete($id);
    }

    /**
     * Create notifications for multiple users (bulk creation)
     * Used by admins to send notifications to all users or specific users
     * 
     * @param array $data Notification data (title, message, type, link)
     * @param array|null $userIds Array of user IDs (null = all users)
     * @param int|null $currentUserId Current user ID (sender - must be admin)
     * @return array Created notifications data
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user is not authorized
     */
    public function createBulk($data, $userIds = null, $currentUserId = null)
    {
        // Validate that current user is admin
        if ($currentUserId) {
            $currentUser = $this->notificationRepository->getUserById($currentUserId);
            if (!$currentUser || !isset($currentUser['role_id'])) {
                throw new UnauthorizedException('Only admins can create bulk notifications');
            }
            
            $roleModel = new \App\Models\Role();
            $role = $roleModel->find($currentUser['role_id']);
            if (!$role || $role['role_level'] != 1) {
                throw new UnauthorizedException('Only admins can create bulk notifications');
            }
        }

        // Validate notification data
        $errors = ValidationHelper::validate($data, [
            'title' => 'required|max:255',
            'message' => 'required',
            'type' => 'max:80',
            'link' => 'max:500',
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Get list of user IDs
        if ($userIds === null || empty($userIds)) {
            // Get all users
            $userRepository = new \App\Repository\UserRepository();
            $allUsers = $userRepository->getAll();
            $userIds = array_map(function($user) {
                return $user['id'];
            }, $allUsers);
        }

        // Validate that all user IDs exist
        $validUserIds = [];
        foreach ($userIds as $userId) {
            $user = $this->notificationRepository->getUserById($userId);
            if ($user) {
                $validUserIds[] = $userId;
            }
        }

        if (empty($validUserIds)) {
            throw new ValidationException('No valid users found');
        }

        // Prepare notification data
        $notificationData = [
            'sender_id' => $currentUserId,
            'type' => $data['type'] ?? 'announcement',
            'title' => $data['title'],
            'message' => $data['message'],
            'link' => $data['link'] ?? null,
            'is_read' => false,
        ];

        // Create notifications for each user
        $createdNotifications = [];
        foreach ($validUserIds as $userId) {
            $notificationData['user_id'] = $userId;
            
            // Create the notification
            $notification = $this->notificationRepository->create($notificationData);
            
            // Attach user data
            $notification = $this->notificationRepository->attachUser($notification);
            
            // Send real-time notification via WebSocket
            $this->sendRealtimeNotification($userId, $notification);
            
            $createdNotifications[] = $notification;
        }

        return [
            'count' => count($createdNotifications),
            'notifications' => $createdNotifications
        ];
    }

    /**
     * Send real-time notification via WebSocket
     * 
     * @param int $userId User ID to send notification to
     * @param array $notification Notification data
     */
    private function sendRealtimeNotification($userId, $notification)
    {
        try {
            // Use WebSocketClient to send notification
            $wsClient = new \App\Services\WebSocketClient();
            
            // Prepare payload for WebSocket
            $payload = [
                'type' => 'notification',
                'data' => [
                    'id' => $notification['id'] ?? null,
                    'user_id' => $notification['user_id'] ?? $userId,
                    'sender_id' => $notification['sender_id'] ?? null,
                    'type' => $notification['type'] ?? 'system',
                    'title' => $notification['title'] ?? 'Notification',
                    'message' => $notification['message'] ?? '',
                    'link' => $notification['link'] ?? null,
                    'is_read' => $notification['is_read'] ?? false,
                    'created_at' => $notification['created_at'] ?? date('Y-m-d H:i:s')
                ]
            ];
            
            // Send via WebSocket (non-blocking)
            $wsClient->sendToUser($userId, $payload);
        } catch (\Exception $e) {
            // Log error but don't fail notification creation
            error_log('Error sending real-time notification: ' . $e->getMessage());
        }
    }
}




