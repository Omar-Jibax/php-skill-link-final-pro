<?php

namespace App\Services;

use App\Repository\RoleRepository;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;

/**
 * Role Service
 * Contains business logic for role operations
 * Handles validation and data processing before database operations
 */
class RoleService
{
    private $roleRepository;

    /**
     * Constructor - Initialize the Role repository
     */
    public function __construct()
    {
        $this->roleRepository = new RoleRepository();
    }

    /**
     * Get all roles
     * 
     * @return array List of all roles
     */
    public function getAll()
    {
        return $this->roleRepository->getAll();
    }

    /**
     * Get a single role by ID
     * 
     * @param int $id Role ID
     * @return array Role data
     * @throws NotFoundException If role not found
     */
    public function getById($id)
    {
        $role = $this->roleRepository->getById($id);
        
        if (!$role) {
            throw new NotFoundException('Role not found');
        }
        
        return $role;
    }

    /**
     * Create a new role
     * Validates data and checks for duplicate names before creating
     * 
     * @param array $data Role data
     * @return array Created role data
     * @throws ValidationException If validation fails or name already exists
     */
    public function create($data)
    {
        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'name' => 'required|min:2|max:50',
            'role_level' => 'required|numeric'
        ]);

        if (!empty($errors)) {
            // Format errors into a readable string
            $errorMessages = [];
            foreach ($errors as $field => $fieldErrors) {
                $errorMessages = array_merge($errorMessages, $fieldErrors);
            }
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate role_level is between 1 and 3
        $roleLevel = isset($data['role_level']) ? (int)$data['role_level'] : 3;
        if ($roleLevel < 1 || $roleLevel > 3) {
            throw new ValidationException('Role level must be between 1 and 3', [
                'role_level' => ['Role level must be between 1 and 3']
            ]);
        }

        // Check if role name already exists (name must be unique)
        $existing = $this->roleRepository->getByName($data['name']);
        if ($existing) {
            throw new ValidationException('Role name already exists', [
                'name' => ['Role name already exists']
            ]);
        }

        // Set default role_level if not provided
        if (!isset($data['role_level'])) {
            $data['role_level'] = 3;
        }

        // Create the role
        return $this->roleRepository->create($data);
    }

    /**
     * Update an existing role
     * Validates data and checks for duplicate names before updating
     * 
     * @param int $id Role ID
     * @param array $data Updated role data
     * @return array Updated role data
     * @throws NotFoundException If role not found
     * @throws ValidationException If validation fails or name already exists
     */
    public function update($id, $data)
    {
        // Check if role exists
        $role = $this->roleRepository->getById($id);
        if (!$role) {
            throw new NotFoundException('Role not found');
        }

        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'name' => 'min:2|max:50',
            'role_level' => 'numeric'
        ]);

        if (!empty($errors)) {
            // Format errors into a readable string
            $errorMessages = [];
            foreach ($errors as $field => $fieldErrors) {
                $errorMessages = array_merge($errorMessages, $fieldErrors);
            }
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate role_level if provided
        if (isset($data['role_level'])) {
            $roleLevel = (int)$data['role_level'];
            if ($roleLevel < 1 || $roleLevel > 3) {
                throw new ValidationException('Role level must be between 1 and 3', [
                    'role_level' => ['Role level must be between 1 and 3']
                ]);
            }
        }

        // If name is being updated, check if new name already exists
        if (isset($data['name']) && $data['name'] !== $role['name']) {
            $existing = $this->roleRepository->getByName($data['name']);
            if ($existing) {
                throw new ValidationException('Role name already exists', [
                    'name' => ['Role name already exists']
                ]);
            }
        }

        // Update the role
        return $this->roleRepository->update($id, $data);
    }

    /**
     * Delete a role
     * 
     * @param int $id Role ID
     * @return bool True if deleted successfully
     * @throws NotFoundException If role not found
     */
    public function delete($id)
    {
        // Check if role exists
        $role = $this->roleRepository->getById($id);
        if (!$role) {
            throw new NotFoundException('Role not found');
        }

        // Delete the role
        return $this->roleRepository->delete($id);
    }
}





