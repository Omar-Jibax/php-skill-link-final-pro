<?php

namespace App\Services;

use App\Repository\ProjectSkillRepository;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;

/**
 * ProjectSkill Service
 * Contains business logic for project skill operations
 * Handles validation and data processing before database operations
 */
class ProjectSkillService
{
    private $projectSkillRepository;

    /**
     * Constructor - Initialize the ProjectSkill repository
     */
    public function __construct()
    {
        $this->projectSkillRepository = new ProjectSkillRepository();
    }

    /**
     * Get all project skills
     * 
     * @return array List of all project skills (with project and skill data)
     */
    public function getAll()
    {
        $projectSkills = $this->projectSkillRepository->getAll();
        return $this->projectSkillRepository->attachProjectsAndSkillsToMany($projectSkills);
    }

    /**
     * Get a single project skill by ID
     * 
     * @param int $id Project skill ID
     * @return array Project skill data (with project and skill data)
     * @throws NotFoundException If project skill not found
     */
    public function getById($id)
    {
        $projectSkill = $this->projectSkillRepository->getById($id);
        
        if (!$projectSkill) {
            throw new NotFoundException('Project skill not found');
        }
        
        // Attach project and skill data
        $projectSkill = $this->projectSkillRepository->attachProjectAndSkill($projectSkill);
        
        return $projectSkill;
    }

    /**
     * Get all skills by project_id
     * 
     * @param int $projectId Project ID
     * @return array List of project skills (with project and skill data)
     */
    public function getByProjectId($projectId)
    {
        $projectSkills = $this->projectSkillRepository->getByProjectId($projectId);
        return $this->projectSkillRepository->attachProjectsAndSkillsToMany($projectSkills);
    }

    /**
     * Get all projects by skill_id
     * 
     * @param int $skillId Skill ID
     * @return array List of project skills (with project and skill data)
     */
    public function getBySkillId($skillId)
    {
        $projectSkills = $this->projectSkillRepository->getBySkillId($skillId);
        return $this->projectSkillRepository->attachProjectsAndSkillsToMany($projectSkills);
    }

    /**
     * Create a new project skill
     * 
     * @param array $data Project skill data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Created project skill data (with project and skill data)
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user is not authorized to add skills
     */
    public function create($data, $currentUserId = null)
    {
        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'project_id' => 'required|numeric',
            'skill_id' => 'required|numeric'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Check if project exists
        $project = $this->projectSkillRepository->getProjectById($data['project_id']);
        if (!$project) {
            throw new NotFoundException('Project not found');
        }

        // Authorization check: only project owner or admin can add skills
        if ($currentUserId) {
            $isOwner = $currentUserId == $project['owner_id'];
            
            if (!$isOwner) {
                // Check if current user is admin
                $userModel = new \App\Models\User();
                $currentUser = $userModel->find($currentUserId);
                if (!$currentUser || !isset($currentUser['role_id'])) {
                    throw new UnauthorizedException('Only project owners or admins can add skills to projects');
                }
                
                $roleModel = new \App\Models\Role();
                $role = $roleModel->find($currentUser['role_id']);
                if (!$role || $role['role_level'] != 1) {
                    throw new UnauthorizedException('Only project owners or admins can add skills to projects');
                }
            }
        }

        // Check if skill exists
        $skill = $this->projectSkillRepository->getSkillById($data['skill_id']);
        if (!$skill) {
            throw new NotFoundException('Skill not found');
        }

        // Check if project skill already exists (unique constraint)
        $existing = $this->projectSkillRepository->getByProjectAndSkill($data['project_id'], $data['skill_id']);
        if ($existing) {
            throw new ValidationException('Skill is already associated with this project', [
                'skill_id' => ['This skill is already associated with this project']
            ]);
        }

        // Create the project skill
        $projectSkill = $this->projectSkillRepository->create($data);
        
        // Attach project and skill data
        $projectSkill = $this->projectSkillRepository->attachProjectAndSkill($projectSkill);
        
        return $projectSkill;
    }

    /**
     * Delete a project skill
     * 
     * @param int $id Project skill ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If project skill not found
     * @throws UnauthorizedException If user is not authorized to remove skills
     */
    public function delete($id, $currentUserId = null)
    {
        // Check if project skill exists
        $projectSkill = $this->projectSkillRepository->getById($id);
        if (!$projectSkill) {
            throw new NotFoundException('Project skill not found');
        }

        // Get project for authorization check
        $project = $this->projectSkillRepository->getProjectById($projectSkill['project_id']);
        if (!$project) {
            throw new NotFoundException('Project not found');
        }

        // Authorization check: only project owner or admin can remove skills
        if ($currentUserId) {
            $isOwner = $currentUserId == $project['owner_id'];
            
            if (!$isOwner) {
                // Check if current user is admin
                $userModel = new \App\Models\User();
                $currentUser = $userModel->find($currentUserId);
                if (!$currentUser || !isset($currentUser['role_id'])) {
                    throw new UnauthorizedException('Only project owners or admins can remove skills from projects');
                }
                
                $roleModel = new \App\Models\Role();
                $role = $roleModel->find($currentUser['role_id']);
                if (!$role || $role['role_level'] != 1) {
                    throw new UnauthorizedException('Only project owners or admins can remove skills from projects');
                }
            }
        }

        // Delete the project skill
        return $this->projectSkillRepository->delete($id);
    }

    /**
     * Delete project skill by project_id and skill_id
     * 
     * @param int $projectId Project ID
     * @param int $skillId Skill ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If project skill not found
     * @throws UnauthorizedException If user is not authorized to remove skills
     */
    public function deleteByProjectAndSkill($projectId, $skillId, $currentUserId = null)
    {
        // Check if project skill exists
        $projectSkill = $this->projectSkillRepository->getByProjectAndSkill($projectId, $skillId);
        if (!$projectSkill) {
            throw new NotFoundException('Project skill not found');
        }

        // Get project for authorization check
        $project = $this->projectSkillRepository->getProjectById($projectId);
        if (!$project) {
            throw new NotFoundException('Project not found');
        }

        // Authorization check: only project owner or admin can remove skills
        if ($currentUserId) {
            $isOwner = $currentUserId == $project['owner_id'];
            
            if (!$isOwner) {
                // Check if current user is admin
                $userModel = new \App\Models\User();
                $currentUser = $userModel->find($currentUserId);
                if (!$currentUser || !isset($currentUser['role_id'])) {
                    throw new UnauthorizedException('Only project owners or admins can remove skills from projects');
                }
                
                $roleModel = new \App\Models\Role();
                $role = $roleModel->find($currentUser['role_id']);
                if (!$role || $role['role_level'] != 1) {
                    throw new UnauthorizedException('Only project owners or admins can remove skills from projects');
                }
            }
        }

        // Delete the project skill
        return $this->projectSkillRepository->deleteByProjectAndSkill($projectId, $skillId);
    }
}

