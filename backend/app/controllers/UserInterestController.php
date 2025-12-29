<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\UserInterestService;
use App\Services\AuthService;

/**
 * UserInterest Controller
 * Handles HTTP requests related to user interests
 * Receives requests, calls service methods, and returns responses
 */
class UserInterestController extends Controller
{
    private $userInterestService;
    private $authService;

    /**
     * Constructor - Initialize the UserInterest and Auth services
     */
    public function __construct()
    {
        $this->userInterestService = new UserInterestService();
        $this->authService = new AuthService();
    }


    /**
     * Get all user interests
     * GET /api/user-interests
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        $userInterests = $this->userInterestService->getAll();
        Response::success('User interests retrieved successfully', $userInterests);
    }

    /**
     * Get a single user interest by ID
     * GET /api/user-interests/{id}
     * Note: If user interest not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id UserInterest ID
     */
    public function show($id)
    {
        $userInterest = $this->userInterestService->getById($id);
        Response::success('User interest retrieved successfully', $userInterest);
    }

    /**
     * Get all interests for a specific user
     * GET /api/user-interests/user/{userId}
     * 
     * @param int $userId User ID
     */
    public function getByUser($userId)
    {
        $userInterests = $this->userInterestService->getByUserId($userId);
        Response::success('User interests retrieved successfully', $userInterests);
    }

    /**
     * Get all users interested in a specific skill
     * GET /api/user-interests/skill/{skillId}
     * 
     * @param int $skillId Skill ID
     */
    public function getBySkill($skillId)
    {
        $userInterests = $this->userInterestService->getBySkillId($skillId);
        Response::success('User interests retrieved successfully', $userInterests);
    }

    /**
     * Create a new user interest
     * POST /api/user-interests
     * Requires: JWT token in Authorization header
     * Request body: { "user_id": 1, "skill_id": 1, "interest_level": 4 }
     * Note: ValidationException will be thrown and handled automatically if validation fails
     */
    public function create()
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Create user interest using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $userInterest = $this->userInterestService->create($data, $currentUserId);
        
        // Return success response with created user interest
        Response::success('User interest created successfully', $userInterest, 201);
    }

    /**
     * Update an existing user interest
     * PUT /api/user-interests/{id}
     * Requires: JWT token in Authorization header
     * Request body: { "interest_level": 5 }
     * Note: Exceptions are automatically handled by ExceptionHandler
     * 
     * @param int $id UserInterest ID
     */
    public function update($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update user interest using service
        // Exceptions will be automatically caught and handled
        $userInterest = $this->userInterestService->update($id, $data, $currentUserId);
        
        // Return success response with updated user interest
        Response::success('User interest updated successfully', $userInterest);
    }

    /**
     * Delete a user interest
     * DELETE /api/user-interests/{id}
     * Requires: JWT token in Authorization header
     * Note: UnauthorizedException will be thrown if user tries to delete another user's interest
     * 
     * @param int $id UserInterest ID
     */
    public function delete($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Delete user interest using service
        // If user interest not found or unauthorized, exceptions will be thrown and handled automatically
        $this->userInterestService->delete($id, $currentUserId);
        
        // Return success response
        Response::success('User interest deleted successfully');
    }
}





