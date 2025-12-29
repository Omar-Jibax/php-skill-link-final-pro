<?php

namespace App\Models;

use App\Core\Model;

/**
 * UserPrivacySettings Model
 * Handles all database operations for the user_privacy_settings table
 * This table stores privacy preferences for each user (one-to-one relationship)
 */
class UserPrivacySettings extends Model
{
    // Table name in database
    protected $table = 'user_privacy_settings';
    
    // Primary key column name
    protected $primaryKey = 'id';

    /**
     * Find privacy settings by user_id
     * Since user_id is unique, this returns a single record
     * 
     * @param int $userId User ID
     * @return array|null Returns privacy settings data or null if not found
     */
    public function findByUserId($userId)
    {
        $result = $this->where('user_id', $userId);
        return $result ? $result[0] : null;
    }
}




