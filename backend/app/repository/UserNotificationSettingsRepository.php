<?php

namespace App\Repository;

use App\Models\UserNotificationSettings;
use App\Models\User;

/**
 * UserNotificationSettings Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to user notification settings
 */
class UserNotificationSettingsRepository
{
    private $userNotificationSettingsModel;

    /**
     * Constructor - Initialize the UserNotificationSettings model
     */
    public function __construct()
    {
        $this->userNotificationSettingsModel = new UserNotificationSettings();
    }

    /**
     * Get all user notification settings from database
     * 
     * @return array List of all user notification settings
     */
    public function getAll()
    {
        return $this->userNotificationSettingsModel->all();
    }

    /**
     * Get a single notification settings by ID
     * 
     * @param int $id Notification settings ID
     * @return array|null Notification settings data or null if not found
     */
    public function getById($id)
    {
        return $this->userNotificationSettingsModel->find($id);
    }

    /**
     * Get notification settings by user_id
     * Since user_id is unique, this returns a single record
     * 
     * @param int $userId User ID
     * @return array|null Notification settings data or null if not found
     */
    public function getByUserId($userId)
    {
        return $this->userNotificationSettingsModel->findByUserId($userId);
    }

    /**
     * Create a new notification settings
     * 
     * @param array $data Notification settings data (must include 'user_id')
     * @return array Created notification settings data
     */
    public function create($data)
    {
        return $this->userNotificationSettingsModel->create($data);
    }

    /**
     * Update an existing notification settings
     * 
     * @param int $id Notification settings ID
     * @param array $data Updated notification settings data
     * @return array Updated notification settings data
     */
    public function update($id, $data)
    {
        return $this->userNotificationSettingsModel->update($id, $data);
    }

    /**
     * Update notification settings by user_id
     * 
     * @param int $userId User ID
     * @param array $data Updated notification settings data
     * @return array Updated notification settings data
     */
    public function updateByUserId($userId, $data)
    {
        $settings = $this->getByUserId($userId);
        if (!$settings) {
            return null;
        }
        return $this->update($settings['id'], $data);
    }

    /**
     * Delete notification settings
     * 
     * @param int $id Notification settings ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->userNotificationSettingsModel->delete($id);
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
     * Attach user data to notification settings
     * 
     * @param array $settings Notification settings data
     * @return array Notification settings data with user information
     */
    public function attachUser($settings)
    {
        // Attach user data
        if (isset($settings['user_id'])) {
            $user = $this->getUserById($settings['user_id']);
            if ($user) {
                unset($user['password_hash']); // Remove password for security
                $settings['user'] = $user;
            } else {
                $settings['user'] = null;
            }
        }

        return $settings;
    }

    /**
     * Attach user data to multiple notification settings
     * 
     * @param array $settingsList Array of notification settings data
     * @return array Array of notification settings with user information
     */
    public function attachUsersToMany($settingsList)
    {
        return array_map([$this, 'attachUser'], $settingsList);
    }
}




