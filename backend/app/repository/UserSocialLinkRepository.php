<?php

namespace App\Repository;

use App\Models\UserSocialLink;
use App\Models\User;

/**
 * UserSocialLink Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to user social links
 */
class UserSocialLinkRepository
{
    private $userSocialLinkModel;

    /**
     * Constructor - Initialize the UserSocialLink model
     */
    public function __construct()
    {
        $this->userSocialLinkModel = new UserSocialLink();
    }

    /**
     * Get all user social links from database
     * 
     * @return array List of all user social links
     */
    public function getAll()
    {
        return $this->userSocialLinkModel->all();
    }

    /**
     * Get a single user social link by ID
     * 
     * @param int $id UserSocialLink ID
     * @return array|null UserSocialLink data or null if not found
     */
    public function getById($id)
    {
        return $this->userSocialLinkModel->find($id);
    }

    /**
     * Get user social link by user_id and platform
     * 
     * @param int $userId User ID
     * @param string $platform Platform name
     * @return array|null UserSocialLink data or null if not found
     */
    public function getByUserAndPlatform($userId, $platform)
    {
        return $this->userSocialLinkModel->findByUserAndPlatform($userId, $platform);
    }

    /**
     * Get all social links for a specific user
     * 
     * @param int $userId User ID
     * @return array List of user social links
     */
    public function getByUserId($userId)
    {
        return $this->userSocialLinkModel->findByUserId($userId);
    }

    /**
     * Get all users with a specific platform
     * 
     * @param string $platform Platform name
     * @return array List of user social links
     */
    public function getByPlatform($platform)
    {
        return $this->userSocialLinkModel->findByPlatform($platform);
    }

    /**
     * Create a new user social link
     * 
     * @param array $data UserSocialLink data (must include 'user_id', 'platform', 'url')
     * @return array Created user social link data
     */
    public function create($data)
    {
        return $this->userSocialLinkModel->create($data);
    }

    /**
     * Update an existing user social link
     * 
     * @param int $id UserSocialLink ID
     * @param array $data Updated user social link data
     * @return array Updated user social link data
     */
    public function update($id, $data)
    {
        return $this->userSocialLinkModel->update($id, $data);
    }

    /**
     * Delete a user social link
     * 
     * @param int $id UserSocialLink ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->userSocialLinkModel->delete($id);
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
     * Attach user data to user social link
     * 
     * @param array $userSocialLink UserSocialLink data
     * @return array UserSocialLink data with user information
     */
    public function attachUser($userSocialLink)
    {
        // Attach user data
        if (isset($userSocialLink['user_id'])) {
            $user = $this->getUserById($userSocialLink['user_id']);
            if ($user) {
                unset($user['password_hash']); // Remove password for security
                $userSocialLink['user'] = $user;
            } else {
                $userSocialLink['user'] = null;
            }
        }

        return $userSocialLink;
    }

    /**
     * Attach user data to multiple user social links
     * 
     * @param array $userSocialLinks Array of user social link data
     * @return array Array of user social links with user information
     */
    public function attachUsersToMany($userSocialLinks)
    {
        return array_map([$this, 'attachUser'], $userSocialLinks);
    }
}





