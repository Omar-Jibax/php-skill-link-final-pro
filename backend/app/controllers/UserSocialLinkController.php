<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\UserSocialLinkService;
use App\Services\AuthService;

/**
 * UserSocialLink Controller
 * Handles HTTP requests related to user social links
 * Receives requests, calls service methods, and returns responses
 */
class UserSocialLinkController extends Controller
{
    private $userSocialLinkService;
    private $authService;

    /**
     * Constructor - Initialize the UserSocialLink and Auth services
     */
    public function __construct()
    {
        $this->userSocialLinkService = new UserSocialLinkService();
        $this->authService = new AuthService();
    }


    /**
     * Get all user social links
     * GET /api/user-social-links
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        $userSocialLinks = $this->userSocialLinkService->getAll();
        Response::success('User social links retrieved successfully', $userSocialLinks);
    }

    /**
     * Get a single user social link by ID
     * GET /api/user-social-links/{id}
     * Note: If user social link not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id UserSocialLink ID
     */
    public function show($id)
    {
        $userSocialLink = $this->userSocialLinkService->getById($id);
        Response::success('User social link retrieved successfully', $userSocialLink);
    }

    /**
     * Get all social links for a specific user
     * GET /api/user-social-links/user/{userId}
     * 
     * @param int $userId User ID
     */
    public function getByUser($userId)
    {
        $userSocialLinks = $this->userSocialLinkService->getByUserId($userId);
        Response::success('User social links retrieved successfully', $userSocialLinks);
    }

    /**
     * Get all users with a specific platform
     * GET /api/user-social-links/platform/{platform}
     * 
     * @param string $platform Platform name
     */
    public function getByPlatform($platform)
    {
        $userSocialLinks = $this->userSocialLinkService->getByPlatform($platform);
        Response::success('User social links retrieved successfully', $userSocialLinks);
    }

    /**
     * Create a new user social link
     * POST /api/user-social-links
     * Requires: JWT token in Authorization header
     * Request body: { "user_id": 1, "platform": "LinkedIn", "url": "https://linkedin.com/in/user" }
     * Note: ValidationException will be thrown and handled automatically if validation fails
     */
    public function create()
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Create user social link using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $userSocialLink = $this->userSocialLinkService->create($data, $currentUserId);
        
        // Return success response with created user social link
        Response::success('User social link created successfully', $userSocialLink, 201);
    }

    /**
     * Update an existing user social link
     * PUT /api/user-social-links/{id}
     * Requires: JWT token in Authorization header
     * Request body: { "url": "https://updated-url.com" }
     * Note: Exceptions are automatically handled by ExceptionHandler
     * 
     * @param int $id UserSocialLink ID
     */
    public function update($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update user social link using service
        // Exceptions will be automatically caught and handled
        $userSocialLink = $this->userSocialLinkService->update($id, $data, $currentUserId);
        
        // Return success response with updated user social link
        Response::success('User social link updated successfully', $userSocialLink);
    }

    /**
     * Delete a user social link
     * DELETE /api/user-social-links/{id}
     * Requires: JWT token in Authorization header
     * Note: UnauthorizedException will be thrown if user tries to delete another user's link
     * 
     * @param int $id UserSocialLink ID
     */
    public function delete($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Delete user social link using service
        // If user social link not found or unauthorized, exceptions will be thrown and handled automatically
        $this->userSocialLinkService->delete($id, $currentUserId);
        
        // Return success response
        Response::success('User social link deleted successfully');
    }
}





