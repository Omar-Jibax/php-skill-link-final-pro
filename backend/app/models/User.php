<?php

namespace App\Models;

use App\Core\Model;

/**
 * User Model
 * Handles all database operations for the users table
 */
class User extends Model
{
    protected $table = 'users';
    protected $primaryKey = 'id';

    /**
     * Find user by email
     * 
     * @param string $email User email
     * @return array|null Returns user data or null if not found
     */
    public function findByEmail($email)
    {
        $result = $this->where('email', $email);
        return $result ? $result[0] : null;
    }

    /**
     * Find user by username
     * 
     * @param string $username Username
     * @return array|null Returns user data or null if not found
     */
    public function findByUsername($username)
    {
        $result = $this->where('username', $username);
        return $result ? $result[0] : null;
    }

    /**
     * Find users by role_id
     * 
     * @param int $roleId Role ID
     * @return array List of users with the specified role
     */
    public function findByRoleId($roleId)
    {
        return $this->where('role_id', $roleId);
    }

    /**
     * Find users by status
     * 
     * @param string $status User status (active, inactive, suspended, deleted)
     * @return array List of users with the specified status
     */
    public function findByStatus($status)
    {
        return $this->where('status', $status);
    }
}

