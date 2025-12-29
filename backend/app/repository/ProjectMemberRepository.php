<?php

namespace App\Repository;

use App\Models\ProjectMember;
use App\Models\Project;
use App\Models\User;

/**
 * ProjectMember Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to project members
 */
class ProjectMemberRepository
{
    private $projectMemberModel;

    /**
     * Constructor - Initialize the ProjectMember model
     */
    public function __construct()
    {
        $this->projectMemberModel = new ProjectMember();
    }

    /**
     * Get all project members from database
     * 
     * @return array List of all project members
     */
    public function getAll()
    {
        return $this->projectMemberModel->all();
    }

    /**
     * Get a single project member by ID
     * 
     * @param int $id Project member ID
     * @return array|null Project member data or null if not found
     */
    public function getById($id)
    {
        return $this->projectMemberModel->find($id);
    }

    /**
     * Get project member by project_id and user_id
     * 
     * @param int $projectId Project ID
     * @param int $userId User ID
     * @return array|null Project member data or null if not found
     */
    public function getByProjectAndUser($projectId, $userId)
    {
        return $this->projectMemberModel->findByProjectAndUser($projectId, $userId);
    }

    /**
     * Get all members by project_id
     * 
     * @param int $projectId Project ID
     * @return array List of project members
     */
    public function getByProjectId($projectId)
    {
        return $this->projectMemberModel->findByProjectId($projectId);
    }

    /**
     * Get all projects by user_id (where user is a member)
     * 
     * @param int $userId User ID
     * @return array List of project memberships
     */
    public function getByUserId($userId)
    {
        return $this->projectMemberModel->findByUserId($userId);
    }

    /**
     * Get members by role
     * 
     * @param string $role Member role
     * @return array List of project members
     */
    public function getByRole($role)
    {
        return $this->projectMemberModel->findByRole($role);
    }

    /**
     * Get members by project_id and role
     * 
     * @param int $projectId Project ID
     * @param string $role Member role
     * @return array List of project members
     */
    public function getByProjectIdAndRole($projectId, $role)
    {
        return $this->projectMemberModel->findByProjectIdAndRole($projectId, $role);
    }

    /**
     * Create a new project member
     * 
     * @param array $data Project member data (must include 'project_id' and 'user_id')
     * @return array Created project member data
     */
    public function create($data)
    {
        return $this->projectMemberModel->create($data);
    }

    /**
     * Update an existing project member
     * 
     * @param int $id Project member ID
     * @param array $data Updated project member data
     * @return array Updated project member data
     */
    public function update($id, $data)
    {
        return $this->projectMemberModel->update($id, $data);
    }

    /**
     * Delete a project member
     * 
     * @param int $id Project member ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->projectMemberModel->delete($id);
    }

    /**
     * Get project data by ID
     * 
     * @param int $projectId Project ID
     * @return array|null Project data or null if not found
     */
    public function getProjectById($projectId)
    {
        $projectModel = new Project();
        return $projectModel->find($projectId);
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
     * Attach project and user data to project member
     * 
     * @param array $projectMember Project member data
     * @return array Project member data with project and user information
     */
    public function attachProjectAndUser($projectMember)
    {
        // Attach project data
        if (isset($projectMember['project_id'])) {
            $project = $this->getProjectById($projectMember['project_id']);
            if ($project) {
                $projectMember['project'] = $project;
            } else {
                $projectMember['project'] = null;
            }
        }

        // Attach user data
        if (isset($projectMember['user_id'])) {
            $user = $this->getUserById($projectMember['user_id']);
            if ($user) {
                unset($user['password_hash']); // Remove password for security
                $projectMember['user'] = $user;
            } else {
                $projectMember['user'] = null;
            }
        }

        return $projectMember;
    }

    /**
     * Attach project and user data to multiple project members
     * 
     * @param array $projectMembersList Array of project member data
     * @return array Array of project members with project and user information
     */
    public function attachProjectsAndUsersToMany($projectMembersList)
    {
        return array_map([$this, 'attachProjectAndUser'], $projectMembersList);
    }
}




