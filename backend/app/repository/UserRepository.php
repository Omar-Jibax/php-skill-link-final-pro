<?php

namespace App\Repository;

use App\Models\User;
use App\Models\Role;

/**
 * User Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to users
 */
class UserRepository
{
    private $userModel;

    /**
     * Constructor - Initialize the User model
     */
    public function __construct()
    {
        $this->userModel = new User();
    }

    /**
     * Get all users from database
     * 
     * @return array List of all users
     */
    public function getAll()
    {
        return $this->userModel->all();
    }

    /**
     * Get a single user by ID
     * 
     * @param int $id User ID
     * @return array|null User data or null if not found
     */
    public function getById($id)
    {
        return $this->userModel->find($id);
    }

    /**
     * Get user by email
     * 
     * @param string $email User email
     * @return array|null User data or null if not found
     */
    public function getByEmail($email)
    {
        return $this->userModel->findByEmail($email);
    }

    /**
     * Get user by username
     * 
     * @param string $username Username
     * @return array|null User data or null if not found
     */
    public function getByUsername($username)
    {
        return $this->userModel->findByUsername($username);
    }

    /**
     * Get users by role_id
     * 
     * @param int $roleId Role ID
     * @return array List of users with the specified role
     */
    public function getByRoleId($roleId)
    {
        return $this->userModel->findByRoleId($roleId);
    }

    /**
     * Get users by status
     * 
     * @param string $status User status
     * @return array List of users with the specified status
     */
    public function getByStatus($status)
    {
        return $this->userModel->findByStatus($status);
    }

    /**
     * Create a new user
     * 
     * @param array $data User data
     * @return array Created user data
     */
    public function create($data)
    {
        return $this->userModel->create($data);
    }

    /**
     * Update an existing user
     * 
     * @param int $id User ID
     * @param array $data Updated user data
     * @return array Updated user data
     */
    public function update($id, $data)
    {
        return $this->userModel->update($id, $data);
    }

    /**
     * Delete a user (soft delete by setting status to 'deleted')
     * 
     * @param int $id User ID
     * @return bool True if updated successfully
     */
    public function delete($id)
    {
        // Soft delete by setting status to 'deleted'
        return $this->userModel->update($id, ['status' => 'deleted']);
    }

    /**
     * Get role data by role_id
     * 
     * @param int|null $roleId Role ID
     * @return array|null Role data or null if not found
     */
    public function getRoleById($roleId)
    {
        if (!$roleId) {
            return null;
        }
        
        $roleModel = new Role();
        return $roleModel->find($roleId);
    }

    /**
     * Attach role data to user
     * 
     * @param array $user User data
     * @return array User data with role information
     */
    public function attachRole($user)
    {
        if (isset($user['role_id']) && $user['role_id']) {
            $role = $this->getRoleById($user['role_id']);
            $user['role'] = $role;
        } else {
            $user['role'] = null;
        }
        
        return $user;
    }

    /**
     * Attach role data to multiple users
     * 
     * @param array $users Array of user data
     * @return array Array of users with role information
     */
    public function attachRoles($users)
    {
        return array_map([$this, 'attachRole'], $users);
    }
}

