<?php

namespace App\Services;

use App\Repository\UserPrivacySettingsRepository;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;

/**
 * UserPrivacySettings Service
 * Contains business logic for user privacy settings operations
 * Handles validation and data processing before database operations
 */
class UserPrivacySettingsService
{
    private $userPrivacySettingsRepository;

    /**
     * Constructor - Initialize the UserPrivacySettings repository
     */
    public function __construct()
    {
        $this->userPrivacySettingsRepository = new UserPrivacySettingsRepository();
    }

    /**
     * Get all user privacy settings
     * 
     * @return array List of all user privacy settings (with user data)
     */
    public function getAll()
    {
        $settingsList = $this->userPrivacySettingsRepository->getAll();
        return $this->userPrivacySettingsRepository->attachUsersToMany($settingsList);
    }

    /**
     * Get a single privacy settings by ID
     * 
     * @param int $id Privacy settings ID
     * @return array Privacy settings data (with user data)
     * @throws NotFoundException If privacy settings not found
     */
    public function getById($id)
    {
        $settings = $this->userPrivacySettingsRepository->getById($id);
        
        if (!$settings) {
            throw new NotFoundException('Privacy settings not found');
        }
        
        // Attach user data
        $settings = $this->userPrivacySettingsRepository->attachUser($settings);
        
        return $settings;
    }

    /**
     * Get privacy settings by user_id
     * 
     * @param int $userId User ID
     * @return array|null Privacy settings data (with user data) or null if not found
     */
    public function getByUserId($userId)
    {
        $settings = $this->userPrivacySettingsRepository->getByUserId($userId);
        
        if (!$settings) {
            return null;
        }
        
        // Attach user data
        $settings = $this->userPrivacySettingsRepository->attachUser($settings);
        
        return $settings;
    }

    /**
     * Create or update privacy settings for a user
     * Since user_id is unique, this will create if not exists, or update if exists
     * 
     * @param array $data Privacy settings data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Created or updated privacy settings data (with user data)
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to create settings for another user
     */
    public function createOrUpdate($data, $currentUserId = null)
    {
        // Validate input data
        // Note: Boolean fields (find_by_email, show_skills, show_interests) don't need numeric validation
        // They accept true/false/1/0 and will be converted to boolean later
        $errors = ValidationHelper::validate($data, [
            'user_id' => 'required|numeric',
            'profile_visibility' => 'max:20',
            'mentorship_availability' => 'max:20'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate profile_visibility enum
        if (isset($data['profile_visibility'])) {
            $allowedVisibility = ['public', 'connections_only', 'private'];
            if (!in_array($data['profile_visibility'], $allowedVisibility)) {
                throw new ValidationException('Invalid profile visibility value', [
                    'profile_visibility' => ['Profile visibility must be: public, connections_only, or private']
                ]);
            }
        }

        // Validate mentorship_availability enum
        if (isset($data['mentorship_availability'])) {
            $allowedAvailability = ['available', 'taking_a_break', 'unavailable'];
            if (!in_array($data['mentorship_availability'], $allowedAvailability)) {
                throw new ValidationException('Invalid mentorship availability value', [
                    'mentorship_availability' => ['Mentorship availability must be: available, taking_a_break, or unavailable']
                ]);
            }
        }

        // Authorization check: users can only manage their own settings
        if ($currentUserId && $currentUserId != $data['user_id']) {
            throw new UnauthorizedException('You can only manage your own privacy settings');
        }

        // Check if user exists
        $user = $this->userPrivacySettingsRepository->getUserById($data['user_id']);
        if (!$user) {
            throw new NotFoundException('User not found');
        }

        // Check if settings already exist for this user
        $existing = $this->userPrivacySettingsRepository->getByUserId($data['user_id']);

        // Convert boolean values (0/1) to proper boolean
        $booleanFields = ['find_by_email', 'show_skills', 'show_interests'];
        foreach ($booleanFields as $field) {
            if (isset($data[$field])) {
                $data[$field] = (bool)$data[$field];
            }
        }

        if ($existing) {
            // Update existing settings
            $settings = $this->userPrivacySettingsRepository->update($existing['id'], $data);
        } else {
            // Set default values if not provided
            if (!isset($data['profile_visibility'])) {
                $data['profile_visibility'] = 'public';
            }
            if (!isset($data['find_by_email'])) {
                $data['find_by_email'] = true;
            }
            if (!isset($data['show_skills'])) {
                $data['show_skills'] = true;
            }
            if (!isset($data['show_interests'])) {
                $data['show_interests'] = true;
            }
            if (!isset($data['mentorship_availability'])) {
                $data['mentorship_availability'] = 'available';
            }

            // Create new settings
            $settings = $this->userPrivacySettingsRepository->create($data);
        }
        
        // Attach user data
        $settings = $this->userPrivacySettingsRepository->attachUser($settings);
        
        return $settings;
    }

    /**
     * Create privacy settings for a user
     * 
     * @param array $data Privacy settings data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Created privacy settings data (with user data)
     * @throws ValidationException If validation fails or settings already exist
     * @throws UnauthorizedException If user tries to create settings for another user
     */
    public function create($data, $currentUserId = null)
    {
        // Validate input data
        // Note: Boolean fields (find_by_email, show_skills, show_interests) don't need numeric validation
        // They accept true/false/1/0 and will be converted to boolean later
        $errors = ValidationHelper::validate($data, [
            'user_id' => 'required|numeric',
            'profile_visibility' => 'max:20',
            'mentorship_availability' => 'max:20'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate profile_visibility enum
        if (isset($data['profile_visibility'])) {
            $allowedVisibility = ['public', 'connections_only', 'private'];
            if (!in_array($data['profile_visibility'], $allowedVisibility)) {
                throw new ValidationException('Invalid profile visibility value', [
                    'profile_visibility' => ['Profile visibility must be: public, connections_only, or private']
                ]);
            }
        }

        // Validate mentorship_availability enum
        if (isset($data['mentorship_availability'])) {
            $allowedAvailability = ['available', 'taking_a_break', 'unavailable'];
            if (!in_array($data['mentorship_availability'], $allowedAvailability)) {
                throw new ValidationException('Invalid mentorship availability value', [
                    'mentorship_availability' => ['Mentorship availability must be: available, taking_a_break, or unavailable']
                ]);
            }
        }

        // Authorization check: users can only create their own settings
        if ($currentUserId && $currentUserId != $data['user_id']) {
            throw new UnauthorizedException('You can only create your own privacy settings');
        }

        // Check if user exists
        $user = $this->userPrivacySettingsRepository->getUserById($data['user_id']);
        if (!$user) {
            throw new NotFoundException('User not found');
        }

        // Check if settings already exist (user_id is unique)
        $existing = $this->userPrivacySettingsRepository->getByUserId($data['user_id']);
        if ($existing) {
            throw new ValidationException('Privacy settings already exist for this user. Use update instead.', [
                'user_id' => ['Privacy settings already exist for this user']
            ]);
        }

        // Convert boolean values
        $booleanFields = ['find_by_email', 'show_skills', 'show_interests'];
        foreach ($booleanFields as $field) {
            if (isset($data[$field])) {
                $data[$field] = (bool)$data[$field];
            } else {
                // Set default to true if not provided
                $data[$field] = true;
            }
        }

        // Set default enum values if not provided
        if (!isset($data['profile_visibility'])) {
            $data['profile_visibility'] = 'public';
        }
        if (!isset($data['mentorship_availability'])) {
            $data['mentorship_availability'] = 'available';
        }

        // Create the privacy settings
        $settings = $this->userPrivacySettingsRepository->create($data);
        
        // Attach user data
        $settings = $this->userPrivacySettingsRepository->attachUser($settings);
        
        return $settings;
    }

    /**
     * Update an existing privacy settings
     * 
     * @param int $id Privacy settings ID
     * @param array $data Updated privacy settings data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated privacy settings data (with user data)
     * @throws NotFoundException If privacy settings not found
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to update another user's settings
     */
    public function update($id, $data, $currentUserId = null)
    {
        // Check if privacy settings exists
        $settings = $this->userPrivacySettingsRepository->getById($id);
        if (!$settings) {
            throw new NotFoundException('Privacy settings not found');
        }

        // Authorization check: users can only update their own settings
        if ($currentUserId && $currentUserId != $settings['user_id']) {
            throw new UnauthorizedException('You can only update your own privacy settings');
        }

        // Validate input data
        // Note: Boolean fields don't need validation - they accept true/false/1/0
        $errors = ValidationHelper::validate($data, [
            'profile_visibility' => 'max:20',
            'mentorship_availability' => 'max:20'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate profile_visibility enum if provided
        if (isset($data['profile_visibility'])) {
            $allowedVisibility = ['public', 'connections_only', 'private'];
            if (!in_array($data['profile_visibility'], $allowedVisibility)) {
                throw new ValidationException('Invalid profile visibility value', [
                    'profile_visibility' => ['Profile visibility must be: public, connections_only, or private']
                ]);
            }
        }

        // Validate mentorship_availability enum if provided
        if (isset($data['mentorship_availability'])) {
            $allowedAvailability = ['available', 'taking_a_break', 'unavailable'];
            if (!in_array($data['mentorship_availability'], $allowedAvailability)) {
                throw new ValidationException('Invalid mentorship availability value', [
                    'mentorship_availability' => ['Mentorship availability must be: available, taking_a_break, or unavailable']
                ]);
            }
        }

        // Convert boolean values
        $booleanFields = ['find_by_email', 'show_skills', 'show_interests'];
        foreach ($booleanFields as $field) {
            if (isset($data[$field])) {
                $data[$field] = (bool)$data[$field];
            }
        }

        // Update the privacy settings
        $updatedSettings = $this->userPrivacySettingsRepository->update($id, $data);
        
        // Attach user data
        $updatedSettings = $this->userPrivacySettingsRepository->attachUser($updatedSettings);
        
        return $updatedSettings;
    }

    /**
     * Update privacy settings by user_id
     * 
     * @param int $userId User ID
     * @param array $data Updated privacy settings data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated privacy settings data (with user data)
     * @throws NotFoundException If privacy settings not found
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to update another user's settings
     */
    public function updateByUserId($userId, $data, $currentUserId = null)
    {
        // Check if privacy settings exists
        $settings = $this->userPrivacySettingsRepository->getByUserId($userId);
        if (!$settings) {
            throw new NotFoundException('Privacy settings not found for this user');
        }

        // Authorization check: users can only update their own settings
        if ($currentUserId && $currentUserId != $userId) {
            throw new UnauthorizedException('You can only update your own privacy settings');
        }

        // Validate input data
        // Note: Boolean fields don't need validation - they accept true/false/1/0
        $errors = ValidationHelper::validate($data, [
            'profile_visibility' => 'max:20',
            'mentorship_availability' => 'max:20'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate profile_visibility enum if provided
        if (isset($data['profile_visibility'])) {
            $allowedVisibility = ['public', 'connections_only', 'private'];
            if (!in_array($data['profile_visibility'], $allowedVisibility)) {
                throw new ValidationException('Invalid profile visibility value', [
                    'profile_visibility' => ['Profile visibility must be: public, connections_only, or private']
                ]);
            }
        }

        // Validate mentorship_availability enum if provided
        if (isset($data['mentorship_availability'])) {
            $allowedAvailability = ['available', 'taking_a_break', 'unavailable'];
            if (!in_array($data['mentorship_availability'], $allowedAvailability)) {
                throw new ValidationException('Invalid mentorship availability value', [
                    'mentorship_availability' => ['Mentorship availability must be: available, taking_a_break, or unavailable']
                ]);
            }
        }

        // Convert boolean values
        $booleanFields = ['find_by_email', 'show_skills', 'show_interests'];
        foreach ($booleanFields as $field) {
            if (isset($data[$field])) {
                $data[$field] = (bool)$data[$field];
            }
        }

        // Update the privacy settings
        $updatedSettings = $this->userPrivacySettingsRepository->updateByUserId($userId, $data);
        
        // Attach user data
        $updatedSettings = $this->userPrivacySettingsRepository->attachUser($updatedSettings);
        
        return $updatedSettings;
    }

    /**
     * Delete privacy settings
     * 
     * @param int $id Privacy settings ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If privacy settings not found
     * @throws UnauthorizedException If user tries to delete another user's settings
     */
    public function delete($id, $currentUserId = null)
    {
        // Check if privacy settings exists
        $settings = $this->userPrivacySettingsRepository->getById($id);
        if (!$settings) {
            throw new NotFoundException('Privacy settings not found');
        }

        // Authorization check: users can only delete their own settings
        if ($currentUserId && $currentUserId != $settings['user_id']) {
            throw new UnauthorizedException('You can only delete your own privacy settings');
        }

        // Delete the privacy settings
        return $this->userPrivacySettingsRepository->delete($id);
    }
}

