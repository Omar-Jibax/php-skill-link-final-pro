<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\TaskService;
use App\Services\AuthService;

/**
 * Task Controller
 * Handles HTTP requests related to tasks
 * Receives requests, calls service methods, and returns responses
 */
class TaskController extends Controller
{
    private $taskService;
    private $authService;

    /**
     * Constructor - Initialize the Task and Auth services
     */
    public function __construct()
    {
        $this->taskService = new TaskService();
        $this->authService = new AuthService();
    }


    /**
     * Get all tasks
     * GET /api/tasks
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        $tasks = $this->taskService->getAll();
        Response::success('Tasks retrieved successfully', $tasks);
    }

    /**
     * Get a single task by ID
     * GET /api/tasks/{id}
     * Note: If task not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id Task ID
     */
    public function show($id)
    {
        $task = $this->taskService->getById($id);
        Response::success('Task retrieved successfully', $task);
    }

    /**
     * Get tasks by project_id
     * GET /api/tasks/project/{projectId}
     * 
     * @param int $projectId Project ID
     */
    public function getByProject($projectId)
    {
        $tasks = $this->taskService->getByProjectId($projectId);
        Response::success('Tasks retrieved successfully', $tasks);
    }

    /**
     * Get tasks by status
     * GET /api/tasks/status/{status}
     * 
     * @param string $status Task status
     */
    public function getByStatus($status)
    {
        $tasks = $this->taskService->getByStatus($status);
        Response::success('Tasks retrieved successfully', $tasks);
    }

    /**
     * Get tasks by priority
     * GET /api/tasks/priority/{priority}
     * 
     * @param string $priority Task priority
     */
    public function getByPriority($priority)
    {
        $tasks = $this->taskService->getByPriority($priority);
        Response::success('Tasks retrieved successfully', $tasks);
    }

    /**
     * Create a new task
     * POST /api/tasks
     * Requires: JWT token in Authorization header
     * Request body: { "project_id": 1, "title": "Task title", "description": "...", "status": "todo", "priority": "medium" }
     * Note: Only project members can create tasks
     */
    public function create()
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Create task using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $task = $this->taskService->create($data, $currentUserId);
        
        // Return success response with created task
        Response::success('Task created successfully', $task, 201);
    }

    /**
     * Update an existing task
     * PUT /api/tasks/{id}
     * Requires: JWT token in Authorization header
     * Request body: { "title": "Updated title", "status": "in_progress" }
     * Note: Only project members can update tasks
     * 
     * @param int $id Task ID
     */
    public function update($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update task using service
        // Exceptions will be automatically caught and handled
        $task = $this->taskService->update($id, $data, $currentUserId);
        
        // Return success response with updated task
        Response::success('Task updated successfully', $task);
    }

    /**
     * Delete a task
     * DELETE /api/tasks/{id}
     * Requires: JWT token in Authorization header
     * Note: Only project owners can delete tasks
     * 
     * @param int $id Task ID
     */
    public function delete($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Delete task using service
        // If task not found or unauthorized, exceptions will be thrown and handled automatically
        $this->taskService->delete($id, $currentUserId);
        
        // Return success response
        Response::success('Task deleted successfully');
    }

    /**
     * Get completed tasks count for a user
     * GET /api/tasks/user/{userId}/completed-count
     * 
     * @param int $userId User ID
     */
    public function getCompletedCountByUser($userId)
    {
        $count = $this->taskService->getCompletedTasksCountByUser($userId);
        Response::success('Completed tasks count retrieved successfully', ['count' => $count]);
    }
}

