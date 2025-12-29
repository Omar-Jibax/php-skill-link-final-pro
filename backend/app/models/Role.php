<?php

namespace App\Models;

use App\Core\Model;

/**
 * Role Model
 * Handles all database operations for the roles table
 */
class Role extends Model
{
    // Table name in database
    protected $table = 'roles';
    
    // Primary key column name
    protected $primaryKey = 'id';

    /**
     * Find role by name
     * Useful for checking if a role name already exists
     * 
     * @param string $name Role name to search for
     * @return array|null Returns role data or null if not found
     */
    public function findByName($name)
    {
        $result = $this->where('name', $name);
        return $result ? $result[0] : null;
    }

    /**
     * Find roles by role level
     * 
     * @param int $level Role level (1-3)
     * @return array List of roles with the specified level
     */
    public function findByLevel($level)
    {
        return $this->where('role_level', $level);
    }
}





