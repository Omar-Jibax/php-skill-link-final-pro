<?php

namespace App\Models;

use App\Core\Model;

/**
 * Project Model
 * Handles all database operations for the projects table
 * This table stores project information
 */
class Project extends Model
{
    // Table name in database
    protected $table = 'projects';
    
    // Primary key column name
    protected $primaryKey = 'id';

    /**
     * Find projects by owner_id
     * 
     * @param int $ownerId Owner user ID
     * @return array List of projects
     */
    public function findByOwnerId($ownerId)
    {
        return $this->where('owner_id', $ownerId);
    }

    /**
     * Find projects by status
     * 
     * @param string $status Project status (ongoing, completed, cancelled)
     * @return array List of projects
     */
    public function findByStatus($status)
    {
        return $this->where('status', $status);
    }

    /**
     * Find projects by visibility
     * 
     * @param string $visibility Project visibility (public, private, team)
     * @return array List of projects
     */
    public function findByVisibility($visibility)
    {
        return $this->where('visibility', $visibility);
    }

    /**
     * Find public projects
     * 
     * @return array List of public projects
     */
    public function findPublicProjects()
    {
        return $this->findByVisibility('public');
    }
}




