<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\UserPrivacySettingsService;
use App\Services\AuthService;

/**
 * UserPrivacySettings Controller
 * Handles HTTP requests related to user privacy settings
 * Receives requests, calls service methods, and returns responses
 */
class UserPrivacySettingsController extends Controller
{
    private $userPrivacySettingsService;
    private $authService;

    /**
     * Constructor - Initialize the UserPrivacySettings and Auth services
     */
    public function __construct()
    {
        $this->userPrivacySettingsService = new UserPrivacySettingsService();
        $this->authService = new AuthService();
    }


    /**
     * Get all user privacy settings
     * GET /api/user-privacy-settings
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        $settingsList = $this->userPrivacySettingsService->getAll();
        Response::success('Privacy settings retrieved successfully', $settingsList);
    }

    /**
     * Get a single privacy settings by ID
     * GET /api/user-privacy-settings/{id}
     * Note: If privacy settings not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id Privacy settings ID
     */
    public function show($id)
    {
        $settings = $this->userPrivacySettingsService->getById($id);
        Response::success('Privacy settings retrieved successfully', $settings);
    }

    /**
     * Get privacy settings by user_id
     * GET /api/user-privacy-settings/user/{userId}
     * 
     * @param int $userId User ID
     */
    public function getByUser($userId)
    {
        $settings = $this->userPrivacySettingsService->getByUserId($userId);
        
        if (!$settings) {
            Response::notFound('Privacy settings not found for this user');
            return;
        }
        
        Response::success('Privacy settings retrieved successfully', $settings);
    }

    /**
     * Create privacy settings for a user
     * POST /api/user-privacy-settings
     * Requires: JWT token in Authorization header
     * Request body: { "user_id": 1, "profile_visibility": "public", "find_by_email": true, ... }
     * Note: ValidationException will be thrown if settings already exist for user
     */
    public function create()
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Create privacy settings using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $settings = $this->userPrivacySettingsService->create($data, $currentUserId);
        
        // Return success response with created settings
        Response::success('Privacy settings created successfully', $settings, 201);
    }

    /**
     * Create or update privacy settings (upsert)
     * POST /api/user-privacy-settings/upsert
     * Requires: JWT token in Authorization header
     * Request body: { "user_id": 1, "profile_visibility": "private", ... }
     * Note: Creates if not exists, updates if exists
     */
    public function upsert()
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Create or update privacy settings using service
        $settings = $this->userPrivacySettingsService->createOrUpdate($data, $currentUserId);
        
        // Return success response
        Response::success('Privacy settings saved successfully', $settings);
    }

    /**
     * Update privacy settings by ID
     * PUT /api/user-privacy-settings/{id}
     * Requires: JWT token in Authorization header
     * Request body: { "profile_visibility": "private", "show_skills": false, ... }
     * Note: Exceptions are automatically handled by ExceptionHandler
     * 
     * @param int $id Privacy settings ID
     */
    public function update($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update privacy settings using service
        // Exceptions will be automatically caught and handled
        $settings = $this->userPrivacySettingsService->update($id, $data, $currentUserId);
        
        // Return success response with updated settings
        Response::success('Privacy settings updated successfully', $settings);
    }

    /**
     * Update privacy settings by user_id
     * PUT /api/user-privacy-settings/user/{userId}
     * Requires: JWT token in Authorization header
     * Request body: { "profile_visibility": "connections_only", "mentorship_availability": "available", ... }
     * 
     * @param int $userId User ID
     */
    public function updateByUser($userId)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update privacy settings using service
        $settings = $this->userPrivacySettingsService->updateByUserId($userId, $data, $currentUserId);
        
        // Return success response with updated settings
        Response::success('Privacy settings updated successfully', $settings);
    }

    /**
     * Delete privacy settings
     * DELETE /api/user-privacy-settings/{id}
     * Requires: JWT token in Authorization header
     * Note: UnauthorizedException will be thrown if user tries to delete another user's settings
     * 
     * @param int $id Privacy settings ID
     */
    public function delete($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Delete privacy settings using service
        // If privacy settings not found or unauthorized, exceptions will be thrown and handled automatically
        $this->userPrivacySettingsService->delete($id, $currentUserId);
        
        // Return success response
        Response::success('Privacy settings deleted successfully');
    }
}




