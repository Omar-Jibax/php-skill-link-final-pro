<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\ProjectSkillService;
use App\Services\AuthService;

/**
 * ProjectSkill Controller
 * Handles HTTP requests related to project skills
 * Receives requests, calls service methods, and returns responses
 */
class ProjectSkillController extends Controller
{
    private $projectSkillService;
    private $authService;

    /**
     * Constructor - Initialize the ProjectSkill and Auth services
     */
    public function __construct()
    {
        $this->projectSkillService = new ProjectSkillService();
        $this->authService = new AuthService();
    }


    /**
     * Get all project skills
     * GET /api/project-skills
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        $projectSkills = $this->projectSkillService->getAll();
        Response::success('Project skills retrieved successfully', $projectSkills);
    }

    /**
     * Get a single project skill by ID
     * GET /api/project-skills/{id}
     * Note: If project skill not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id Project skill ID
     */
    public function show($id)
    {
        $projectSkill = $this->projectSkillService->getById($id);
        Response::success('Project skill retrieved successfully', $projectSkill);
    }

    /**
     * Get all skills by project_id
     * GET /api/project-skills/project/{projectId}
     * 
     * @param int $projectId Project ID
     */
    public function getByProject($projectId)
    {
        $projectSkills = $this->projectSkillService->getByProjectId($projectId);
        Response::success('Project skills retrieved successfully', $projectSkills);
    }

    /**
     * Get all projects by skill_id
     * GET /api/project-skills/skill/{skillId}
     * 
     * @param int $skillId Skill ID
     */
    public function getBySkill($skillId)
    {
        $projectSkills = $this->projectSkillService->getBySkillId($skillId);
        Response::success('Project skills retrieved successfully', $projectSkills);
    }

    /**
     * Create a new project skill
     * POST /api/project-skills
     * Requires: JWT token in Authorization header
     * Request body: { "project_id": 1, "skill_id": 2 }
     * Note: Only project owners or admins can add skills
     */
    public function create()
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Create project skill using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $projectSkill = $this->projectSkillService->create($data, $currentUserId);
        
        // Return success response with created project skill
        Response::success('Skill added to project successfully', $projectSkill, 201);
    }

    /**
     * Delete a project skill
     * DELETE /api/project-skills/{id}
     * Requires: JWT token in Authorization header
     * Note: UnauthorizedException will be thrown if user is not authorized
     * 
     * @param int $id Project skill ID
     */
    public function delete($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Delete project skill using service
        // If project skill not found or unauthorized, exceptions will be thrown and handled automatically
        $this->projectSkillService->delete($id, $currentUserId);
        
        // Return success response
        Response::success('Skill removed from project successfully');
    }

    /**
     * Delete project skill by project_id and skill_id
     * DELETE /api/project-skills/project/{projectId}/skill/{skillId}
     * Requires: JWT token in Authorization header
     * 
     * @param int $projectId Project ID
     * @param int $skillId Skill ID
     */
    public function deleteByProjectAndSkill($projectId, $skillId)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Delete project skill using service
        $this->projectSkillService->deleteByProjectAndSkill($projectId, $skillId, $currentUserId);
        
        // Return success response
        Response::success('Skill removed from project successfully');
    }
}




