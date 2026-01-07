<?php

namespace App\Services;

use App\Repository\ProjectRepository;
use App\Helpers\ValidationHelper;
use App\Helpers\SessionHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;

/**
 * Project Service
 * 
 * Contains business logic for project operations.
 * Handles validation, data processing, and project access tracking.
 * 
 * For beginners: This service manages all project-related operations.
 * It tracks which projects users access in their session for security and analytics.
 */
class ProjectService
{
    private $projectRepository;
    
    // Session key for tracking accessed projects
    const SESSION_ACCESSED_PROJECTS = 'accessed_projects';

    /**
     * Constructor - Initialize the Project repository
     */
    public function __construct()
    {
        $this->projectRepository = new ProjectRepository();
    }

    /**
     * Get all projects
     * 
     * @return array List of all projects (with user data)
     */
    public function getAll()
    {
        $projects = $this->projectRepository->getAll();
        return $this->projectRepository->attachUsersToMany($projects);
    }

    /**
     * Get a single project by ID
     * 
     * This method also tracks project access in the user's session.
     * This helps with security and can be used for analytics.
     * 
     * @param int $id Project ID
     * @param int|null $userId Current user ID (optional, for access tracking)
     * @return array Project data (with user data)
     * @throws NotFoundException If project not found
     */
    public function getById($id, $userId = null)
    {
        $project = $this->projectRepository->getById($id);
        
        if (!$project) {
            throw new NotFoundException('Project not found');
        }
        
        // Track project access in session (if user is authenticated)
        if ($userId) {
            $this->trackProjectAccess($id, $userId);
        }
        
        // Attach user data
        $project = $this->projectRepository->attachUsers($project);
        
        return $project;
    }

    /**
     * Track project access in session
     * 
     * This stores which projects a user has accessed during their session.
     * Useful for:
     * - Security: Detecting unusual access patterns
     * - Analytics: Understanding user behavior
     * - Performance: Caching frequently accessed projects
     * 
     * @param int $projectId Project ID
     * @param int $userId User ID
     * @return void
     */
    private function trackProjectAccess($projectId, $userId)
    {
        // Get current accessed projects from session
        $accessedProjects = SessionHelper::get(self::SESSION_ACCESSED_PROJECTS, []);
        
        // Add this project access (with timestamp)
        $accessedProjects[$projectId] = [
            'project_id' => $projectId,
            'user_id' => $userId,
            'accessed_at' => date('Y-m-d H:i:s'),
            'timestamp' => time()
        ];
        
        // Keep only last 50 accessed projects (to prevent session bloat)
        if (count($accessedProjects) > 50) {
            // Sort by timestamp and keep most recent
            uasort($accessedProjects, function($a, $b) {
                return $b['timestamp'] - $a['timestamp'];
            });
            $accessedProjects = array_slice($accessedProjects, 0, 50, true);
        }
        
        // Save back to session
        SessionHelper::set(self::SESSION_ACCESSED_PROJECTS, $accessedProjects);
    }

    /**
     * Get user's recently accessed projects from session
     * 
     * @param int|null $userId User ID (optional, will use session if not provided)
     * @return array List of recently accessed project IDs with timestamps
     */
    public function getRecentlyAccessedProjects($userId = null)
    {
        $accessedProjects = SessionHelper::get(self::SESSION_ACCESSED_PROJECTS, []);
        
        // Filter by user ID if provided
        if ($userId) {
            $accessedProjects = array_filter($accessedProjects, function($access) use ($userId) {
                return $access['user_id'] == $userId;
            });
        }
        
        // Sort by most recent first
        uasort($accessedProjects, function($a, $b) {
            return $b['timestamp'] - $a['timestamp'];
        });
        
        return $accessedProjects;
    }

    /**
     * Get projects by owner_id
     * 
     * @param int $ownerId Owner user ID
     * @return array List of projects (with user data)
     */
    public function getByOwnerId($ownerId)
    {
        $projects = $this->projectRepository->getByOwnerId($ownerId);
        return $this->projectRepository->attachUsersToMany($projects);
    }

    /**
     * Get projects by status
     * 
     * @param string $status Project status
     * @return array List of projects (with user data)
     */
    public function getByStatus($status)
    {
        // Validate status enum
        $allowedStatuses = ['ongoing', 'completed', 'cancelled'];
        if (!in_array($status, $allowedStatuses)) {
            throw new ValidationException('Invalid status value', [
                'status' => ['Status must be: ongoing, completed, or cancelled']
            ]);
        }

        $projects = $this->projectRepository->getByStatus($status);
        return $this->projectRepository->attachUsersToMany($projects);
    }

    /**
     * Get projects by visibility
     * 
     * @param string $visibility Project visibility
     * @return array List of projects (with user data)
     */
    public function getByVisibility($visibility)
    {
        // Validate visibility enum
        $allowedVisibility = ['public', 'private', 'team'];
        if (!in_array($visibility, $allowedVisibility)) {
            throw new ValidationException('Invalid visibility value', [
                'visibility' => ['Visibility must be: public, private, or team']
            ]);
        }

        $projects = $this->projectRepository->getByVisibility($visibility);
        return $this->projectRepository->attachUsersToMany($projects);
    }

    /**
     * Get public projects
     * 
     * @return array List of public projects (with user data)
     */
    public function getPublicProjects()
    {
        $projects = $this->projectRepository->getPublicProjects();
        return $this->projectRepository->attachUsersToMany($projects);
    }

    /**
     * Create a new project
     * 
     * @param array $data Project data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Created project data (with user data)
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to create project for another user
     */
    public function create($data, $currentUserId = null)
    {
        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'owner_id' => 'required|numeric',
            'title' => 'required|max:150',
            'summary' => 'max:300',
            'description' => '',
            'image_url' => 'max:500',
            'visibility' => 'max:20',
            'status' => 'max:20',
            'progress' => 'numeric',
            'updated_by' => 'numeric'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate visibility enum if provided
        if (isset($data['visibility'])) {
            $allowedVisibility = ['public', 'private', 'team'];
            if (!in_array($data['visibility'], $allowedVisibility)) {
                throw new ValidationException('Invalid visibility value', [
                    'visibility' => ['Visibility must be: public, private, or team']
                ]);
            }
        }

        // Validate status enum if provided
        if (isset($data['status'])) {
            $allowedStatuses = ['ongoing', 'completed', 'cancelled'];
            if (!in_array($data['status'], $allowedStatuses)) {
                throw new ValidationException('Invalid status value', [
                    'status' => ['Status must be: ongoing, completed, or cancelled']
                ]);
            }
        }

        // Validate progress range (0-100) if provided
        if (isset($data['progress'])) {
            $progress = (int)$data['progress'];
            if ($progress < 0 || $progress > 100) {
                throw new ValidationException('Invalid progress value', [
                    'progress' => ['Progress must be between 0 and 100']
                ]);
            }
        }

        // Authorization check: users can only create projects for themselves (unless admin)
        if ($currentUserId && $currentUserId != $data['owner_id']) {
            // Check if current user is admin (role_level = 1)
            $currentUser = $this->projectRepository->getUserById($currentUserId);
            if (!$currentUser || !isset($currentUser['role_id'])) {
                throw new UnauthorizedException('You can only create projects for yourself');
            }
            
            // Get role to check if admin
            $roleModel = new \App\Models\Role();
            $role = $roleModel->find($currentUser['role_id']);
            if (!$role || $role['role_level'] != 1) {
                throw new UnauthorizedException('You can only create projects for yourself');
            }
        }

        // Check if owner exists
        $owner = $this->projectRepository->getUserById($data['owner_id']);
        if (!$owner) {
            throw new NotFoundException('Owner user not found');
        }

        // Set default values if not provided
        if (!isset($data['visibility'])) {
            $data['visibility'] = 'public';
        }
        if (!isset($data['status'])) {
            $data['status'] = 'ongoing';
        }
        if (!isset($data['progress'])) {
            $data['progress'] = 0;
        }

        // Set updated_by to current user if not provided
        if (!isset($data['updated_by']) && $currentUserId) {
            $data['updated_by'] = $currentUserId;
        }

        // Filter out non-database fields (like 'links' array)
        // Only include fields that exist in the projects table
        $allowedFields = [
            'owner_id', 'title', 'summary', 'description', 'image_url',
            'visibility', 'status', 'deadline', 'progress', 'updated_by', 'max_requests'
        ];
        $projectData = array_intersect_key($data, array_flip($allowedFields));
        
        // Validate max_requests if provided
        if (isset($projectData['max_requests'])) {
            // Allow null for unlimited, or positive integer
            if ($projectData['max_requests'] !== null) {
                $maxRequests = (int)$projectData['max_requests'];
                if ($maxRequests < 1) {
                    throw new ValidationException('Invalid max_requests value', [
                        'max_requests' => ['Maximum requests must be at least 1, or leave empty for unlimited']
                    ]);
                }
                $projectData['max_requests'] = $maxRequests;
            }
        }
        
        // Remove any null values that shouldn't be inserted
        $projectData = array_filter($projectData, function($value) {
            return $value !== null && !is_array($value) && !is_object($value);
        });

        // Create the project
        $project = $this->projectRepository->create($projectData);
        
        // Attach user data
        $project = $this->projectRepository->attachUsers($project);
        
        return $project;
    }

    /**
     * Update an existing project
     * 
     * @param int $id Project ID
     * @param array $data Updated project data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated project data (with user data)
     * @throws NotFoundException If project not found
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to update another user's project
     */
    public function update($id, $data, $currentUserId = null)
    {
        // Check if project exists
        $project = $this->projectRepository->getById($id);
        if (!$project) {
            throw new NotFoundException('Project not found');
        }

        // Authorization check: only owner or admin can update
        if ($currentUserId) {
            $isOwner = $currentUserId == $project['owner_id'];
            
            if (!$isOwner) {
                // Check if current user is admin
                $currentUser = $this->projectRepository->getUserById($currentUserId);
                if (!$currentUser || !isset($currentUser['role_id'])) {
                    throw new UnauthorizedException('You can only update your own projects');
                }
                
                $roleModel = new \App\Models\Role();
                $role = $roleModel->find($currentUser['role_id']);
                if (!$role || $role['role_level'] != 1) {
                    throw new UnauthorizedException('You can only update your own projects');
                }
            }
        }

        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'title' => 'max:150',
            'summary' => 'max:300',
            'description' => '',
            'image_url' => 'max:500',
            'visibility' => 'max:20',
            'status' => 'max:20',
            'progress' => 'numeric',
            'updated_by' => 'numeric',
            'max_requests' => 'numeric'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate visibility enum if provided
        if (isset($data['visibility'])) {
            $allowedVisibility = ['public', 'private', 'team'];
            if (!in_array($data['visibility'], $allowedVisibility)) {
                throw new ValidationException('Invalid visibility value', [
                    'visibility' => ['Visibility must be: public, private, or team']
                ]);
            }
        }

        // Validate status enum if provided
        if (isset($data['status'])) {
            $allowedStatuses = ['ongoing', 'completed', 'cancelled'];
            if (!in_array($data['status'], $allowedStatuses)) {
                throw new ValidationException('Invalid status value', [
                    'status' => ['Status must be: ongoing, completed, or cancelled']
                ]);
            }
        }

        // Validate progress range (0-100) if provided
        if (isset($data['progress'])) {
            $progress = (int)$data['progress'];
            if ($progress < 0 || $progress > 100) {
                throw new ValidationException('Invalid progress value', [
                    'progress' => ['Progress must be between 0 and 100']
                ]);
            }
        }

        // Don't allow updating owner_id
        unset($data['owner_id']);

        // Set updated_by to current user if not provided
        if (!isset($data['updated_by']) && $currentUserId) {
            $data['updated_by'] = $currentUserId;
        }

        // Filter out non-database fields (like 'links' array)
        // Only include fields that exist in the projects table
        $allowedFields = [
            'title', 'summary', 'description', 'image_url',
            'visibility', 'status', 'deadline', 'progress', 'updated_by', 'max_requests'
        ];
        $projectData = array_intersect_key($data, array_flip($allowedFields));
        
        // Validate max_requests if provided
        if (isset($projectData['max_requests'])) {
            // Allow null for unlimited, or positive integer
            if ($projectData['max_requests'] !== null && $projectData['max_requests'] !== '') {
                $maxRequests = (int)$projectData['max_requests'];
                if ($maxRequests < 1) {
                    throw new ValidationException('Invalid max_requests value', [
                        'max_requests' => ['Maximum requests must be at least 1, or leave empty for unlimited']
                    ]);
                }
                $projectData['max_requests'] = $maxRequests;
            } else {
                // Set to null for unlimited
                $projectData['max_requests'] = null;
            }
        }
        
        // Remove any null values and non-scalar values that shouldn't be updated
        // But keep max_requests even if null (to allow setting to unlimited)
        $projectData = array_filter($projectData, function($value, $key) {
            if ($key === 'max_requests') {
                return true; // Always include max_requests, even if null
            }
            return $value !== null && !is_array($value) && !is_object($value);
        }, ARRAY_FILTER_USE_BOTH);

        // Update the project
        $updatedProject = $this->projectRepository->update($id, $projectData);
        
        // Attach user data
        $updatedProject = $this->projectRepository->attachUsers($updatedProject);
        
        return $updatedProject;
    }

    /**
     * Delete a project
     * 
     * @param int $id Project ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If project not found
     * @throws UnauthorizedException If user tries to delete another user's project
     */
    public function delete($id, $currentUserId = null)
    {
        // Check if project exists
        $project = $this->projectRepository->getById($id);
        if (!$project) {
            throw new NotFoundException('Project not found');
        }

        // Authorization check: only owner or admin can delete
        if ($currentUserId) {
            $isOwner = $currentUserId == $project['owner_id'];
            
            if (!$isOwner) {
                // Check if current user is admin
                $currentUser = $this->projectRepository->getUserById($currentUserId);
                if (!$currentUser || !isset($currentUser['role_id'])) {
                    throw new UnauthorizedException('You can only delete your own projects');
                }
                
                $roleModel = new \App\Models\Role();
                $role = $roleModel->find($currentUser['role_id']);
                if (!$role || $role['role_level'] != 1) {
                    throw new UnauthorizedException('You can only delete your own projects');
                }
            }
        }

        // Delete the project
        return $this->projectRepository->delete($id);
    }
}




