<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\RoleService;

/**
 * Role Controller
 * Handles HTTP requests related to roles
 * Receives requests, calls service methods, and returns responses
 */
class RoleController extends Controller
{
    private $roleService;

    /**
     * Constructor - Initialize the Role service
     */
    public function __construct()
    {
        $this->roleService = new RoleService();
    }

    /**
     * Get all roles
     * GET /api/roles
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        $roles = $this->roleService->getAll();
        Response::success('Roles retrieved successfully', $roles);
    }

    /**
     * Get a single role by ID
     * GET /api/roles/{id}
     * Note: If role not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id Role ID
     */
    public function show($id)
    {
        $role = $this->roleService->getById($id);
        Response::success('Role retrieved successfully', $role);
    }

    /**
     * Create a new role
     * POST /api/roles
     * Request body: { "name": "Role Name", "description": "Role description", "role_level": 1 }
     * Note: ValidationException will be thrown and handled automatically if validation fails
     */
    public function create()
    {
        // Get data from request body
        $data = $this->getRequestData();
        
        // Create role using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $role = $this->roleService->create($data);
        
        // Return success response with created role
        Response::success('Role created successfully', $role, 201);
    }

    /**
     * Update an existing role
     * PUT /api/roles/{id}
     * Request body: { "name": "Updated Role Name", "description": "Updated description", "role_level": 2 }
     * Note: Exceptions are automatically handled by ExceptionHandler
     * 
     * @param int $id Role ID
     */
    public function update($id)
    {
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update role using service
        // Exceptions will be automatically caught and handled
        $role = $this->roleService->update($id, $data);
        
        // Return success response with updated role
        Response::success('Role updated successfully', $role);
    }

    /**
     * Delete a role
     * DELETE /api/roles/{id}
     * Note: NotFoundException will be thrown and handled automatically if role not found
     * 
     * @param int $id Role ID
     */
    public function delete($id)
    {
        // Delete role using service
        // If role not found, NotFoundException will be thrown and handled automatically
        $this->roleService->delete($id);
        
        // Return success response
        Response::success('Role deleted successfully');
    }
}





