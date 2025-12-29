<?php

namespace App\Services;

use App\Repository\UserRepository;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;

/**
 * User Service
 * Contains business logic for user operations
 * Handles validation, password hashing, and JWT authentication
 */
class UserService
{
    private $userRepository;

    /**
     * Constructor - Initialize the User repository
     */
    public function __construct()
    {
        $this->userRepository = new UserRepository();
    }

    /**
     * Get all users
     * 
     * @return array List of all users (without password_hash, with role data)
     */
    public function getAll()
    {
        $users = $this->userRepository->getAll();
        // Remove password_hash and attach role data
        $users = array_map(function($user) {
            unset($user['password_hash']);
            return $user;
        }, $users);
        
        // Attach role data to all users
        $users = $this->userRepository->attachRoles($users);
        
        // Map profile_picture_url to profile_photo for frontend compatibility
        foreach ($users as &$user) {
            if (isset($user['profile_picture_url'])) {
                $user['profile_photo'] = $user['profile_picture_url'];
            }
        }
        
        return $users;
    }

    /**
     * Get a single user by ID
     * 
     * @param int $id User ID
     * @return array User data (without password_hash, with role data)
     * @throws NotFoundException If user not found
     */
    public function getById($id)
    {
        $user = $this->userRepository->getById($id);
        
        if (!$user) {
            throw new NotFoundException('User not found');
        }
        
        // Remove password_hash before returning
        unset($user['password_hash']);
        
        // Attach role data
        $user = $this->userRepository->attachRole($user);
        
        // Map profile_picture_url to profile_photo for frontend compatibility
        if (isset($user['profile_picture_url'])) {
            $user['profile_photo'] = $user['profile_picture_url'];
        }
        
        return $user;
    }

    /**
     * Create a new user
     * Validates data, hashes password, and checks for duplicates
     * 
     * @param array $data User data
     * @return array Created user data (without password_hash)
     * @throws ValidationException If validation fails or email/username already exists
     */
    public function create($data)
    {
        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'full_name' => 'required|min:2|max:120',
            'email' => 'required|email|max:120',
            'password' => 'required|min:6',
            'username' => 'max:80'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Check if email already exists
        $existingEmail = $this->userRepository->getByEmail($data['email']);
        if ($existingEmail) {
            throw new ValidationException('Email already exists', [
                'email' => ['Email already exists']
            ]);
        }

        // Check if username already exists (if provided)
        if (!empty($data['username'])) {
            $existingUsername = $this->userRepository->getByUsername($data['username']);
            if ($existingUsername) {
                throw new ValidationException('Username already exists', [
                    'username' => ['Username already exists']
                ]);
            }
        }

        // Hash password
        $data['password_hash'] = password_hash($data['password'], PASSWORD_DEFAULT);
        unset($data['password']); // Remove plain password

        // Set default values
        if (!isset($data['status'])) {
            $data['status'] = 'active';
        }
        if (!isset($data['is_verified'])) {
            $data['is_verified'] = false;
        }
        if (!isset($data['is_online'])) {
            $data['is_online'] = false;
        }

        // Create the user
        $user = $this->userRepository->create($data);
        
        // Remove password_hash before returning
        unset($user['password_hash']);
        
        // Attach role data
        $user = $this->userRepository->attachRole($user);
        
        return $user;
    }

    /**
     * Update an existing user
     * Validates data and checks for duplicates before updating
     * 
     * @param int $id User ID
     * @param array $data Updated user data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated user data (without password_hash)
     * @throws NotFoundException If user not found
     * @throws ValidationException If validation fails or email/username already exists
     * @throws UnauthorizedException If user tries to update another user's data without permission
     */
    public function update($id, $data, $currentUserId = null)
    {
        // Check if user exists
        $user = $this->userRepository->getById($id);
        if (!$user) {
            throw new NotFoundException('User not found');
        }

        // Authorization check: users can only update their own data unless they're admin
        // You can enhance this with role-based checks
        if ($currentUserId && $currentUserId != $id) {
            // Check if current user is admin (role_id = 1)
            $currentUser = $this->userRepository->getById($currentUserId);
            if (!$currentUser || $currentUser['role_id'] != 1) {
                throw new UnauthorizedException('You can only update your own profile');
            }
        }

        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'full_name' => 'min:2|max:120',
            'email' => 'email|max:120',
            'password' => 'min:6',
            'username' => 'max:80',
            'bio' => '',
            'university' => 'max:120',
            'profile_picture_url' => 'max:255',
            'profile_photo' => 'max:255' // Alias for profile_picture_url
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // If email is being updated, check if new email already exists
        if (isset($data['email']) && $data['email'] !== $user['email']) {
            $existing = $this->userRepository->getByEmail($data['email']);
            if ($existing) {
                throw new ValidationException('Email already exists', [
                    'email' => ['Email already exists']
                ]);
            }
        }

        // If username is being updated, check if new username already exists
        if (isset($data['username']) && $data['username'] !== $user['username']) {
            if (!empty($data['username'])) {
                $existing = $this->userRepository->getByUsername($data['username']);
                if ($existing) {
                    throw new ValidationException('Username already exists', [
                        'username' => ['Username already exists']
                    ]);
                }
            }
        }

        // Hash password if provided
        if (isset($data['password'])) {
            $data['password_hash'] = password_hash($data['password'], PASSWORD_DEFAULT);
            unset($data['password']);
        }

        // Handle field aliases (no longer needed as we use 'university' directly)
        if (isset($data['profile_photo'])) {
            $data['profile_picture_url'] = $data['profile_photo'];
            unset($data['profile_photo']);
        }

        // Filter out non-database fields
        // Only include fields that exist in the users table
        $allowedFields = [
            'full_name', 'username', 'email', 'password_hash', 'profile_picture_url',
            'bio', 'headline', 'university', 'status', 'is_verified', 'last_login',
            'is_online', 'last_seen', 'role_id', 'updated_by'
        ];
        $userData = array_intersect_key($data, array_flip($allowedFields));
        
        // Remove any null values that shouldn't be updated
        $userData = array_filter($userData, function($value) {
            return $value !== null && !is_array($value) && !is_object($value);
        });

        // Set updated_by if currentUserId is provided
        if ($currentUserId) {
            $userData['updated_by'] = $currentUserId;
        }

        // Update the user
        $updatedUser = $this->userRepository->update($id, $userData);
        
        // Remove password_hash before returning
        unset($updatedUser['password_hash']);
        
        // Attach role data
        $updatedUser = $this->userRepository->attachRole($updatedUser);
        
        // Map profile_picture_url to profile_photo for frontend compatibility
        if (isset($updatedUser['profile_picture_url'])) {
            $updatedUser['profile_photo'] = $updatedUser['profile_picture_url'];
        }
        
        return $updatedUser;
    }

    /**
     * Delete a user (soft delete)
     * 
     * @param int $id User ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If user not found
     * @throws UnauthorizedException If user tries to delete without permission
     */
    public function delete($id, $currentUserId = null)
    {
        // Check if user exists
        $user = $this->userRepository->getById($id);
        if (!$user) {
            throw new NotFoundException('User not found');
        }

        // Authorization check: only admins can delete users
        if ($currentUserId) {
            $currentUser = $this->userRepository->getById($currentUserId);
            if (!$currentUser || $currentUser['role_id'] != 1) {
                throw new UnauthorizedException('Only administrators can delete users');
            }
        }

        // Soft delete the user
        return $this->userRepository->delete($id);
    }

    /**
     * Update user's last login timestamp
     * 
     * @param int $id User ID
     */
    public function updateLastLogin($id)
    {
        $this->userRepository->update($id, [
            'last_login' => date('Y-m-d H:i:s')
        ]);
    }

    /**
     * Update user's online status
     * 
     * @param int $id User ID
     * @param bool $isOnline Online status
     */
    public function updateOnlineStatus($id, $isOnline)
    {
        $data = [
            'is_online' => $isOnline
        ];
        
        if (!$isOnline) {
            $data['last_seen'] = date('Y-m-d H:i:s');
        }
        
        $this->userRepository->update($id, $data);
    }
}

