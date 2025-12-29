<?php

namespace App\Services;

use App\Repository\UserNotificationSettingsRepository;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;

/**
 * UserNotificationSettings Service
 * Contains business logic for user notification settings operations
 * Handles validation and data processing before database operations
 */
class UserNotificationSettingsService
{
    private $userNotificationSettingsRepository;

    /**
     * Constructor - Initialize the UserNotificationSettings repository
     */
    public function __construct()
    {
        $this->userNotificationSettingsRepository = new UserNotificationSettingsRepository();
    }

    /**
     * Get all user notification settings
     * 
     * @return array List of all user notification settings (with user data)
     */
    public function getAll()
    {
        $settingsList = $this->userNotificationSettingsRepository->getAll();
        return $this->userNotificationSettingsRepository->attachUsersToMany($settingsList);
    }

    /**
     * Get a single notification settings by ID
     * 
     * @param int $id Notification settings ID
     * @return array Notification settings data (with user data)
     * @throws NotFoundException If notification settings not found
     */
    public function getById($id)
    {
        $settings = $this->userNotificationSettingsRepository->getById($id);
        
        if (!$settings) {
            throw new NotFoundException('Notification settings not found');
        }
        
        // Attach user data
        $settings = $this->userNotificationSettingsRepository->attachUser($settings);
        
        return $settings;
    }

    /**
     * Get notification settings by user_id
     * 
     * @param int $userId User ID
     * @return array|null Notification settings data (with user data) or null if not found
     */
    public function getByUserId($userId)
    {
        $settings = $this->userNotificationSettingsRepository->getByUserId($userId);
        
        if (!$settings) {
            return null;
        }
        
        // Attach user data
        $settings = $this->userNotificationSettingsRepository->attachUser($settings);
        
        return $settings;
    }

    /**
     * Create or update notification settings for a user
     * Since user_id is unique, this will create if not exists, or update if exists
     * 
     * @param array $data Notification settings data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Created or updated notification settings data (with user data)
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to create settings for another user
     */
    public function createOrUpdate($data, $currentUserId = null)
    {
        // Validate input data
        // Note: Boolean fields (new_messages, weekly_summary, etc.) don't need numeric validation
        // They accept true/false/1/0 and will be converted to boolean later
        $errors = ValidationHelper::validate($data, [
            'user_id' => 'required|numeric'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Authorization check: users can only manage their own settings
        if ($currentUserId && $currentUserId != $data['user_id']) {
            throw new UnauthorizedException('You can only manage your own notification settings');
        }

        // Check if user exists
        $user = $this->userNotificationSettingsRepository->getUserById($data['user_id']);
        if (!$user) {
            throw new NotFoundException('User not found');
        }

        // Check if settings already exist for this user
        $existing = $this->userNotificationSettingsRepository->getByUserId($data['user_id']);

        // Convert boolean values (0/1) to proper boolean
        $booleanFields = ['new_messages', 'weekly_summary', 'mentorship_requests', 'project_invitations', 'skill_matches'];
        foreach ($booleanFields as $field) {
            if (isset($data[$field])) {
                $data[$field] = (bool)$data[$field];
            }
        }

        if ($existing) {
            // Update existing settings
            $settings = $this->userNotificationSettingsRepository->update($existing['id'], $data);
        } else {
            // Set default values if not provided
            if (!isset($data['new_messages'])) {
                $data['new_messages'] = true;
            }
            if (!isset($data['weekly_summary'])) {
                $data['weekly_summary'] = true;
            }
            if (!isset($data['mentorship_requests'])) {
                $data['mentorship_requests'] = true;
            }
            if (!isset($data['project_invitations'])) {
                $data['project_invitations'] = true;
            }
            if (!isset($data['skill_matches'])) {
                $data['skill_matches'] = true;
            }

            // Create new settings
            $settings = $this->userNotificationSettingsRepository->create($data);
        }
        
        // Attach user data
        $settings = $this->userNotificationSettingsRepository->attachUser($settings);
        
        return $settings;
    }

    /**
     * Create notification settings for a user
     * 
     * @param array $data Notification settings data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Created notification settings data (with user data)
     * @throws ValidationException If validation fails or settings already exist
     * @throws UnauthorizedException If user tries to create settings for another user
     */
    public function create($data, $currentUserId = null)
    {
        // Validate input data
        // Note: Boolean fields (new_messages, weekly_summary, etc.) don't need numeric validation
        // They accept true/false/1/0 and will be converted to boolean later
        $errors = ValidationHelper::validate($data, [
            'user_id' => 'required|numeric'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Authorization check: users can only create their own settings
        if ($currentUserId && $currentUserId != $data['user_id']) {
            throw new UnauthorizedException('You can only create your own notification settings');
        }

        // Check if user exists
        $user = $this->userNotificationSettingsRepository->getUserById($data['user_id']);
        if (!$user) {
            throw new NotFoundException('User not found');
        }

        // Check if settings already exist (user_id is unique)
        $existing = $this->userNotificationSettingsRepository->getByUserId($data['user_id']);
        if ($existing) {
            throw new ValidationException('Notification settings already exist for this user. Use update instead.', [
                'user_id' => ['Notification settings already exist for this user']
            ]);
        }

        // Convert boolean values
        $booleanFields = ['new_messages', 'weekly_summary', 'mentorship_requests', 'project_invitations', 'skill_matches'];
        foreach ($booleanFields as $field) {
            if (isset($data[$field])) {
                $data[$field] = (bool)$data[$field];
            } else {
                // Set default to true if not provided
                $data[$field] = true;
            }
        }

        // Create the notification settings
        $settings = $this->userNotificationSettingsRepository->create($data);
        
        // Attach user data
        $settings = $this->userNotificationSettingsRepository->attachUser($settings);
        
        return $settings;
    }

    /**
     * Update an existing notification settings
     * 
     * @param int $id Notification settings ID
     * @param array $data Updated notification settings data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated notification settings data (with user data)
     * @throws NotFoundException If notification settings not found
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to update another user's settings
     */
    public function update($id, $data, $currentUserId = null)
    {
        // Check if notification settings exists
        $settings = $this->userNotificationSettingsRepository->getById($id);
        if (!$settings) {
            throw new NotFoundException('Notification settings not found');
        }

        // Authorization check: users can only update their own settings
        if ($currentUserId && $currentUserId != $settings['user_id']) {
            throw new UnauthorizedException('You can only update your own notification settings');
        }

        // Validate input data
        // Note: Boolean fields don't need validation - they accept true/false/1/0
        // No validation needed for optional boolean fields
        
        // Convert boolean values
        $booleanFields = ['new_messages', 'weekly_summary', 'mentorship_requests', 'project_invitations', 'skill_matches'];
        foreach ($booleanFields as $field) {
            if (isset($data[$field])) {
                $data[$field] = (bool)$data[$field];
            }
        }

        // Update the notification settings
        $updatedSettings = $this->userNotificationSettingsRepository->update($id, $data);
        
        // Attach user data
        $updatedSettings = $this->userNotificationSettingsRepository->attachUser($updatedSettings);
        
        return $updatedSettings;
    }

    /**
     * Update notification settings by user_id
     * 
     * @param int $userId User ID
     * @param array $data Updated notification settings data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated notification settings data (with user data)
     * @throws NotFoundException If notification settings not found
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to update another user's settings
     */
    public function updateByUserId($userId, $data, $currentUserId = null)
    {
        // Check if notification settings exists
        $settings = $this->userNotificationSettingsRepository->getByUserId($userId);
        if (!$settings) {
            throw new NotFoundException('Notification settings not found for this user');
        }

        // Authorization check: users can only update their own settings
        if ($currentUserId && $currentUserId != $userId) {
            throw new UnauthorizedException('You can only update your own notification settings');
        }

        // Validate input data
        // Note: Boolean fields don't need validation - they accept true/false/1/0
        // No validation needed for optional boolean fields
        
        // Convert boolean values
        $booleanFields = ['new_messages', 'weekly_summary', 'mentorship_requests', 'project_invitations', 'skill_matches'];
        foreach ($booleanFields as $field) {
            if (isset($data[$field])) {
                $data[$field] = (bool)$data[$field];
            }
        }

        // Update the notification settings
        $updatedSettings = $this->userNotificationSettingsRepository->updateByUserId($userId, $data);
        
        // Attach user data
        $updatedSettings = $this->userNotificationSettingsRepository->attachUser($updatedSettings);
        
        return $updatedSettings;
    }

    /**
     * Delete notification settings
     * 
     * @param int $id Notification settings ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If notification settings not found
     * @throws UnauthorizedException If user tries to delete another user's settings
     */
    public function delete($id, $currentUserId = null)
    {
        // Check if notification settings exists
        $settings = $this->userNotificationSettingsRepository->getById($id);
        if (!$settings) {
            throw new NotFoundException('Notification settings not found');
        }

        // Authorization check: users can only delete their own settings
        if ($currentUserId && $currentUserId != $settings['user_id']) {
            throw new UnauthorizedException('You can only delete your own notification settings');
        }

        // Delete the notification settings
        return $this->userNotificationSettingsRepository->delete($id);
    }
}

