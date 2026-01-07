<?php

namespace App\Repository;

use App\Models\Task;
use App\Models\User;
use App\Models\Project;

/**
 * Task Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to tasks
 */
class TaskRepository
{
    private $taskModel;

    /**
     * Constructor - Initialize the Task model
     */
    public function __construct()
    {
        $this->taskModel = new Task();
    }

    /**
     * Get all tasks from database
     * 
     * @return array List of all tasks
     */
    public function getAll()
    {
        return $this->taskModel->all();
    }

    /**
     * Get a single task by ID
     * 
     * @param int $id Task ID
     * @return array|null Task data or null if not found
     */
    public function getById($id)
    {
        return $this->taskModel->find($id);
    }

    /**
     * Get tasks by project_id
     * 
     * @param int $projectId Project ID
     * @return array List of tasks
     */
    public function getByProjectId($projectId)
    {
        return $this->taskModel->findByProjectId($projectId);
    }

    /**
     * Get tasks by status
     * 
     * @param string $status Task status
     * @return array List of tasks
     */
    public function getByStatus($status)
    {
        return $this->taskModel->findByStatus($status);
    }

    /**
     * Get tasks by priority
     * 
     * @param string $priority Task priority
     * @return array List of tasks
     */
    public function getByPriority($priority)
    {
        return $this->taskModel->findByPriority($priority);
    }

    /**
     * Create a new task
     * 
     * @param array $data Task data (must include 'project_id' and 'title')
     * @return array Created task data
     */
    public function create($data)
    {
        // Handle assignee_ids - convert array to JSON string if needed
        if (isset($data['assignee_ids']) && is_array($data['assignee_ids'])) {
            $data['assignee_ids'] = json_encode($data['assignee_ids']);
        }
        
        return $this->taskModel->create($data);
    }

    /**
     * Update an existing task
     * 
     * @param int $id Task ID
     * @param array $data Updated task data
     * @return array Updated task data
     */
    public function update($id, $data)
    {
        // Handle assignee_ids - convert array to JSON string if needed
        if (isset($data['assignee_ids']) && is_array($data['assignee_ids'])) {
            $data['assignee_ids'] = json_encode($data['assignee_ids']);
        }
        
        return $this->taskModel->update($id, $data);
    }

    /**
     * Delete a task
     * 
     * @param int $id Task ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->taskModel->delete($id);
    }

    /**
     * Get user data by ID
     * 
     * @param int $userId User ID
     * @return array|null User data or null if not found
     */
    public function getUserById($userId)
    {
        $userModel = new User();
        return $userModel->find($userId);
    }

    /**
     * Get project data by ID
     * 
     * @param int $projectId Project ID
     * @return array|null Project data or null if not found
     */
    public function getProjectById($projectId)
    {
        $projectModel = new Project();
        return $projectModel->find($projectId);
    }

    /**
     * Attach project data to task
     * 
     * @param array $task Task data
     * @return array Task data with project information
     */
    public function attachProject($task)
    {
        if (isset($task['project_id'])) {
            $project = $this->getProjectById($task['project_id']);
            if ($project) {
                $task['project'] = $project;
            } else {
                $task['project'] = null;
            }
        }
        return $task;
    }

    /**
     * Attach assignees data to task
     * 
     * @param array $task Task data
     * @return array Task data with assignees information
     */
    public function attachAssignees($task)
    {
        if (isset($task['assignee_ids'])) {
            $assigneeIds = is_string($task['assignee_ids']) 
                ? json_decode($task['assignee_ids'], true) 
                : $task['assignee_ids'];
            
            if (is_array($assigneeIds) && !empty($assigneeIds)) {
                $assignees = [];
                foreach ($assigneeIds as $userId) {
                    $user = $this->getUserById($userId);
                    if ($user) {
                        unset($user['password_hash']); // Remove password for security
                        $assignees[] = ['user' => $user, 'user_id' => $userId];
                    }
                }
                $task['assignees'] = $assignees;
            } else {
                $task['assignees'] = [];
            }
        } else {
            $task['assignees'] = [];
        }
        return $task;
    }

    /**
     * Attach creator (created_by) user data to task
     * 
     * @param array $task Task data
     * @return array Task data with creator information
     */
    public function attachCreator($task)
    {
        if (isset($task['created_by'])) {
            $creator = $this->getUserById($task['created_by']);
            if ($creator) {
                unset($creator['password_hash']); // Remove password for security
                $task['created_by_user'] = $creator;
            } else {
                $task['created_by_user'] = null;
            }
        }
        return $task;
    }

    /**
     * Attach project and assignees data to multiple tasks
     * 
     * @param array $tasksList Array of task data
     * @return array Array of tasks with project and assignees information
     */
    public function attachRelationsToMany($tasksList)
    {
        return array_map(function($task) {
            $task = $this->attachProject($task);
            $task = $this->attachAssignees($task);
            $task = $this->attachCreator($task);
            return $task;
        }, $tasksList);
    }

    /**
     * Get completed tasks count for a user
     * Tasks are considered completed if status is 'done' and user is in assignee_ids
     * 
     * @param int $userId User ID
     * @return int Count of completed tasks
     */
    public function getCompletedTasksCountByUser($userId)
    {
        try {
            $db = \App\Core\Database::getInstance();
            $userId = (int)$userId;
            
            // Fetch all completed tasks and filter in PHP for reliability
            // This avoids issues with MySQL JSON function compatibility
            $tableName = $this->taskModel->getTable();
            $stmt = $db->prepare("
                SELECT assignee_ids 
                FROM `{$tableName}` 
                WHERE status = 'done' 
                AND assignee_ids IS NOT NULL
            ");
            $stmt->execute();
            $tasks = $stmt->fetchAll(\PDO::FETCH_ASSOC);
            
            $count = 0;
            foreach ($tasks as $task) {
                if (isset($task['assignee_ids']) && $task['assignee_ids'] !== null) {
                    $assigneeIds = is_string($task['assignee_ids']) 
                        ? json_decode($task['assignee_ids'], true) 
                        : $task['assignee_ids'];
                    
                    if (is_array($assigneeIds)) {
                        // Check if user is assigned (handle both string and integer IDs)
                        // Use loose comparison (false) to match both "1" and 1, or check by converting to int
                        $isUserAssigned = false;
                        foreach ($assigneeIds as $assigneeId) {
                            if ((int)$assigneeId === $userId) {
                                $isUserAssigned = true;
                                break;
                            }
                        }
                        
                        if ($isUserAssigned) {
                            $count++;
                        }
                    }
                }
            }
            return $count;
        } catch (\Exception $e) {
            // Log error and return 0 to prevent breaking the dashboard
            error_log('Error getting completed tasks count for user ' . $userId . ': ' . $e->getMessage());
            return 0;
        }
    }
}

