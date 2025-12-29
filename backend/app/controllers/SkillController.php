<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\SkillService;

/**
 * Skill Controller
 * Handles HTTP requests related to skills
 * Receives requests, calls service methods, and returns responses
 */
class SkillController extends Controller
{
    private $skillService;

    /**
     * Constructor - Initialize the Skill service
     */
    public function __construct()
    {
        $this->skillService = new SkillService();
    }

    /**
     * Get all skills
     * GET /api/skills
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        $skills = $this->skillService->getAll();
        Response::success('Skills retrieved successfully', $skills);
    }

    /**
     * Get a single skill by ID
     * GET /api/skills/{id}
     * Note: If skill not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id Skill ID
     */
    public function show($id)
    {
        $skill = $this->skillService->getById($id);
        Response::success('Skill retrieved successfully', $skill);
    }

    /**
     * Create a new skill
     * POST /api/skills
     * Request body: { "name": "Skill Name", "category": "Category", "description": "...", "icon_url": "..." }
     * Note: ValidationException will be thrown and handled automatically if validation fails
     */
    public function create()
    {
        // Get data from request body
        $data = $this->getRequestData();
        
        // Create skill using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $skill = $this->skillService->create($data);
        
        // Return success response with created skill
        Response::success('Skill created successfully', $skill, 201);
    }

    /**
     * Update an existing skill
     * PUT /api/skills/{id}
     * Request body: { "name": "Updated Skill Name", "category": "Updated Category", ... }
     * Note: Exceptions are automatically handled by ExceptionHandler
     * 
     * @param int $id Skill ID
     */
    public function update($id)
    {
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update skill using service
        // Exceptions will be automatically caught and handled
        $skill = $this->skillService->update($id, $data);
        
        // Return success response with updated skill
        Response::success('Skill updated successfully', $skill);
    }

    /**
     * Delete a skill
     * DELETE /api/skills/{id}
     * Note: NotFoundException will be thrown and handled automatically if skill not found
     * 
     * @param int $id Skill ID
     */
    public function delete($id)
    {
        // Delete skill using service
        // If skill not found, NotFoundException will be thrown and handled automatically
        $this->skillService->delete($id);
        
        // Return success response
        Response::success('Skill deleted successfully');
    }
}





