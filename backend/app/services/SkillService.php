<?php

namespace App\Services;

use App\Repository\SkillRepository;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;

/**
 * Skill Service
 * Contains business logic for skill operations
 * Handles validation and data processing before database operations
 */
class SkillService
{
    private $skillRepository;

    /**
     * Constructor - Initialize the Skill repository
     */
    public function __construct()
    {
        $this->skillRepository = new SkillRepository();
    }

    /**
     * Get all skills
     * 
     * @return array List of all skills
     */
    public function getAll()
    {
        return $this->skillRepository->getAll();
    }

    /**
     * Get a single skill by ID
     * 
     * @param int $id Skill ID
     * @return array Skill data
     * @throws NotFoundException If skill not found
     */
    public function getById($id)
    {
        $skill = $this->skillRepository->getById($id);
        
        if (!$skill) {
            throw new NotFoundException('Skill not found');
        }
        
        return $skill;
    }

    /**
     * Create a new skill
     * Validates data and checks for duplicate names before creating
     * 
     * @param array $data Skill data
     * @return array Created skill data
     * @throws ValidationException If validation fails or name already exists
     */
    public function create($data)
    {
        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'name' => 'required|min:2|max:80',
            'category' => 'max:80'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Check if skill name already exists (name must be unique)
        $existing = $this->skillRepository->getByName($data['name']);
        if ($existing) {
            throw new ValidationException('Skill name already exists', [
                'name' => ['Skill name already exists']
            ]);
        }

        // Create the skill
        return $this->skillRepository->create($data);
    }

    /**
     * Update an existing skill
     * Validates data and checks for duplicate names before updating
     * 
     * @param int $id Skill ID
     * @param array $data Updated skill data
     * @return array Updated skill data
     * @throws NotFoundException If skill not found
     * @throws ValidationException If validation fails or name already exists
     */
    public function update($id, $data)
    {
        // Check if skill exists
        $skill = $this->skillRepository->getById($id);
        if (!$skill) {
            throw new NotFoundException('Skill not found');
        }

        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'name' => 'min:2|max:80',
            'category' => 'max:80'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // If name is being updated, check if new name already exists
        if (isset($data['name']) && $data['name'] !== $skill['name']) {
            $existing = $this->skillRepository->getByName($data['name']);
            if ($existing) {
                throw new ValidationException('Skill name already exists', [
                    'name' => ['Skill name already exists']
                ]);
            }
        }

        // Update the skill
        return $this->skillRepository->update($id, $data);
    }

    /**
     * Delete a skill
     * 
     * @param int $id Skill ID
     * @return bool True if deleted successfully
     * @throws NotFoundException If skill not found
     */
    public function delete($id)
    {
        // Check if skill exists
        $skill = $this->skillRepository->getById($id);
        if (!$skill) {
            throw new NotFoundException('Skill not found');
        }

        // Delete the skill
        return $this->skillRepository->delete($id);
    }
}





