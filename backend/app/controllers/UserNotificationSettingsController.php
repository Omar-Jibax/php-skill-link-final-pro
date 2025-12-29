<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\UserNotificationSettingsService;
use App\Services\AuthService;

/**
 * UserNotificationSettings Controller
 * Handles HTTP requests related to user notification settings
 * Receives requests, calls service methods, and returns responses
 */
class UserNotificationSettingsController extends Controller
{
    private $userNotificationSettingsService;
    private $authService;

    /**
     * Constructor - Initialize the UserNotificationSettings and Auth services
     */
    public function __construct()
    {
        $this->userNotificationSettingsService = new UserNotificationSettingsService();
        $this->authService = new AuthService();
    }


    /**
     * Get all user notification settings
     * GET /api/user-notification-settings
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        $settingsList = $this->userNotificationSettingsService->getAll();
        Response::success('Notification settings retrieved successfully', $settingsList);
    }

    /**
     * Get a single notification settings by ID
     * GET /api/user-notification-settings/{id}
     * Note: If notification settings not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id Notification settings ID
     */
    public function show($id)
    {
        $settings = $this->userNotificationSettingsService->getById($id);
        Response::success('Notification settings retrieved successfully', $settings);
    }

    /**
     * Get notification settings by user_id
     * GET /api/user-notification-settings/user/{userId}
     * 
     * @param int $userId User ID
     */
    public function getByUser($userId)
    {
        $settings = $this->userNotificationSettingsService->getByUserId($userId);
        
        if (!$settings) {
            Response::notFound('Notification settings not found for this user');
            return;
        }
        
        Response::success('Notification settings retrieved successfully', $settings);
    }

    /**
     * Create notification settings for a user
     * POST /api/user-notification-settings
     * Requires: JWT token in Authorization header
     * Request body: { "user_id": 1, "new_messages": true, "weekly_summary": false, ... }
     * Note: ValidationException will be thrown if settings already exist for user
     */
    public function create()
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Create notification settings using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $settings = $this->userNotificationSettingsService->create($data, $currentUserId);
        
        // Return success response with created settings
        Response::success('Notification settings created successfully', $settings, 201);
    }

    /**
     * Create or update notification settings (upsert)
     * POST /api/user-notification-settings/upsert
     * Requires: JWT token in Authorization header
     * Request body: { "user_id": 1, "new_messages": true, ... }
     * Note: Creates if not exists, updates if exists
     */
    public function upsert()
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Create or update notification settings using service
        $settings = $this->userNotificationSettingsService->createOrUpdate($data, $currentUserId);
        
        // Return success response
        Response::success('Notification settings saved successfully', $settings);
    }

    /**
     * Update notification settings by ID
     * PUT /api/user-notification-settings/{id}
     * Requires: JWT token in Authorization header
     * Request body: { "new_messages": false, "weekly_summary": true, ... }
     * Note: Exceptions are automatically handled by ExceptionHandler
     * 
     * @param int $id Notification settings ID
     */
    public function update($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update notification settings using service
        // Exceptions will be automatically caught and handled
        $settings = $this->userNotificationSettingsService->update($id, $data, $currentUserId);
        
        // Return success response with updated settings
        Response::success('Notification settings updated successfully', $settings);
    }

    /**
     * Update notification settings by user_id
     * PUT /api/user-notification-settings/user/{userId}
     * Requires: JWT token in Authorization header
     * Request body: { "new_messages": false, "weekly_summary": true, ... }
     * 
     * @param int $userId User ID
     */
    public function updateByUser($userId)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update notification settings using service
        $settings = $this->userNotificationSettingsService->updateByUserId($userId, $data, $currentUserId);
        
        // Return success response with updated settings
        Response::success('Notification settings updated successfully', $settings);
    }

    /**
     * Delete notification settings
     * DELETE /api/user-notification-settings/{id}
     * Requires: JWT token in Authorization header
     * Note: UnauthorizedException will be thrown if user tries to delete another user's settings
     * 
     * @param int $id Notification settings ID
     */
    public function delete($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Delete notification settings using service
        // If notification settings not found or unauthorized, exceptions will be thrown and handled automatically
        $this->userNotificationSettingsService->delete($id, $currentUserId);
        
        // Return success response
        Response::success('Notification settings deleted successfully');
    }
}




