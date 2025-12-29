<?php

namespace App\Repository;

use App\Models\UserPrivacySettings;
use App\Models\User;

/**
 * UserPrivacySettings Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to user privacy settings
 */
class UserPrivacySettingsRepository
{
    private $userPrivacySettingsModel;

    /**
     * Constructor - Initialize the UserPrivacySettings model
     */
    public function __construct()
    {
        $this->userPrivacySettingsModel = new UserPrivacySettings();
    }

    /**
     * Get all user privacy settings from database
     * 
     * @return array List of all user privacy settings
     */
    public function getAll()
    {
        return $this->userPrivacySettingsModel->all();
    }

    /**
     * Get a single privacy settings by ID
     * 
     * @param int $id Privacy settings ID
     * @return array|null Privacy settings data or null if not found
     */
    public function getById($id)
    {
        return $this->userPrivacySettingsModel->find($id);
    }

    /**
     * Get privacy settings by user_id
     * Since user_id is unique, this returns a single record
     * 
     * @param int $userId User ID
     * @return array|null Privacy settings data or null if not found
     */
    public function getByUserId($userId)
    {
        return $this->userPrivacySettingsModel->findByUserId($userId);
    }

    /**
     * Create a new privacy settings
     * 
     * @param array $data Privacy settings data (must include 'user_id')
     * @return array Created privacy settings data
     */
    public function create($data)
    {
        return $this->userPrivacySettingsModel->create($data);
    }

    /**
     * Update an existing privacy settings
     * 
     * @param int $id Privacy settings ID
     * @param array $data Updated privacy settings data
     * @return array Updated privacy settings data
     */
    public function update($id, $data)
    {
        return $this->userPrivacySettingsModel->update($id, $data);
    }

    /**
     * Update privacy settings by user_id
     * 
     * @param int $userId User ID
     * @param array $data Updated privacy settings data
     * @return array Updated privacy settings data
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
     * Delete privacy settings
     * 
     * @param int $id Privacy settings ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->userPrivacySettingsModel->delete($id);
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
     * Attach user data to privacy settings
     * 
     * @param array $settings Privacy settings data
     * @return array Privacy settings data with user information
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
     * Attach user data to multiple privacy settings
     * 
     * @param array $settingsList Array of privacy settings data
     * @return array Array of privacy settings with user information
     */
    public function attachUsersToMany($settingsList)
    {
        return array_map([$this, 'attachUser'], $settingsList);
    }
}




