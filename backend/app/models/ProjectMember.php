<?php

namespace App\Models;

use App\Core\Model;

/**
 * ProjectMember Model
 * Handles all database operations for the project_members table
 * This table stores the relationship between projects and users (members)
 */
class ProjectMember extends Model
{
    // Table name in database
    protected $table = 'project_members';
    
    // Primary key column name
    protected $primaryKey = 'id';

    /**
     * Find project member by project_id and user_id
     * 
     * @param int $projectId Project ID
     * @param int $userId User ID
     * @return array|null Returns project member data or null if not found
     */
    public function findByProjectAndUser($projectId, $userId)
    {
        $stmt = $this->db->prepare("SELECT * FROM `{$this->table}` WHERE project_id = ? AND user_id = ?");
        $stmt->execute([$projectId, $userId]);
        $result = $stmt->fetch(\PDO::FETCH_ASSOC);
        return $result ?: null;
    }

    /**
     * Find all members by project_id
     * 
     * @param int $projectId Project ID
     * @return array List of project members
     */
    public function findByProjectId($projectId)
    {
        return $this->where('project_id', $projectId);
    }

    /**
     * Find all projects by user_id (where user is a member)
     * 
     * @param int $userId User ID
     * @return array List of project memberships
     */
    public function findByUserId($userId)
    {
        return $this->where('user_id', $userId);
    }

    /**
     * Find members by role
     * 
     * @param string $role Member role (Owner, Leader, Member, Collaborator)
     * @return array List of project members
     */
    public function findByRole($role)
    {
        return $this->where('role', $role);
    }

    /**
     * Find members by project_id and role
     * 
     * @param int $projectId Project ID
     * @param string $role Member role
     * @return array List of project members
     */
    public function findByProjectIdAndRole($projectId, $role)
    {
        $stmt = $this->db->prepare("SELECT * FROM `{$this->table}` WHERE project_id = ? AND role = ?");
        $stmt->execute([$projectId, $role]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }
}




