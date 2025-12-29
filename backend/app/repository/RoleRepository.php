<?php

namespace App\Repository;

use App\Models\Role;

/**
 * Role Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to roles
 */
class RoleRepository
{
    private $roleModel;

    /**
     * Constructor - Initialize the Role model
     */
    public function __construct()
    {
        $this->roleModel = new Role();
    }

    /**
     * Get all roles from database
     * 
     * @return array List of all roles
     */
    public function getAll()
    {
        return $this->roleModel->all();
    }

    /**
     * Get a single role by ID
     * 
     * @param int $id Role ID
     * @return array|null Role data or null if not found
     */
    public function getById($id)
    {
        return $this->roleModel->find($id);
    }

    /**
     * Get role by name
     * 
     * @param string $name Role name
     * @return array|null Role data or null if not found
     */
    public function getByName($name)
    {
        return $this->roleModel->findByName($name);
    }

    /**
     * Get roles by level
     * 
     * @param int $level Role level (1-3)
     * @return array List of roles with the specified level
     */
    public function getByLevel($level)
    {
        return $this->roleModel->findByLevel($level);
    }

    /**
     * Create a new role
     * 
     * @param array $data Role data (must include 'name' and 'role_level')
     * @return array Created role data
     */
    public function create($data)
    {
        return $this->roleModel->create($data);
    }

    /**
     * Update an existing role
     * 
     * @param int $id Role ID
     * @param array $data Updated role data
     * @return array Updated role data
     */
    public function update($id, $data)
    {
        return $this->roleModel->update($id, $data);
    }

    /**
     * Delete a role
     * 
     * @param int $id Role ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->roleModel->delete($id);
    }
}





