<?php

namespace App\Repository;

use App\Models\Skill;

/**
 * Skill Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to skills
 */
class SkillRepository
{
    private $skillModel;

    /**
     * Constructor - Initialize the Skill model
     */
    public function __construct()
    {
        $this->skillModel = new Skill();
    }

    /**
     * Get all skills from database
     * 
     * @return array List of all skills
     */
    public function getAll()
    {
        return $this->skillModel->all();
    }

    /**
     * Get a single skill by ID
     * 
     * @param int $id Skill ID
     * @return array|null Skill data or null if not found
     */
    public function getById($id)
    {
        return $this->skillModel->find($id);
    }

    /**
     * Get skill by name
     * 
     * @param string $name Skill name
     * @return array|null Skill data or null if not found
     */
    public function getByName($name)
    {
        return $this->skillModel->findByName($name);
    }

    /**
     * Get skills by category
     * 
     * @param string $category Skill category
     * @return array List of skills in the specified category
     */
    public function getByCategory($category)
    {
        return $this->skillModel->findByCategory($category);
    }

    /**
     * Create a new skill
     * 
     * @param array $data Skill data (must include 'name')
     * @return array Created skill data
     */
    public function create($data)
    {
        return $this->skillModel->create($data);
    }

    /**
     * Update an existing skill
     * 
     * @param int $id Skill ID
     * @param array $data Updated skill data
     * @return array Updated skill data
     */
    public function update($id, $data)
    {
        return $this->skillModel->update($id, $data);
    }

    /**
     * Delete a skill
     * 
     * @param int $id Skill ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->skillModel->delete($id);
    }
}





