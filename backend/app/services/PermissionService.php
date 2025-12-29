<?php

namespace App\Services;

use App\Models\ProjectMember;
use App\Models\Project;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\UnauthorizedException;
use App\Core\Exceptions\ForbiddenException;
use App\Core\Exceptions\ValidationException;

/**
 * Permission Service
 * Centralized service for handling project member permissions
 * Provides reusable permission checks for all controllers and services
 */
class PermissionService
{
    // Available permissions that can be granted to members
    const PERMISSION_CREATE_TASKS = 'can_create_tasks';
    const PERMISSION_EDIT_TASKS = 'can_edit_tasks';
    const PERMISSION_DELETE_TASKS = 'can_delete_tasks';
    const PERMISSION_ASSIGN_TASKS = 'can_assign_tasks';
    
    // Shortcut permission that grants all task permissions
    const PERMISSION_MANAGE_TASKS = 'can_manage_tasks';
    
    // List of all available permissions
    const ALL_PERMISSIONS = [
        self::PERMISSION_CREATE_TASKS,
        self::PERMISSION_EDIT_TASKS,
        self::PERMISSION_DELETE_TASKS,
        self::PERMISSION_ASSIGN_TASKS,
        self::PERMISSION_MANAGE_TASKS,
    ];
    
    // Task permissions that are granted when can_manage_tasks is true
    const TASK_PERMISSIONS = [
        self::PERMISSION_CREATE_TASKS,
        self::PERMISSION_EDIT_TASKS,
        self::PERMISSION_DELETE_TASKS,
        self::PERMISSION_ASSIGN_TASKS,
    ];

    private $projectMemberModel;
    private $projectModel;

    public function __construct()
    {
        $this->projectMemberModel = new ProjectMember();
        $this->projectModel = new Project();
    }

    /**
     * Check if a user is the owner of a project
     * Handles string/number type mismatches to ensure all owners can grant permissions
     * 
     * @param int $projectId Project ID
     * @param int $userId User ID
     * @return bool True if user is owner
     */
    public function isOwner($projectId, $userId)
    {
        if (!$projectId || !$userId) {
            return false;
        }
        
        $project = $this->projectModel->find($projectId);
        if (!$project || !isset($project['owner_id'])) {
            return false;
        }
        
        // Handle type mismatches (string vs int) to ensure all owners can grant permissions
        $ownerId = $project['owner_id'];
        
        // Try numeric comparison first (most reliable)
        if (is_numeric($ownerId) && is_numeric($userId)) {
            return (int)$ownerId === (int)$userId;
        }
        
        // Fallback to string comparison
        return (string)$ownerId === (string)$userId;
    }

    /**
     * Check if a user is a member of a project
     * 
     * @param int $projectId Project ID
     * @param int $userId User ID
     * @return bool True if user is a member
     */
    public function isMember($projectId, $userId)
    {
        $member = $this->projectMemberModel->findByProjectAndUser($projectId, $userId);
        return $member !== null;
    }

    /**
     * Get member record for a user in a project
     * 
     * @param int $projectId Project ID
     * @param int $userId User ID
     * @return array|null Member record or null
     */
    public function getMember($projectId, $userId)
    {
        return $this->projectMemberModel->findByProjectAndUser($projectId, $userId);
    }

    /**
     * Get all permissions for a member
     * 
     * @param int $projectId Project ID
     * @param int $userId User ID
     * @return array Permissions array with boolean values
     */
    public function getMemberPermissions($projectId, $userId)
    {
        // Owner has all permissions
        if ($this->isOwner($projectId, $userId)) {
            $permissions = [];
            foreach (self::ALL_PERMISSIONS as $permission) {
                $permissions[$permission] = true;
            }
            return $permissions;
        }

        // Get member record
        $member = $this->getMember($projectId, $userId);
        if (!$member) {
            // Not a member - return all false
            $permissions = [];
            foreach (self::ALL_PERMISSIONS as $permission) {
                $permissions[$permission] = false;
            }
            return $permissions;
        }

        // Parse permissions from JSON
        $storedPermissions = $this->parsePermissions($member['permissions'] ?? null);
        
        // Build full permissions array, defaulting to false
        $permissions = [];
        foreach (self::ALL_PERMISSIONS as $permission) {
            // Check if can_manage_tasks is true, which grants all task permissions
            if (in_array($permission, self::TASK_PERMISSIONS) && 
                isset($storedPermissions[self::PERMISSION_MANAGE_TASKS]) && 
                $storedPermissions[self::PERMISSION_MANAGE_TASKS] === true) {
                $permissions[$permission] = true;
            } else {
                $permissions[$permission] = $storedPermissions[$permission] ?? false;
            }
        }

        return $permissions;
    }

    /**
     * Check if a user has a specific permission for a project
     * 
     * @param int $projectId Project ID
     * @param int $userId User ID
     * @param string $permission Permission to check
     * @return bool True if user has permission
     */
    public function hasPermission($projectId, $userId, $permission)
    {
        // Validate permission name
        if (!in_array($permission, self::ALL_PERMISSIONS)) {
            return false;
        }

        // Owner always has all permissions
        if ($this->isOwner($projectId, $userId)) {
            return true;
        }

        // Get member permissions
        $permissions = $this->getMemberPermissions($projectId, $userId);
        return $permissions[$permission] ?? false;
    }

    /**
     * Check if user can create tasks
     * 
     * @param int $projectId Project ID
     * @param int $userId User ID
     * @return bool
     */
    public function canCreateTasks($projectId, $userId)
    {
        return $this->hasPermission($projectId, $userId, self::PERMISSION_CREATE_TASKS);
    }

    /**
     * Check if user can edit tasks
     * 
     * @param int $projectId Project ID
     * @param int $userId User ID
     * @return bool
     */
    public function canEditTasks($projectId, $userId)
    {
        return $this->hasPermission($projectId, $userId, self::PERMISSION_EDIT_TASKS);
    }

    /**
     * Check if user can delete tasks
     * 
     * @param int $projectId Project ID
     * @param int $userId User ID
     * @return bool
     */
    public function canDeleteTasks($projectId, $userId)
    {
        return $this->hasPermission($projectId, $userId, self::PERMISSION_DELETE_TASKS);
    }

    /**
     * Check if user can assign tasks
     * 
     * @param int $projectId Project ID
     * @param int $userId User ID
     * @return bool
     */
    public function canAssignTasks($projectId, $userId)
    {
        return $this->hasPermission($projectId, $userId, self::PERMISSION_ASSIGN_TASKS);
    }

    /**
     * Update permissions for a member
     * Only project owner can update permissions
     * This ensures ALL owners can grant permissions to members
     * 
     * @param int $projectId Project ID
     * @param int $targetUserId User ID whose permissions to update
     * @param array $permissions New permissions array
     * @param int $currentUserId Current user ID (must be owner)
     * @return array Updated permissions
     * @throws UnauthorizedException If current user is not owner
     * @throws NotFoundException If member not found
     */
    public function updatePermissions($projectId, $targetUserId, $permissions, $currentUserId)
    {
        // Verify current user is the project owner - ensures all owners can grant permissions
        if (!$currentUserId) {
            throw new ForbiddenException('You must be logged in to manage permissions');
        }
        
        if (!$this->isOwner($projectId, $currentUserId)) {
            // Get project info for better error message
            $project = $this->projectModel->find($projectId);
            $projectTitle = $project['title'] ?? 'this project';
            throw new ForbiddenException("Only the project owner can manage member permissions for {$projectTitle}. You must be the owner to grant permissions.");
        }

        // Cannot update owner's permissions
        if ($this->isOwner($projectId, $targetUserId)) {
            throw new ValidationException('Cannot modify owner permissions', [
                'user_id' => ['Cannot modify the project owner\'s permissions']
            ]);
        }

        // Get member record
        $member = $this->getMember($projectId, $targetUserId);
        if (!$member) {
            throw new NotFoundException('Member not found in this project');
        }

        // Validate and sanitize permissions
        $sanitizedPermissions = [];
        foreach (self::ALL_PERMISSIONS as $permission) {
            if (isset($permissions[$permission])) {
                $sanitizedPermissions[$permission] = (bool) $permissions[$permission];
            }
        }

        // Update member record with new permissions
        $this->projectMemberModel->update($member['id'], [
            'permissions' => json_encode($sanitizedPermissions)
        ]);

        return $sanitizedPermissions;
    }

    /**
     * Grant a specific permission to a member
     * 
     * @param int $projectId Project ID
     * @param int $targetUserId User ID
     * @param string $permission Permission to grant
     * @param int $currentUserId Current user ID (must be owner)
     * @return array Updated permissions
     */
    public function grantPermission($projectId, $targetUserId, $permission, $currentUserId)
    {
        $currentPermissions = $this->getMemberPermissions($projectId, $targetUserId);
        $currentPermissions[$permission] = true;
        return $this->updatePermissions($projectId, $targetUserId, $currentPermissions, $currentUserId);
    }

    /**
     * Revoke a specific permission from a member
     * 
     * @param int $projectId Project ID
     * @param int $targetUserId User ID
     * @param string $permission Permission to revoke
     * @param int $currentUserId Current user ID (must be owner)
     * @return array Updated permissions
     */
    public function revokePermission($projectId, $targetUserId, $permission, $currentUserId)
    {
        $currentPermissions = $this->getMemberPermissions($projectId, $targetUserId);
        $currentPermissions[$permission] = false;
        return $this->updatePermissions($projectId, $targetUserId, $currentPermissions, $currentUserId);
    }

    /**
     * Get list of available permissions with descriptions
     * 
     * @return array
     */
    public static function getAvailablePermissions()
    {
        return [
            self::PERMISSION_CREATE_TASKS => [
                'key' => self::PERMISSION_CREATE_TASKS,
                'label' => 'Create Tasks',
                'description' => 'Can create new tasks in the project'
            ],
            self::PERMISSION_EDIT_TASKS => [
                'key' => self::PERMISSION_EDIT_TASKS,
                'label' => 'Edit Tasks',
                'description' => 'Can edit existing tasks'
            ],
            self::PERMISSION_DELETE_TASKS => [
                'key' => self::PERMISSION_DELETE_TASKS,
                'label' => 'Delete Tasks',
                'description' => 'Can delete tasks from the project'
            ],
            self::PERMISSION_ASSIGN_TASKS => [
                'key' => self::PERMISSION_ASSIGN_TASKS,
                'label' => 'Assign Tasks',
                'description' => 'Can assign tasks to other members'
            ],
            self::PERMISSION_MANAGE_TASKS => [
                'key' => self::PERMISSION_MANAGE_TASKS,
                'label' => 'Manage All Tasks',
                'description' => 'Full access to create, edit, delete, and assign tasks'
            ],
        ];
    }

    /**
     * Parse permissions from database value
     * 
     * @param mixed $permissions Raw permissions value from database
     * @return array Parsed permissions array
     */
    private function parsePermissions($permissions)
    {
        if (empty($permissions)) {
            return [];
        }

        if (is_string($permissions)) {
            $decoded = json_decode($permissions, true);
            return is_array($decoded) ? $decoded : [];
        }

        if (is_array($permissions)) {
            return $permissions;
        }

        return [];
    }

    /**
     * Check if a user can update a specific task
     * This combines ownership, permission, and assignee checks
     * 
     * @param array $task Task data (must include project_id and optionally assignee_ids)
     * @param int $userId User ID
     * @param bool $statusOnly If true, only checking for status update (allowed for assignees)
     * @return bool
     */
    public function canUpdateTask($task, $userId, $statusOnly = false)
    {
        $projectId = $task['project_id'];

        // Owner can always update
        if ($this->isOwner($projectId, $userId)) {
            return true;
        }

        // Check if user has edit permission
        if ($this->canEditTasks($projectId, $userId)) {
            return true;
        }

        // For status-only updates, check if user is an assignee
        if ($statusOnly) {
            $assigneeIds = [];
            if (isset($task['assignee_ids'])) {
                if (is_string($task['assignee_ids'])) {
                    $assigneeIds = json_decode($task['assignee_ids'], true) ?: [];
                } elseif (is_array($task['assignee_ids'])) {
                    $assigneeIds = $task['assignee_ids'];
                }
            }
            return in_array($userId, $assigneeIds);
        }

        return false;
    }
}
