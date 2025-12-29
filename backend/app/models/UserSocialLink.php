<?php

namespace App\Models;

use App\Core\Model;
use App\Core\Database;

/**
 * UserSocialLink Model
 * Handles all database operations for the user_social_links table
 * This table stores social media links for users
 */
class UserSocialLink extends Model
{
    // Table name in database
    protected $table = 'user_social_links';
    
    // Primary key column name
    protected $primaryKey = 'id';

    /**
     * Find user social link by user_id and platform
     * Useful for checking if a user already has a link for a platform
     * 
     * @param int $userId User ID
     * @param string $platform Platform name
     * @return array|null Returns user social link data or null if not found
     */
    public function findByUserAndPlatform($userId, $platform)
    {
        $db = Database::getInstance();
        $stmt = $db->prepare("SELECT * FROM {$this->table} WHERE user_id = ? AND platform = ?");
        $stmt->execute([$userId, $platform]);
        return $stmt->fetch(\PDO::FETCH_ASSOC);
    }

    /**
     * Find all social links for a specific user
     * 
     * @param int $userId User ID
     * @return array List of user social links
     */
    public function findByUserId($userId)
    {
        return $this->where('user_id', $userId);
    }

    /**
     * Find all users with a specific platform
     * 
     * @param string $platform Platform name
     * @return array List of user social links
     */
    public function findByPlatform($platform)
    {
        return $this->where('platform', $platform);
    }
}





