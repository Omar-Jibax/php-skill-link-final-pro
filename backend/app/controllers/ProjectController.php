<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\ProjectService;
use App\Services\AuthService;
use App\Services\ProjectSkillsProgressService;

/**
 * Project Controller
 * Handles HTTP requests related to projects
 * Receives requests, calls service methods, and returns responses
 */
class ProjectController extends Controller
{
    private $projectService;
    private $authService;

    /**
     * Constructor - Initialize the Project and Auth services
     */
    public function __construct()
    {
        $this->projectService = new ProjectService();
        $this->authService = new AuthService();
    }

    /**
     * Get all projects
     * GET /api/projects
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        $projects = $this->projectService->getAll();
        Response::success('Projects retrieved successfully', $projects);
    }

    /**
     * Get a single project by ID
     * GET /api/projects/{id}
     * 
     * This endpoint also tracks project access in the user's session.
     * Note: If project not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id Project ID
     */
    public function show($id)
    {
        // Get current user ID for access tracking
        $currentUserId = $this->getCurrentUserId();
        
        // Get project (will track access if user is authenticated)
        $project = $this->projectService->getById($id, $currentUserId);
        Response::success('Project retrieved successfully', $project);
    }

    /**
     * Get projects by owner_id
     * GET /api/projects/owner/{ownerId}
     * 
     * @param int $ownerId Owner user ID
     */
    public function getByOwner($ownerId)
    {
        $projects = $this->projectService->getByOwnerId($ownerId);
        Response::success('Projects retrieved successfully', $projects);
    }

    /**
     * Get projects by status
     * GET /api/projects/status/{status}
     * 
     * @param string $status Project status (ongoing, completed, cancelled)
     */
    public function getByStatus($status)
    {
        $projects = $this->projectService->getByStatus($status);
        Response::success('Projects retrieved successfully', $projects);
    }

    /**
     * Get project messages (stub - returns empty array for now)
     * GET /api/projects/{id}/messages
     * 
     * @param int $id Project ID
     */
    public function getMessages($id)
    {
        // TODO: Implement project messages functionality
        Response::success('Messages retrieved successfully', []);
    }

    /**
     * Create project message (stub - not implemented yet)
     * POST /api/projects/{id}/messages
     * 
     * @param int $id Project ID
     */
    public function createMessage($id)
    {
        // TODO: Implement project messages functionality
        Response::error('Project messages feature not yet implemented', 501);
    }

    /**
     * Get project files (stub - returns empty array for now)
     * GET /api/projects/{id}/files
     * 
     * @param int $id Project ID
     */
    public function getProjectFiles($id)
    {
        // TODO: Implement project files functionality
        Response::success('Files retrieved successfully', []);
    }

    /**
     * Upload project file (stub - not implemented yet)
     * POST /api/projects/{id}/files
     * 
     * @param int $id Project ID
     */
    public function uploadProjectFile($id)
    {
        // TODO: Implement project files functionality
        Response::error('Project files feature not yet implemented', 501);
    }

    /**
     * Delete project file (stub - not implemented yet)
     * DELETE /api/projects/{id}/files/{fileId}
     * 
     * @param int $id Project ID
     * @param int $fileId File ID
     */
    public function deleteProjectFile($id, $fileId)
    {
        // TODO: Implement project files functionality
        Response::error('Project files feature not yet implemented', 501);
    }

    /**
     * Get projects by visibility
     * GET /api/projects/visibility/{visibility}
     * 
     * @param string $visibility Project visibility (public, private, team)
     */
    public function getByVisibility($visibility)
    {
        $projects = $this->projectService->getByVisibility($visibility);
        Response::success('Projects retrieved successfully', $projects);
    }

    /**
     * Get public projects
     * GET /api/projects/public
     */
    public function getPublic()
    {
        $projects = $this->projectService->getPublicProjects();
        Response::success('Public projects retrieved successfully', $projects);
    }

    /**
     * Create a new project
     * POST /api/projects
     * Requires: JWT token in Authorization header
     * Request body: { "owner_id": 1, "title": "My Project", "summary": "...", ... }
     * Note: ValidationException will be thrown if validation fails
     */
    public function create()
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Create project using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $project = $this->projectService->create($data, $currentUserId);
        
        // Return success response with created project
        Response::success('Project created successfully', $project, 201);
    }

    /**
     * Update an existing project
     * PUT /api/projects/{id}
     * Requires: JWT token in Authorization header
     * Request body: { "title": "Updated Title", "status": "completed", ... }
     * Note: Exceptions are automatically handled by ExceptionHandler
     * 
     * @param int $id Project ID
     */
    public function update($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update project using service
        // Exceptions will be automatically caught and handled
        $project = $this->projectService->update($id, $data, $currentUserId);
        
        // Return success response with updated project
        Response::success('Project updated successfully', $project);
    }

    /**
     * Delete a project
     * DELETE /api/projects/{id}
     * Requires: JWT token in Authorization header
     * Note: UnauthorizedException will be thrown if user tries to delete another user's project
     * 
     * @param int $id Project ID
     */
    public function delete($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Delete project using service
        // If project not found or unauthorized, exceptions will be thrown and handled automatically
        $this->projectService->delete($id, $currentUserId);
        
        // Return success response
        Response::success('Project deleted successfully');
    }

    /**
     * Get skills progress for a project
     * GET /api/projects/{id}/skills-progress
     * Requires: JWT token in Authorization header
     * 
     * @param int $id Project ID
     */
    public function getSkillsProgress($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get skills progress using service
        $skillsProgressService = new ProjectSkillsProgressService();
        $progress = $skillsProgressService->getSkillsProgress($id, $currentUserId);
        
        // Return success response
        Response::success('Skills progress retrieved successfully', $progress);
    }
}




