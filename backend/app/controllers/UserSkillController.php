<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\UserSkillService;
use App\Services\AuthService;

/**
 * UserSkill Controller
 * Handles HTTP requests related to user skills
 * Receives requests, calls service methods, and returns responses
 */
class UserSkillController extends Controller
{
    private $userSkillService;
    private $authService;

    /**
     * Constructor - Initialize the UserSkill and Auth services
     */
    public function __construct()
    {
        $this->userSkillService = new UserSkillService();
        $this->authService = new AuthService();
    }


    /**
     * Get all user skills
     * GET /api/user-skills
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        $userSkills = $this->userSkillService->getAll();
        Response::success('User skills retrieved successfully', $userSkills);
    }

    /**
     * Get a single user skill by ID
     * GET /api/user-skills/{id}
     * Note: If user skill not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id UserSkill ID
     */
    public function show($id)
    {
        $userSkill = $this->userSkillService->getById($id);
        Response::success('User skill retrieved successfully', $userSkill);
    }

    /**
     * Get all skills for a specific user
     * GET /api/user-skills/user/{userId}
     * 
     * @param int $userId User ID
     */
    public function getByUser($userId)
    {
        $userSkills = $this->userSkillService->getByUserId($userId);
        Response::success('User skills retrieved successfully', $userSkills);
    }

    /**
     * Get all users with a specific skill
     * GET /api/user-skills/skill/{skillId}
     * 
     * @param int $skillId Skill ID
     */
    public function getBySkill($skillId)
    {
        $userSkills = $this->userSkillService->getBySkillId($skillId);
        Response::success('User skills retrieved successfully', $userSkills);
    }

    /**
     * Create a new user skill
     * POST /api/user-skills
     * Requires: JWT token in Authorization header
     * Request body: { "user_id": 1, "skill_id": 1, "level": 3 }
     * Note: ValidationException will be thrown and handled automatically if validation fails
     */
    public function create()
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Create user skill using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $userSkill = $this->userSkillService->create($data, $currentUserId);
        
        // Return success response with created user skill
        Response::success('User skill created successfully', $userSkill, 201);
    }

    /**
     * Update an existing user skill
     * PUT /api/user-skills/{id}
     * Requires: JWT token in Authorization header
     * Request body: { "level": 4 }
     * Note: Exceptions are automatically handled by ExceptionHandler
     * 
     * @param int $id UserSkill ID
     */
    public function update($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update user skill using service
        // Exceptions will be automatically caught and handled
        $userSkill = $this->userSkillService->update($id, $data, $currentUserId);
        
        // Return success response with updated user skill
        Response::success('User skill updated successfully', $userSkill);
    }

    /**
     * Delete a user skill
     * DELETE /api/user-skills/{id}
     * Requires: JWT token in Authorization header
     * Note: UnauthorizedException will be thrown if user tries to delete another user's skill
     * 
     * @param int $id UserSkill ID
     */
    public function delete($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Delete user skill using service
        // If user skill not found or unauthorized, exceptions will be thrown and handled automatically
        $this->userSkillService->delete($id, $currentUserId);
        
        // Return success response
        Response::success('User skill deleted successfully');
    }

    /**
     * Update capacity for a mentor's skill
     * PUT /api/user-skills/{userId}/skill/{skillId}/capacity
     * Requires: JWT token in Authorization header
     * Request body: { "max_students": 20 } or { "max_students": null } for unlimited
     * 
     * @param int $userId Mentor user ID
     * @param int $skillId Skill ID
     */
    public function updateCapacity($userId, $skillId)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        if (!$currentUserId) {
            Response::error('Authentication required', 401);
            return;
        }
        
        // Get data from request body
        $data = $this->getRequestData();
        $maxStudents = isset($data['max_students']) ? $data['max_students'] : null;
        
        // Update capacity using service
        $userSkill = $this->userSkillService->updateCapacity($userId, $skillId, $maxStudents, $currentUserId);
        
        // Return success response
        Response::success('Capacity updated successfully', $userSkill);
    }

    /**
     * Get capacity statistics for a mentor's skill
     * GET /api/user-skills/{userId}/skill/{skillId}/capacity
     * 
     * @param int $userId Mentor user ID
     * @param int $skillId Skill ID
     */
    public function getCapacityStats($userId, $skillId)
    {
        // Get capacity stats using service
        $stats = $this->userSkillService->getCapacityStats($userId, $skillId);
        
        // Return success response
        Response::success('Capacity statistics retrieved successfully', $stats);
    }
}





