<?php

namespace App\Repository;

use App\Models\Project;
use App\Models\User;

/**
 * Project Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to projects
 */
class ProjectRepository
{
    private $projectModel;

    /**
     * Constructor - Initialize the Project model
     */
    public function __construct()
    {
        $this->projectModel = new Project();
    }

    /**
     * Get all projects from database
     * 
     * @return array List of all projects
     */
    public function getAll()
    {
        return $this->projectModel->all();
    }

    /**
     * Get a single project by ID
     * 
     * @param int $id Project ID
     * @return array|null Project data or null if not found
     */
    public function getById($id)
    {
        return $this->projectModel->find($id);
    }

    /**
     * Get projects by owner_id
     * 
     * @param int $ownerId Owner user ID
     * @return array List of projects
     */
    public function getByOwnerId($ownerId)
    {
        return $this->projectModel->findByOwnerId($ownerId);
    }

    /**
     * Get projects by status
     * 
     * @param string $status Project status
     * @return array List of projects
     */
    public function getByStatus($status)
    {
        return $this->projectModel->findByStatus($status);
    }

    /**
     * Get projects by visibility
     * 
     * @param string $visibility Project visibility
     * @return array List of projects
     */
    public function getByVisibility($visibility)
    {
        return $this->projectModel->findByVisibility($visibility);
    }

    /**
     * Get public projects
     * 
     * @return array List of public projects
     */
    public function getPublicProjects()
    {
        return $this->projectModel->findPublicProjects();
    }

    /**
     * Create a new project
     * 
     * @param array $data Project data (must include 'owner_id' and 'title')
     * @return array Created project data
     */
    public function create($data)
    {
        return $this->projectModel->create($data);
    }

    /**
     * Update an existing project
     * 
     * @param int $id Project ID
     * @param array $data Updated project data
     * @return array Updated project data
     */
    public function update($id, $data)
    {
        return $this->projectModel->update($id, $data);
    }

    /**
     * Delete a project
     * 
     * @param int $id Project ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->projectModel->delete($id);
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
     * Attach owner and updated_by user data to project
     * 
     * @param array $project Project data
     * @return array Project data with user information
     */
    public function attachUsers($project)
    {
        // Attach owner data
        if (isset($project['owner_id'])) {
            $owner = $this->getUserById($project['owner_id']);
            if ($owner) {
                unset($owner['password_hash']); // Remove password for security
                $project['owner'] = $owner;
            } else {
                $project['owner'] = null;
            }
        }

        // Attach updated_by user data
        if (isset($project['updated_by']) && $project['updated_by']) {
            $updatedBy = $this->getUserById($project['updated_by']);
            if ($updatedBy) {
                unset($updatedBy['password_hash']); // Remove password for security
                $project['updated_by_user'] = $updatedBy;
            } else {
                $project['updated_by_user'] = null;
            }
        } else {
            $project['updated_by_user'] = null;
        }

        return $project;
    }

    /**
     * Attach user data to multiple projects
     * 
     * @param array $projectsList Array of project data
     * @return array Array of projects with user information
     */
    public function attachUsersToMany($projectsList)
    {
        return array_map([$this, 'attachUsers'], $projectsList);
    }
}




