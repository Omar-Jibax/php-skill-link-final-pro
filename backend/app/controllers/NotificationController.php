<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\NotificationService;
use App\Services\AuthService;

/**
 * Notification Controller
 * Handles HTTP requests related to notifications
 * Receives requests, calls service methods, and returns responses
 */
class NotificationController extends Controller
{
    private $notificationService;
    private $authService;

    /**
     * Constructor - Initialize the Notification and Auth services
     */
    public function __construct()
    {
        $this->notificationService = new NotificationService();
        $this->authService = new AuthService();
    }

    /**
     * Get all notifications
     * GET /api/notifications?limit=50&since=2024-01-01
     * Query parameters:
     *   - limit: Maximum number of notifications to return (optional)
     *   - since: Only return notifications created after this date (Y-m-d or Y-m-d H:i:s format, optional)
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        // Get query parameters
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : null;
        $since = isset($_GET['since']) ? $_GET['since'] : null;
        
        // Validate and format date if provided
        $sinceDate = null;
        if ($since) {
            // Try to parse the date
            $timestamp = strtotime($since);
            if ($timestamp !== false) {
                $sinceDate = date('Y-m-d H:i:s', $timestamp);
            }
        }
        
        $notifications = $this->notificationService->getAll($limit, $sinceDate);
        Response::success('Notifications retrieved successfully', $notifications);
    }

    /**
     * Get a single notification by ID
     * GET /api/notifications/{id}
     * Note: If notification not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id Notification ID
     */
    public function show($id)
    {
        $notification = $this->notificationService->getById($id);
        Response::success('Notification retrieved successfully', $notification);
    }

    /**
     * Get all notifications by user_id
     * GET /api/notifications/user/{userId}
     * 
     * @param int $userId User ID
     */
    public function getByUser($userId)
    {
        $notifications = $this->notificationService->getByUserId($userId);
        Response::success('Notifications retrieved successfully', $notifications);
    }

    /**
     * Get unread notifications by user_id
     * GET /api/notifications/user/{userId}/unread
     * 
     * @param int $userId User ID
     */
    public function getUnreadByUser($userId)
    {
        $notifications = $this->notificationService->getUnreadByUserId($userId);
        Response::success('Unread notifications retrieved successfully', $notifications);
    }

    /**
     * Get read notifications by user_id
     * GET /api/notifications/user/{userId}/read
     * 
     * @param int $userId User ID
     */
    public function getReadByUser($userId)
    {
        $notifications = $this->notificationService->getReadByUserId($userId);
        Response::success('Read notifications retrieved successfully', $notifications);
    }

    /**
     * Count unread notifications by user_id
     * GET /api/notifications/user/{userId}/unread-count
     * 
     * @param int $userId User ID
     */
    public function getUnreadCount($userId)
    {
        $count = $this->notificationService->countUnreadByUserId($userId);
        Response::success('Unread count retrieved successfully', ['count' => $count]);
    }

    /**
     * Get notifications by type
     * GET /api/notifications/type/{type}
     * 
     * @param string $type Notification type
     */
    public function getByType($type)
    {
        $notifications = $this->notificationService->getByType($type);
        Response::success('Notifications retrieved successfully', $notifications);
    }

    /**
     * Create a new notification
     * POST /api/notifications
     * Requires: JWT token in Authorization header
     * Request body: { "user_id": 1, "type": "message", "message": "You have a new message" }
     * Note: Admins can create notifications for any user
     */
    public function create()
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Create notification using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $notification = $this->notificationService->create($data, $currentUserId);
        
        // Return success response with created notification
        Response::success('Notification created successfully', $notification, 201);
    }

    /**
     * Update an existing notification
     * PUT /api/notifications/{id}
     * Requires: JWT token in Authorization header
     * Request body: { "message": "Updated message", "is_read": true }
     * Note: Only users can update their own notifications (or admins)
     * 
     * @param int $id Notification ID
     */
    public function update($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update notification using service
        // Exceptions will be automatically caught and handled
        $notification = $this->notificationService->update($id, $data, $currentUserId);
        
        // Return success response with updated notification
        Response::success('Notification updated successfully', $notification);
    }

    /**
     * Mark notification as read
     * PUT /api/notifications/{id}/read
     * Requires: JWT token in Authorization header
     * Note: Only users can mark their own notifications as read
     * 
     * @param int $id Notification ID
     */
    public function markAsRead($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Mark notification as read using service
        $notification = $this->notificationService->markAsRead($id, $currentUserId);
        
        // Return success response
        Response::success('Notification marked as read successfully', $notification);
    }

    /**
     * Mark all notifications as read for a user
     * PUT /api/notifications/user/{userId}/read-all
     * Requires: JWT token in Authorization header
     * Note: Only users can mark their own notifications as read
     * 
     * @param int $userId User ID
     */
    public function markAllAsRead($userId)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Mark all notifications as read using service
        $this->notificationService->markAllAsRead($userId, $currentUserId);
        
        // Return success response
        Response::success('All notifications marked as read successfully');
    }

    /**
     * Delete a notification
     * DELETE /api/notifications/{id}
     * Requires: JWT token in Authorization header
     * Note: Only users can delete their own notifications (or admins)
     * 
     * @param int $id Notification ID
     */
    public function delete($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Delete notification using service
        // If notification not found or unauthorized, exceptions will be thrown and handled automatically
        $this->notificationService->delete($id, $currentUserId);
        
        // Return success response
        Response::success('Notification deleted successfully');
    }

    /**
     * Create notifications for multiple users (bulk creation)
     * POST /api/notifications/bulk
     * Requires: JWT token in Authorization header (admin only)
     * Request body: { 
     *   "title": "Notification Title",
     *   "message": "Notification message",
     *   "type": "announcement",
     *   "link": "/optional/link",
     *   "user_ids": [1, 2, 3] // Optional: if not provided, sends to all users
     * }
     */
    public function createBulk()
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Extract user_ids if provided
        $userIds = isset($data['user_ids']) && is_array($data['user_ids']) ? $data['user_ids'] : null;
        
        // Remove user_ids from data (not needed for notification creation)
        unset($data['user_ids']);
        
        // Create bulk notifications using service
        $result = $this->notificationService->createBulk($data, $userIds, $currentUserId);
        
        // Return success response with created notifications
        Response::success('Notifications created successfully', $result, 201);
    }
}




