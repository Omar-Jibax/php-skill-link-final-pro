<?php

namespace App\Services;

use App\Repository\ProjectMemberRepository;
use App\Services\NotificationService;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;

/**
 * ProjectMember Service
 * Contains business logic for project member operations
 * Handles validation and data processing before database operations
 */
class ProjectMemberService
{
    private $projectMemberRepository;

    /**
     * Constructor - Initialize the ProjectMember repository
     */
    public function __construct()
    {
        $this->projectMemberRepository = new ProjectMemberRepository();
    }

    /**
     * Get all project members
     * 
     * @return array List of all project members (with project and user data)
     */
    public function getAll()
    {
        $projectMembers = $this->projectMemberRepository->getAll();
        return $this->projectMemberRepository->attachProjectsAndUsersToMany($projectMembers);
    }

    /**
     * Get a single project member by ID
     * 
     * @param int $id Project member ID
     * @return array Project member data (with project and user data)
     * @throws NotFoundException If project member not found
     */
    public function getById($id)
    {
        $projectMember = $this->projectMemberRepository->getById($id);
        
        if (!$projectMember) {
            throw new NotFoundException('Project member not found');
        }
        
        // Attach project and user data
        $projectMember = $this->projectMemberRepository->attachProjectAndUser($projectMember);
        
        return $projectMember;
    }

    /**
     * Get all members by project_id (including project owner)
     * 
     * @param int $projectId Project ID
     * @return array List of project members (with project and user data), including owner
     */
    public function getByProjectId($projectId)
    {
        // Get project to include owner
        $project = $this->projectMemberRepository->getProjectById($projectId);
        
        // Get regular project members
        $projectMembers = $this->projectMemberRepository->getByProjectId($projectId);
        $projectMembers = $this->projectMemberRepository->attachProjectsAndUsersToMany($projectMembers);
        
        // Add project owner if project exists and has owner
        if ($project && isset($project['owner_id'])) {
            $ownerId = $project['owner_id'];
            
            // Check if owner is already in members list
            $ownerInMembers = false;
            foreach ($projectMembers as $member) {
                $memberUserId = $member['user_id'] ?? $member['user']['id'] ?? null;
                if ($memberUserId == $ownerId) {
                    $ownerInMembers = true;
                    break;
                }
            }
            
            // If owner is not in members list, add them
            if (!$ownerInMembers) {
                $owner = $this->projectMemberRepository->getUserById($ownerId);
                if ($owner) {
                    unset($owner['password_hash']); // Remove password for security
                    $projectMembers[] = [
                        'id' => 'owner_' . $ownerId,
                        'project_id' => $projectId,
                        'user_id' => $ownerId,
                        'user' => $owner,
                        'role' => 'Owner',
                        'joined_at' => $project['created_at'] ?? null
                    ];
                }
            }
        }
        
        return $projectMembers;
    }

    /**
     * Get all projects by user_id (where user is a member)
     * 
     * @param int $userId User ID
     * @return array List of project memberships (with project and user data)
     */
    public function getByUserId($userId)
    {
        $projectMembers = $this->projectMemberRepository->getByUserId($userId);
        return $this->projectMemberRepository->attachProjectsAndUsersToMany($projectMembers);
    }

    /**
     * Get members by role
     * 
     * @param string $role Member role
     * @return array List of project members (with project and user data)
     */
    public function getByRole($role)
    {
        // Validate role enum - Only allow 'owner' or 'member'
        $normalizedRole = strtolower($role);
        if (!in_array($normalizedRole, ['owner', 'member'])) {
            throw new ValidationException('Invalid role value', [
                'role' => ['Role must be: owner or member']
            ]);
        }

        $projectMembers = $this->projectMemberRepository->getByRole($role);
        return $this->projectMemberRepository->attachProjectsAndUsersToMany($projectMembers);
    }

    /**
     * Get members by project_id and role
     * 
     * @param int $projectId Project ID
     * @param string $role Member role
     * @return array List of project members (with project and user data)
     */
    public function getByProjectIdAndRole($projectId, $role)
    {
        // Validate role enum - Only allow 'owner' or 'member'
        $normalizedRole = strtolower($role);
        if (!in_array($normalizedRole, ['owner', 'member'])) {
            throw new ValidationException('Invalid role value', [
                'role' => ['Role must be: owner or member']
            ]);
        }

        $projectMembers = $this->projectMemberRepository->getByProjectIdAndRole($projectId, $role);
        return $this->projectMemberRepository->attachProjectsAndUsersToMany($projectMembers);
    }

    /**
     * Create a new project member
     * 
     * @param array $data Project member data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Created project member data (with project and user data)
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user is not authorized to add members
     */
    public function create($data, $currentUserId = null)
    {
        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'project_id' => 'required|numeric',
            'user_id' => 'required|numeric',
            'role' => 'max:20'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate role enum if provided
        if (isset($data['role'])) {
            // Only allow 'owner' or 'member' roles (case-insensitive)
            $normalizedRole = strtolower($data['role']);
            if (!in_array($normalizedRole, ['owner', 'member'])) {
                throw new ValidationException('Invalid role value', [
                    'role' => ['Role must be: owner or member']
                ]);
            }
            // Normalize role to lowercase
            $data['role'] = $normalizedRole;
        }

        // Check if project exists
        $project = $this->projectMemberRepository->getProjectById($data['project_id']);
        if (!$project) {
            throw new NotFoundException('Project not found');
        }

        // Check if user exists
        $user = $this->projectMemberRepository->getUserById($data['user_id']);
        if (!$user) {
            throw new NotFoundException('User not found');
        }

        // Authorization check: only project owner or admin can add members
        if ($currentUserId) {
            $isOwner = $currentUserId == $project['owner_id'];
            
            if (!$isOwner) {
                // Check if current user is admin
                $currentUser = $this->projectMemberRepository->getUserById($currentUserId);
                if (!$currentUser || !isset($currentUser['role_id'])) {
                    throw new UnauthorizedException('Only project owners or admins can add members');
                }
                
                $roleModel = new \App\Models\Role();
                $role = $roleModel->find($currentUser['role_id']);
                if (!$role || $role['role_level'] != 1) {
                    throw new UnauthorizedException('Only project owners or admins can add members');
                }
            }
        }

        // Check if member already exists (unique constraint)
        $existing = $this->projectMemberRepository->getByProjectAndUser($data['project_id'], $data['user_id']);
        if ($existing) {
            throw new ValidationException('User is already a member of this project', [
                'user_id' => ['This user is already a member of this project']
            ]);
        }

        // Set default role if not provided (always use lowercase)
        if (!isset($data['role'])) {
            $data['role'] = 'member';
        } else {
            // Normalize role to lowercase
            $data['role'] = strtolower($data['role']);
        }

        // Create the project member
        $projectMember = $this->projectMemberRepository->create($data);
        
        // Attach project and user data
        $projectMember = $this->projectMemberRepository->attachProjectAndUser($projectMember);
        
        // Create notification for the new member
        $this->createProjectMemberNotification($projectMember, $project, $currentUserId);
        
        return $projectMember;
    }

    /**
     * Update an existing project member
     * 
     * @param int $id Project member ID
     * @param array $data Updated project member data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated project member data (with project and user data)
     * @throws NotFoundException If project member not found
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user is not authorized to update members
     */
    public function update($id, $data, $currentUserId = null)
    {
        // Check if project member exists
        $projectMember = $this->projectMemberRepository->getById($id);
        if (!$projectMember) {
            throw new NotFoundException('Project member not found');
        }

        // Get project for authorization check
        $project = $this->projectMemberRepository->getProjectById($projectMember['project_id']);
        if (!$project) {
            throw new NotFoundException('Project not found');
        }

        // Authorization check: only project owner, admin, or the member themselves can update
        if ($currentUserId) {
            $isOwner = $currentUserId == $project['owner_id'];
            $isMember = $currentUserId == $projectMember['user_id'];
            
            if (!$isOwner && !$isMember) {
                // Check if current user is admin
                $currentUser = $this->projectMemberRepository->getUserById($currentUserId);
                if (!$currentUser || !isset($currentUser['role_id'])) {
                    throw new UnauthorizedException('You can only update your own membership or be a project owner/admin');
                }
                
                $roleModel = new \App\Models\Role();
                $role = $roleModel->find($currentUser['role_id']);
                if (!$role || $role['role_level'] != 1) {
                    throw new UnauthorizedException('You can only update your own membership or be a project owner/admin');
                }
            }
        }

        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'role' => 'max:20'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate role enum if provided
        if (isset($data['role'])) {
            // Only allow 'owner' or 'member' roles (case-insensitive)
            $normalizedRole = strtolower($data['role']);
            if (!in_array($normalizedRole, ['owner', 'member'])) {
                throw new ValidationException('Invalid role value', [
                    'role' => ['Role must be: owner or member']
                ]);
            }
            // Normalize role to lowercase
            $data['role'] = $normalizedRole;
        }

        // Don't allow updating project_id or user_id
        unset($data['project_id']);
        unset($data['user_id']);

        // Update the project member
        $updatedProjectMember = $this->projectMemberRepository->update($id, $data);
        
        // Attach project and user data
        $updatedProjectMember = $this->projectMemberRepository->attachProjectAndUser($updatedProjectMember);
        
        return $updatedProjectMember;
    }

    /**
     * Delete a project member
     * 
     * @param int $id Project member ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If project member not found
     * @throws UnauthorizedException If user is not authorized to remove members
     */
    public function delete($id, $currentUserId = null)
    {
        // Check if project member exists
        $projectMember = $this->projectMemberRepository->getById($id);
        if (!$projectMember) {
            throw new NotFoundException('Project member not found');
        }

        // Get project for authorization check
        $project = $this->projectMemberRepository->getProjectById($projectMember['project_id']);
        if (!$project) {
            throw new NotFoundException('Project not found');
        }

        // Authorization check: only project owner, admin, or the member themselves can remove
        if ($currentUserId) {
            $isOwner = $currentUserId == $project['owner_id'];
            $isMember = $currentUserId == $projectMember['user_id'];
            
            if (!$isOwner && !$isMember) {
                // Check if current user is admin
                $currentUser = $this->projectMemberRepository->getUserById($currentUserId);
                if (!$currentUser || !isset($currentUser['role_id'])) {
                    throw new UnauthorizedException('You can only remove your own membership or be a project owner/admin');
                }
                
                $roleModel = new \App\Models\Role();
                $role = $roleModel->find($currentUser['role_id']);
                if (!$role || $role['role_level'] != 1) {
                    throw new UnauthorizedException('You can only remove your own membership or be a project owner/admin');
                }
            }
        }

        // Delete the project member
        return $this->projectMemberRepository->delete($id);
    }

    /**
     * Create notification when user is added to a project
     * 
     * @param array $projectMember Project member data
     * @param array $project Project data
     * @param int|null $currentUserId Current user ID (who added the member)
     */
    private function createProjectMemberNotification($projectMember, $project, $currentUserId = null)
    {
        try {
            $notificationService = new NotificationService();
            
            // Get creator name
            $creatorName = 'Someone';
            if ($currentUserId) {
                $creator = $this->projectMemberRepository->getUserById($currentUserId);
                if ($creator) {
                    $creatorName = $creator['full_name'];
                }
            }
            
            // Notify the new member
            $notificationService->create([
                'user_id' => $projectMember['user_id'],
                'type' => 'project_update',
                'title' => 'Added to Project',
                'message' => $creatorName . ' added you to the project "' . $project['title'] . '"'
            ], $currentUserId); // Allow current user to create notification for new member
        } catch (\Exception $e) {
            // Log error but don't fail the member creation
            error_log('Error creating project member notification: ' . $e->getMessage());
        }
    }
}




