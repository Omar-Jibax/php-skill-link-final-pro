<?php

namespace App\Repository;

use App\Models\ProjectSkill;
use App\Models\Project;
use App\Models\Skill;

/**
 * ProjectSkill Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to project skills
 */
class ProjectSkillRepository
{
    private $projectSkillModel;

    /**
     * Constructor - Initialize the ProjectSkill model
     */
    public function __construct()
    {
        $this->projectSkillModel = new ProjectSkill();
    }

    /**
     * Get all project skills from database
     * 
     * @return array List of all project skills
     */
    public function getAll()
    {
        return $this->projectSkillModel->all();
    }

    /**
     * Get a single project skill by ID
     * 
     * @param int $id Project skill ID
     * @return array|null Project skill data or null if not found
     */
    public function getById($id)
    {
        return $this->projectSkillModel->find($id);
    }

    /**
     * Get project skill by project_id and skill_id
     * 
     * @param int $projectId Project ID
     * @param int $skillId Skill ID
     * @return array|null Project skill data or null if not found
     */
    public function getByProjectAndSkill($projectId, $skillId)
    {
        return $this->projectSkillModel->findByProjectAndSkill($projectId, $skillId);
    }

    /**
     * Get all skills by project_id
     * 
     * @param int $projectId Project ID
     * @return array List of project skills
     */
    public function getByProjectId($projectId)
    {
        return $this->projectSkillModel->findByProjectId($projectId);
    }

    /**
     * Get all projects by skill_id
     * 
     * @param int $skillId Skill ID
     * @return array List of project skills
     */
    public function getBySkillId($skillId)
    {
        return $this->projectSkillModel->findBySkillId($skillId);
    }

    /**
     * Create a new project skill
     * 
     * @param array $data Project skill data (must include 'project_id' and 'skill_id')
     * @return array Created project skill data
     */
    public function create($data)
    {
        return $this->projectSkillModel->create($data);
    }

    /**
     * Delete a project skill
     * 
     * @param int $id Project skill ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->projectSkillModel->delete($id);
    }

    /**
     * Delete project skill by project_id and skill_id
     * 
     * @param int $projectId Project ID
     * @param int $skillId Skill ID
     * @return bool True if deleted successfully
     */
    public function deleteByProjectAndSkill($projectId, $skillId)
    {
        $projectSkill = $this->getByProjectAndSkill($projectId, $skillId);
        if ($projectSkill) {
            return $this->delete($projectSkill['id']);
        }
        return false;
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
     * Get skill data by ID
     * 
     * @param int $skillId Skill ID
     * @return array|null Skill data or null if not found
     */
    public function getSkillById($skillId)
    {
        $skillModel = new Skill();
        return $skillModel->find($skillId);
    }

    /**
     * Attach project and skill data to project skill
     * 
     * @param array $projectSkill Project skill data
     * @return array Project skill data with project and skill information
     */
    public function attachProjectAndSkill($projectSkill)
    {
        // Attach project data
        if (isset($projectSkill['project_id'])) {
            $project = $this->getProjectById($projectSkill['project_id']);
            if ($project) {
                $projectSkill['project'] = $project;
            } else {
                $projectSkill['project'] = null;
            }
        }

        // Attach skill data
        if (isset($projectSkill['skill_id'])) {
            $skill = $this->getSkillById($projectSkill['skill_id']);
            if ($skill) {
                $projectSkill['skill'] = $skill;
            } else {
                $projectSkill['skill'] = null;
            }
        }

        return $projectSkill;
    }

    /**
     * Attach project and skill data to multiple project skills
     * 
     * @param array $projectSkillsList Array of project skill data
     * @return array Array of project skills with project and skill information
     */
    public function attachProjectsAndSkillsToMany($projectSkillsList)
    {
        return array_map([$this, 'attachProjectAndSkill'], $projectSkillsList);
    }
}




