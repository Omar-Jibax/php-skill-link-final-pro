<?php

namespace App\Services;

use App\Repository\UserSocialLinkRepository;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;

/**
 * UserSocialLink Service
 * Contains business logic for user social link operations
 * Handles validation and data processing before database operations
 */
class UserSocialLinkService
{
    private $userSocialLinkRepository;

    /**
     * Constructor - Initialize the UserSocialLink repository
     */
    public function __construct()
    {
        $this->userSocialLinkRepository = new UserSocialLinkRepository();
    }

    /**
     * Get all user social links
     * 
     * @return array List of all user social links (with user data)
     */
    public function getAll()
    {
        $userSocialLinks = $this->userSocialLinkRepository->getAll();
        return $this->userSocialLinkRepository->attachUsersToMany($userSocialLinks);
    }

    /**
     * Get a single user social link by ID
     * 
     * @param int $id UserSocialLink ID
     * @return array UserSocialLink data (with user data)
     * @throws NotFoundException If user social link not found
     */
    public function getById($id)
    {
        $userSocialLink = $this->userSocialLinkRepository->getById($id);
        
        if (!$userSocialLink) {
            throw new NotFoundException('User social link not found');
        }
        
        // Attach user data
        $userSocialLink = $this->userSocialLinkRepository->attachUser($userSocialLink);
        
        return $userSocialLink;
    }

    /**
     * Get all social links for a specific user
     * 
     * @param int $userId User ID
     * @return array List of user social links
     */
    public function getByUserId($userId)
    {
        $userSocialLinks = $this->userSocialLinkRepository->getByUserId($userId);
        return $this->userSocialLinkRepository->attachUsersToMany($userSocialLinks);
    }

    /**
     * Get all users with a specific platform
     * 
     * @param string $platform Platform name
     * @return array List of user social links (with user data)
     */
    public function getByPlatform($platform)
    {
        $userSocialLinks = $this->userSocialLinkRepository->getByPlatform($platform);
        return $this->userSocialLinkRepository->attachUsersToMany($userSocialLinks);
    }

    /**
     * Create a new user social link
     * Validates data and checks for duplicates before creating
     * 
     * @param array $data UserSocialLink data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Created user social link data (with user data)
     * @throws ValidationException If validation fails or duplicate exists
     * @throws UnauthorizedException If user tries to add link for another user
     */
    public function create($data, $currentUserId = null)
    {
        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'user_id' => 'required|numeric',
            'platform' => 'required|min:2|max:50',
            'url' => 'required|max:500'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate URL format
        if (isset($data['url']) && !filter_var($data['url'], FILTER_VALIDATE_URL)) {
            throw new ValidationException('Invalid URL format', [
                'url' => ['URL must be a valid URL format']
            ]);
        }

        // Authorization check: users can only add links to their own profile
        if ($currentUserId && $currentUserId != $data['user_id']) {
            throw new UnauthorizedException('You can only add social links to your own profile');
        }

        // Check if user exists
        $user = $this->userSocialLinkRepository->getUserById($data['user_id']);
        if (!$user) {
            throw new NotFoundException('User not found');
        }

        // Check if user already has this platform (unique constraint)
        $existing = $this->userSocialLinkRepository->getByUserAndPlatform($data['user_id'], $data['platform']);
        if ($existing) {
            throw new ValidationException('User already has a link for this platform. Use update to change the URL.', [
                'platform' => ['User already has a link for this platform']
            ]);
        }

        // Create the user social link
        $userSocialLink = $this->userSocialLinkRepository->create($data);
        
        // Attach user data
        $userSocialLink = $this->userSocialLinkRepository->attachUser($userSocialLink);
        
        return $userSocialLink;
    }

    /**
     * Update an existing user social link
     * Validates data before updating
     * 
     * @param int $id UserSocialLink ID
     * @param array $data Updated user social link data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated user social link data (with user data)
     * @throws NotFoundException If user social link not found
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to update another user's link
     */
    public function update($id, $data, $currentUserId = null)
    {
        // Check if user social link exists
        $userSocialLink = $this->userSocialLinkRepository->getById($id);
        if (!$userSocialLink) {
            throw new NotFoundException('User social link not found');
        }

        // Authorization check: users can only update their own links
        if ($currentUserId && $currentUserId != $userSocialLink['user_id']) {
            throw new UnauthorizedException('You can only update your own social links');
        }

        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'platform' => 'min:2|max:50',
            'url' => 'max:500'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate URL format if provided
        if (isset($data['url']) && !filter_var($data['url'], FILTER_VALIDATE_URL)) {
            throw new ValidationException('Invalid URL format', [
                'url' => ['URL must be a valid URL format']
            ]);
        }

        // If platform is being updated, check if new platform already exists for this user
        if (isset($data['platform']) && $data['platform'] !== $userSocialLink['platform']) {
            $existing = $this->userSocialLinkRepository->getByUserAndPlatform($userSocialLink['user_id'], $data['platform']);
            if ($existing) {
                throw new ValidationException('User already has a link for this platform', [
                    'platform' => ['User already has a link for this platform']
                ]);
            }
        }

        // Update the user social link
        $updatedUserSocialLink = $this->userSocialLinkRepository->update($id, $data);
        
        // Attach user data
        $updatedUserSocialLink = $this->userSocialLinkRepository->attachUser($updatedUserSocialLink);
        
        return $updatedUserSocialLink;
    }

    /**
     * Delete a user social link
     * 
     * @param int $id UserSocialLink ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If user social link not found
     * @throws UnauthorizedException If user tries to delete another user's link
     */
    public function delete($id, $currentUserId = null)
    {
        // Check if user social link exists
        $userSocialLink = $this->userSocialLinkRepository->getById($id);
        if (!$userSocialLink) {
            throw new NotFoundException('User social link not found');
        }

        // Authorization check: users can only delete their own links
        if ($currentUserId && $currentUserId != $userSocialLink['user_id']) {
            throw new UnauthorizedException('You can only delete your own social links');
        }

        // Delete the user social link
        return $this->userSocialLinkRepository->delete($id);
    }
}





