<?php

namespace App\Services;

use App\Repository\TaskRepository;
use App\Services\NotificationService;
use App\Services\PermissionService;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;
use App\Core\Exceptions\ForbiddenException;

/**
 * Task Service
 * Contains business logic for task operations
 * Handles validation and data processing before database operations
 */
class TaskService
{
    private $taskRepository;

    /**
     * Constructor - Initialize the Task repository
     */
    public function __construct()
    {
        $this->taskRepository = new TaskRepository();
    }

    /**
     * Get all tasks
     * 
     * @return array List of all tasks (with project and assignees data)
     */
    public function getAll()
    {
        $tasks = $this->taskRepository->getAll();
        return $this->taskRepository->attachRelationsToMany($tasks);
    }

    /**
     * Get a single task by ID
     * 
     * @param int $id Task ID
     * @return array Task data (with project and assignees data)
     * @throws NotFoundException If task not found
     */
    public function getById($id)
    {
        $task = $this->taskRepository->getById($id);
        
        if (!$task) {
            throw new NotFoundException('Task not found');
        }
        
        // Attach project, assignees, and creator data
        $task = $this->taskRepository->attachProject($task);
        $task = $this->taskRepository->attachAssignees($task);
        $task = $this->taskRepository->attachCreator($task);
        
        return $task;
    }

    /**
     * Get tasks by project_id
     * 
     * @param int $projectId Project ID
     * @return array List of tasks (with project and assignees data)
     */
    public function getByProjectId($projectId)
    {
        $tasks = $this->taskRepository->getByProjectId($projectId);
        return $this->taskRepository->attachRelationsToMany($tasks);
    }

    /**
     * Get tasks by status
     * 
     * @param string $status Task status
     * @return array List of tasks (with project and assignees data)
     */
    public function getByStatus($status)
    {
        // Validate status enum
        $allowedStatuses = ['todo', 'in_progress', 'done'];
        if (!in_array($status, $allowedStatuses)) {
            throw new ValidationException('Invalid status value', [
                'status' => ['Status must be: todo, in_progress, or done']
            ]);
        }

        $tasks = $this->taskRepository->getByStatus($status);
        return $this->taskRepository->attachRelationsToMany($tasks);
    }

    /**
     * Get tasks by priority
     * 
     * @param string $priority Task priority
     * @return array List of tasks (with project and assignees data)
     */
    public function getByPriority($priority)
    {
        // Validate priority enum
        $allowedPriorities = ['low', 'medium', 'high'];
        if (!in_array($priority, $allowedPriorities)) {
            throw new ValidationException('Invalid priority value', [
                'priority' => ['Priority must be: low, medium, or high']
            ]);
        }

        $tasks = $this->taskRepository->getByPriority($priority);
        return $this->taskRepository->attachRelationsToMany($tasks);
    }

    /**
     * Create a new task
     * 
     * @param array $data Task data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Created task data (with project and assignees data)
     * @throws ValidationException If validation fails
     * @throws NotFoundException If project not found
     * @throws UnauthorizedException If user is not authorized
     */
    public function create($data, $currentUserId = null)
    {
        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'project_id' => 'required|numeric',
            'title' => 'required|max:200',
            'description' => '',
            'status' => 'max:20',
            'priority' => 'max:20',
            'start_date' => '',
            'due_date' => ''
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate status enum if provided
        if (isset($data['status'])) {
            $allowedStatuses = ['todo', 'in_progress', 'done'];
            if (!in_array($data['status'], $allowedStatuses)) {
                throw new ValidationException('Invalid status value', [
                    'status' => ['Status must be: todo, in_progress, or done']
                ]);
            }
        }

        // Validate priority enum if provided
        if (isset($data['priority'])) {
            $allowedPriorities = ['low', 'medium', 'high'];
            if (!in_array($data['priority'], $allowedPriorities)) {
                throw new ValidationException('Invalid priority value', [
                    'priority' => ['Priority must be: low, medium, or high']
                ]);
            }
        }

        // Check if project exists
        $project = $this->taskRepository->getProjectById($data['project_id']);
        if (!$project) {
            throw new NotFoundException('Project not found');
        }

        // Authorization check: Owner or members with can_create_tasks permission
        if ($currentUserId) {
            $permissionService = new PermissionService();
            
            // Check if user is owner (owners have all permissions)
            $isOwner = $permissionService->isOwner($data['project_id'], $currentUserId);
            
            if (!$isOwner) {
                // Check if user is a member
                if (!$permissionService->isMember($data['project_id'], $currentUserId)) {
                    throw new ForbiddenException('You must be a project member to create tasks');
                }
                
                // Check if user has create tasks permission
                if (!$permissionService->canCreateTasks($data['project_id'], $currentUserId)) {
                    throw new ForbiddenException('You do not have permission to create tasks. Contact the project owner to request this permission.');
                }
            }
        }

        // Set default values if not provided
        if (!isset($data['status'])) {
            $data['status'] = 'todo';
        }
        if (!isset($data['priority'])) {
            $data['priority'] = 'medium';
        }

        // Set created_by to current user if not provided
        if (!isset($data['created_by']) && $currentUserId) {
            $data['created_by'] = $currentUserId;
        }

        // Set updated_by to current user if not provided
        if (!isset($data['updated_by']) && $currentUserId) {
            $data['updated_by'] = $currentUserId;
        }

        // Handle assignee_ids
        if (isset($data['assignee_ids']) && is_array($data['assignee_ids'])) {
            // Validate assignees exist and are project members
            foreach ($data['assignee_ids'] as $assigneeId) {
                $assignee = $this->taskRepository->getUserById($assigneeId);
                if (!$assignee) {
                    throw new NotFoundException("Assignee with ID {$assigneeId} not found");
                }
            }
        }

        // Store assignee_ids before task creation (they get converted to JSON)
        $assigneeIdsForNotification = isset($data['assignee_ids']) && is_array($data['assignee_ids']) ? $data['assignee_ids'] : [];
        
        // Create the task
        $task = $this->taskRepository->create($data);
        
        // Attach project and assignees data
        $task = $this->taskRepository->attachProject($task);
        $task = $this->taskRepository->attachAssignees($task);
        
        // Create notifications for assigned users - use original assignee_ids array
        if (!empty($assigneeIdsForNotification)) {
            // Pass assignee_ids as array in task data for notification creation
            $task['assignee_ids'] = $assigneeIdsForNotification;
            $this->createTaskAssignmentNotifications($task, $currentUserId);
        }
        
        return $task;
    }

    /**
     * Update an existing task
     * 
     * @param int $id Task ID
     * @param array $data Updated task data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated task data (with project and assignees data)
     * @throws NotFoundException If task not found
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user is not authorized
     */
    public function update($id, $data, $currentUserId = null)
    {
        // Check if task exists
        $task = $this->taskRepository->getById($id);
        if (!$task) {
            throw new NotFoundException('Task not found');
        }

        // Get project for authorization
        $project = $this->taskRepository->getProjectById($task['project_id']);
        if (!$project) {
            throw new NotFoundException('Project not found');
        }

        // Authorization check: Owner, members with permission, or assignees (status only)
        if ($currentUserId) {
            $permissionService = new PermissionService();
            $isOwner = $permissionService->isOwner($task['project_id'], $currentUserId);
            
            if (!$isOwner) {
                // Check if user is a member
                if (!$permissionService->isMember($task['project_id'], $currentUserId)) {
                    throw new ForbiddenException('You must be a project member to update tasks');
                }
                
                // Determine if this is a status-only update
                $isStatusOnlyUpdate = isset($data['status']) && count($data) === 1;
                
                // Check if user has edit permission (for non-status updates)
                $hasEditPermission = $permissionService->canEditTasks($task['project_id'], $currentUserId);
                
                if (!$hasEditPermission && !$isStatusOnlyUpdate) {
                    throw new ForbiddenException('You do not have permission to edit tasks. Contact the project owner to request this permission.');
                }
                
                // For status-only updates, check if user is an assignee
                if ($isStatusOnlyUpdate) {
                    $isAssignee = false;
                    if (isset($task['assignee_ids'])) {
                        $assigneeIds = is_string($task['assignee_ids']) 
                            ? json_decode($task['assignee_ids'], true) ?: [] 
                            : (is_array($task['assignee_ids']) ? $task['assignee_ids'] : []);
                        $isAssignee = in_array($currentUserId, $assigneeIds);
                    }
                    
                    if (!$isAssignee) {
                        throw new ForbiddenException('You can only update the status of tasks assigned to you');
                    }
                }
            }
        }

        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'title' => 'max:200',
            'description' => '',
            'status' => 'max:20',
            'priority' => 'max:20',
            'start_date' => '',
            'due_date' => ''
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate status enum if provided
        if (isset($data['status'])) {
            $allowedStatuses = ['todo', 'in_progress', 'done'];
            if (!in_array($data['status'], $allowedStatuses)) {
                throw new ValidationException('Invalid status value', [
                    'status' => ['Status must be: todo, in_progress, or done']
                ]);
            }
        }

        // Validate priority enum if provided
        if (isset($data['priority'])) {
            $allowedPriorities = ['low', 'medium', 'high'];
            if (!in_array($data['priority'], $allowedPriorities)) {
                throw new ValidationException('Invalid priority value', [
                    'priority' => ['Priority must be: low, medium, or high']
                ]);
            }
        }

        // Don't allow updating project_id or created_by
        unset($data['project_id']);
        unset($data['created_by']);

        // Set updated_by to current user if not provided
        if (!isset($data['updated_by']) && $currentUserId) {
            $data['updated_by'] = $currentUserId;
        }

        // Handle assignee_ids if provided
        if (isset($data['assignee_ids']) && is_array($data['assignee_ids'])) {
            // Validate assignees exist
            foreach ($data['assignee_ids'] as $assigneeId) {
                $assignee = $this->taskRepository->getUserById($assigneeId);
                if (!$assignee) {
                    throw new NotFoundException("Assignee with ID {$assigneeId} not found");
                }
            }
        }

        // Get old assignee IDs before update (to detect new assignees)
        $oldAssigneeIds = [];
        if (isset($task['assignee_ids'])) {
            if (is_string($task['assignee_ids'])) {
                $oldAssigneeIds = json_decode($task['assignee_ids'], true) ?: [];
            } elseif (is_array($task['assignee_ids'])) {
                $oldAssigneeIds = $task['assignee_ids'];
            }
        }
        
        // Update the task
        $updatedTask = $this->taskRepository->update($id, $data);
        
        // Attach project and assignees data
        $updatedTask = $this->taskRepository->attachProject($updatedTask);
        $updatedTask = $this->taskRepository->attachAssignees($updatedTask);
        
        // Check if assignees were updated and notify new assignees
        if (isset($data['assignee_ids']) && is_array($data['assignee_ids'])) {
            // Get new assignee IDs (those not in old list)
            $newAssigneeIds = array_diff($data['assignee_ids'], $oldAssigneeIds);
            
            // If there are new assignees, create notifications for them
            if (!empty($newAssigneeIds)) {
                // Create a temporary task array with only new assignees for notification
                $taskForNotification = $updatedTask;
                $taskForNotification['assignee_ids'] = $newAssigneeIds;
                $this->createTaskAssignmentNotifications($taskForNotification, $currentUserId);
            }
        }
        
        return $updatedTask;
    }

    /**
     * Delete a task
     * 
     * @param int $id Task ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If task not found
     * @throws UnauthorizedException If user is not authorized
     */
    public function delete($id, $currentUserId = null)
    {
        // Check if task exists
        $task = $this->taskRepository->getById($id);
        if (!$task) {
            throw new NotFoundException('Task not found');
        }

        // Get project for authorization
        $project = $this->taskRepository->getProjectById($task['project_id']);
        if (!$project) {
            throw new NotFoundException('Project not found');
        }

        // Authorization check: Owner or members with delete permission
        if ($currentUserId) {
            $permissionService = new PermissionService();
            $isOwner = $permissionService->isOwner($task['project_id'], $currentUserId);
            
            if (!$isOwner) {
                // Check if user is a member
                if (!$permissionService->isMember($task['project_id'], $currentUserId)) {
                    throw new ForbiddenException('You must be a project member to delete tasks');
                }
                
                // Check if user has delete permission
                if (!$permissionService->canDeleteTasks($task['project_id'], $currentUserId)) {
                    throw new ForbiddenException('You do not have permission to delete tasks. Contact the project owner to request this permission.');
                }
            }
        }

        // Delete the task
        return $this->taskRepository->delete($id);
    }

    /**
     * Get completed tasks count for a user
     * 
     * @param int $userId User ID
     * @return int Count of completed tasks
     */
    public function getCompletedTasksCountByUser($userId)
    {
        return $this->taskRepository->getCompletedTasksCountByUser($userId);
    }

    /**
     * Create notifications for task assignments
     * 
     * @param array $task Task data
     * @param int|null $currentUserId Current user ID (who assigned the task)
     */
    private function createTaskAssignmentNotifications($task, $currentUserId = null)
    {
        try {
            $notificationService = new NotificationService();
            
            // Get project info
            $project = $this->taskRepository->getProjectById($task['project_id']);
            if (!$project) {
                error_log('Error creating task assignment notifications: Project not found for task ID ' . ($task['id'] ?? 'unknown'));
                return;
            }
            
            // Get assignee IDs - check multiple possible locations
            $assigneeIds = [];
            
            // First, try to get from task data directly (for new tasks)
            if (isset($task['assignee_ids'])) {
                if (is_string($task['assignee_ids'])) {
                    $decoded = json_decode($task['assignee_ids'], true);
                    $assigneeIds = is_array($decoded) ? $decoded : [];
                } elseif (is_array($task['assignee_ids'])) {
                    $assigneeIds = $task['assignee_ids'];
                }
            }
            
            // If no assignees found, try to get from attached assignees
            if (empty($assigneeIds) && isset($task['assignees']) && is_array($task['assignees'])) {
                foreach ($task['assignees'] as $assignee) {
                    if (isset($assignee['id'])) {
                        $assigneeIds[] = $assignee['id'];
                    } elseif (isset($assignee['user_id'])) {
                        $assigneeIds[] = $assignee['user_id'];
                    }
                }
            }
            
            // Log for debugging
            error_log('Creating task assignment notifications - Task ID: ' . ($task['id'] ?? 'unknown') . ', Assignee IDs: ' . json_encode($assigneeIds) . ', Current User ID: ' . ($currentUserId ?? 'null'));
            
            if (empty($assigneeIds)) {
                error_log('No assignees found for task assignment notification');
                return;
            }
            
            // Get creator name
            $creatorName = 'Someone';
            if ($currentUserId) {
                $creator = $this->taskRepository->getUserById($currentUserId);
                if ($creator) {
                    $creatorName = $creator['full_name'] ?? 'Someone';
                }
            }
            
            // Create notification for each assignee
            foreach ($assigneeIds as $assigneeId) {
                // Skip if trying to notify the assigner themselves
                if ($assigneeId == $currentUserId) {
                    continue;
                }
                
                // Ensure assigneeId is numeric
                $assigneeId = (int)$assigneeId;
                if ($assigneeId <= 0) {
                    error_log('Invalid assignee ID: ' . $assigneeId);
                    continue;
                }
                
                // Create a clear, professional notification message
                $projectTitle = $project['title'] ?? 'a project';
                $taskTitle = $task['title'] ?? 'a task';
                
                try {
                    // Create notification message with all details
                    $notificationMessage = $creatorName . ' assigned you to this task "' . $taskTitle . '" in project "' . $projectTitle . '" to perform.';
                    
                    // Only include fields that exist in the notifications table
                    // Based on the database schema: id, user_id, type, title, message, is_read, created_at
                    $notification = $notificationService->create([
                        'user_id' => $assigneeId,
                        'type' => 'task_assigned',
                        'title' => 'Task Assigned to You',
                        'message' => $notificationMessage
                    ], $currentUserId); // Allow current user to create notifications for assignees
                    
                    error_log('Notification created successfully for user ID: ' . $assigneeId . ', Notification ID: ' . ($notification['id'] ?? 'unknown'));
                } catch (\Exception $notifError) {
                    error_log('Error creating notification for assignee ID ' . $assigneeId . ': ' . $notifError->getMessage());
                    error_log('Stack trace: ' . $notifError->getTraceAsString());
                    // Don't re-throw - allow task creation to succeed even if notification fails
                }
            }
        } catch (\Exception $e) {
            // Log error but don't fail the task creation/update
            error_log('Error creating task assignment notifications: ' . $e->getMessage());
            error_log('Stack trace: ' . $e->getTraceAsString());
        }
    }
}

