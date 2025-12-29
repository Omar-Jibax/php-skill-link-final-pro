<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\ProjectMemberService;
use App\Services\PermissionService;
use App\Services\AuthService;

/**
 * ProjectMember Controller
 * Handles HTTP requests related to project members
 * Receives requests, calls service methods, and returns responses
 */
class ProjectMemberController extends Controller
{
    private $projectMemberService;
    private $permissionService;
    private $authService;

    /**
     * Constructor - Initialize the ProjectMember and Auth services
     */
    public function __construct()
    {
        $this->projectMemberService = new ProjectMemberService();
        $this->permissionService = new PermissionService();
        $this->authService = new AuthService();
    }


    /**
     * Get all project members
     * GET /api/project-members
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        $projectMembers = $this->projectMemberService->getAll();
        Response::success('Project members retrieved successfully', $projectMembers);
    }

    /**
     * Get a single project member by ID
     * GET /api/project-members/{id}
     * Note: If project member not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id Project member ID
     */
    public function show($id)
    {
        $projectMember = $this->projectMemberService->getById($id);
        Response::success('Project member retrieved successfully', $projectMember);
    }

    /**
     * Get all members by project_id
     * GET /api/project-members/project/{projectId}
     * 
     * @param int $projectId Project ID
     */
    public function getByProject($projectId)
    {
        $projectMembers = $this->projectMemberService->getByProjectId($projectId);
        Response::success('Project members retrieved successfully', $projectMembers);
    }

    /**
     * Get all projects by user_id (where user is a member)
     * GET /api/project-members/user/{userId}
     * 
     * @param int $userId User ID
     */
    public function getByUser($userId)
    {
        $projectMembers = $this->projectMemberService->getByUserId($userId);
        Response::success('Project memberships retrieved successfully', $projectMembers);
    }

    /**
     * Get members by role
     * GET /api/project-members/role/{role}
     * 
     * @param string $role Member role (Owner, Leader, Member, Collaborator)
     */
    public function getByRole($role)
    {
        $projectMembers = $this->projectMemberService->getByRole($role);
        Response::success('Project members retrieved successfully', $projectMembers);
    }

    /**
     * Get members by project_id and role
     * GET /api/project-members/project/{projectId}/role/{role}
     * 
     * @param int $projectId Project ID
     * @param string $role Member role
     */
    public function getByProjectAndRole($projectId, $role)
    {
        $projectMembers = $this->projectMemberService->getByProjectIdAndRole($projectId, $role);
        Response::success('Project members retrieved successfully', $projectMembers);
    }

    /**
     * Create a new project member
     * POST /api/project-members
     * Requires: JWT token in Authorization header
     * Request body: { "project_id": 1, "user_id": 2, "role": "Member" }
     * Note: ValidationException will be thrown if user is already a member
     */
    public function create()
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Create project member using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $projectMember = $this->projectMemberService->create($data, $currentUserId);
        
        // Return success response with created project member
        Response::success('Project member added successfully', $projectMember, 201);
    }

    /**
     * Update an existing project member
     * PUT /api/project-members/{id}
     * Requires: JWT token in Authorization header
     * Request body: { "role": "Leader" }
     * Note: Exceptions are automatically handled by ExceptionHandler
     * 
     * @param int $id Project member ID
     */
    public function update($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update project member using service
        // Exceptions will be automatically caught and handled
        $projectMember = $this->projectMemberService->update($id, $data, $currentUserId);
        
        // Return success response with updated project member
        Response::success('Project member updated successfully', $projectMember);
    }

    /**
     * Delete a project member
     * DELETE /api/project-members/{id}
     * Requires: JWT token in Authorization header
     * Note: UnauthorizedException will be thrown if user is not authorized
     * 
     * @param int $id Project member ID
     */
    public function delete($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Delete project member using service
        // If project member not found or unauthorized, exceptions will be thrown and handled automatically
        $this->projectMemberService->delete($id, $currentUserId);
        
        // Return success response
        Response::success('Project member removed successfully');
    }

    /**
     * Get permissions for a specific project member
     * GET /api/project-members/{id}/permissions
     * 
     * @param int $id Project member ID
     */
    public function getPermissions($id)
    {
        // Get the project member
        $projectMember = $this->projectMemberService->getById($id);
        
        // Get permissions using permission service
        $permissions = $this->permissionService->getMemberPermissions(
            $projectMember['project_id'],
            $projectMember['user_id']
        );
        
        Response::success('Permissions retrieved successfully', [
            'member_id' => $id,
            'user_id' => $projectMember['user_id'],
            'project_id' => $projectMember['project_id'],
            'permissions' => $permissions
        ]);
    }

    /**
     * Update permissions for a specific project member
     * PUT /api/project-members/{id}/permissions
     * Requires: JWT token in Authorization header (must be project owner)
     * Request body: { "permissions": { "can_create_tasks": true, "can_edit_tasks": false } }
     * 
     * @param int $id Project member ID
     */
    public function updatePermissions($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get the project member
        $projectMember = $this->projectMemberService->getById($id);
        
        // Get data from request body
        $data = $this->getRequestData();
        $permissions = $data['permissions'] ?? [];
        
        // Update permissions using permission service
        // This will verify the current user is the project owner
        $updatedPermissions = $this->permissionService->updatePermissions(
            $projectMember['project_id'],
            $projectMember['user_id'],
            $permissions,
            $currentUserId
        );
        
        // Create notification for the member about permission change
        $this->createPermissionChangeNotification($projectMember, $updatedPermissions, $currentUserId);
        
        Response::success('Permissions updated successfully', [
            'member_id' => $id,
            'user_id' => $projectMember['user_id'],
            'project_id' => $projectMember['project_id'],
            'permissions' => $updatedPermissions
        ]);
    }

    /**
     * Get list of available permissions
     * GET /api/project-members/available-permissions
     */
    public function getAvailablePermissions()
    {
        $permissions = PermissionService::getAvailablePermissions();
        Response::success('Available permissions retrieved successfully', $permissions);
    }

    /**
     * Get permissions for a user in a specific project
     * GET /api/projects/{projectId}/user-permissions
     * 
     * @param int $projectId Project ID
     */
    public function getUserPermissionsForProject($projectId)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        if (!$currentUserId) {
            Response::error('Unauthorized', 401);
            return;
        }
        
        // Get permissions for this user in this project
        $permissions = $this->permissionService->getMemberPermissions($projectId, $currentUserId);
        $isOwner = $this->permissionService->isOwner($projectId, $currentUserId);
        $isMember = $this->permissionService->isMember($projectId, $currentUserId);
        
        Response::success('User permissions retrieved successfully', [
            'project_id' => (int) $projectId,
            'user_id' => $currentUserId,
            'is_owner' => $isOwner,
            'is_member' => $isOwner || $isMember,
            'permissions' => $permissions
        ]);
    }

    /**
     * Create notification when permissions are changed
     * 
     * @param array $projectMember Project member data
     * @param array $permissions Updated permissions
     * @param int $currentUserId User who made the change
     */
    private function createPermissionChangeNotification($projectMember, $permissions, $currentUserId)
    {
        try {
            $notificationService = new \App\Services\NotificationService();
            
            // Get granted permissions
            $grantedPermissions = [];
            $availablePermissions = PermissionService::getAvailablePermissions();
            foreach ($permissions as $key => $value) {
                if ($value === true && isset($availablePermissions[$key])) {
                    $grantedPermissions[] = $availablePermissions[$key]['label'];
                }
            }
            
            $message = empty($grantedPermissions)
                ? 'Your permissions have been updated for this project.'
                : 'You have been granted the following permissions: ' . implode(', ', $grantedPermissions);
            
            $notificationService->create([
                'user_id' => $projectMember['user_id'],
                'type' => 'permission_updated',
                'title' => 'Permissions Updated',
                'message' => $message
            ], $currentUserId);
        } catch (\Exception $e) {
            // Log error but don't fail the request
            error_log('Error creating permission notification: ' . $e->getMessage());
        }
    }
}
