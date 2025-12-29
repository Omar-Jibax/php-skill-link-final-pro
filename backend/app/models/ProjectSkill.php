<?php

namespace App\Models;

use App\Core\Model;

/**
 * ProjectSkill Model
 * Handles all database operations for the project_skills table
 * This table stores the relationship between projects and skills (many-to-many)
 */
class ProjectSkill extends Model
{
    // Table name in database
    protected $table = 'project_skills';
    
    // Primary key column name
    protected $primaryKey = 'id';

    /**
     * Find project skill by project_id and skill_id
     * 
     * @param int $projectId Project ID
     * @param int $skillId Skill ID
     * @return array|null Returns project skill data or null if not found
     */
    public function findByProjectAndSkill($projectId, $skillId)
    {
        $stmt = $this->db->prepare("SELECT * FROM `{$this->table}` WHERE project_id = ? AND skill_id = ?");
        $stmt->execute([$projectId, $skillId]);
        $result = $stmt->fetch(\PDO::FETCH_ASSOC);
        return $result ?: null;
    }

    /**
     * Find all skills by project_id
     * 
     * @param int $projectId Project ID
     * @return array List of project skills
     */
    public function findByProjectId($projectId)
    {
        return $this->where('project_id', $projectId);
    }

    /**
     * Find all projects by skill_id
     * 
     * @param int $skillId Skill ID
     * @return array List of project skills
     */
    public function findBySkillId($skillId)
    {
        return $this->where('skill_id', $skillId);
    }
}




