<?php

namespace App\Models;

use App\Core\Model;

/**
 * Skill Model
 * Handles all database operations for the skills table
 */
class Skill extends Model
{
    // Table name in database
    protected $table = 'skills';
    
    // Primary key column name
    protected $primaryKey = 'id';

    /**
     * Find skill by name
     * Useful for checking if a skill name already exists
     * 
     * @param string $name Skill name to search for
     * @return array|null Returns skill data or null if not found
     */
    public function findByName($name)
    {
        $result = $this->where('name', $name);
        return $result ? $result[0] : null;
    }

    /**
     * Find skills by category
     * 
     * @param string $category Skill category
     * @return array List of skills in the specified category
     */
    public function findByCategory($category)
    {
        return $this->where('category', $category);
    }
}





