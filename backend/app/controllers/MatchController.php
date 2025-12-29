<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\MatchService;
use App\Services\AuthService;

/**
 * Match Controller
 * Handles HTTP requests related to user matches
 * Receives requests, calls service methods, and returns responses
 */
class MatchController extends Controller
{
    private $matchService;
    private $authService;

    /**
     * Constructor - Initialize the Match and Auth services
     */
    public function __construct()
    {
        $this->matchService = new MatchService();
        $this->authService = new AuthService();
    }


    /**
     * Get all matches
     * GET /api/matches
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        $matches = $this->matchService->getAll();
        Response::success('Matches retrieved successfully', $matches);
    }

    /**
     * Get a single match by ID
     * GET /api/matches/{id}
     * Note: If match not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id Match ID
     */
    public function show($id)
    {
        $match = $this->matchService->getById($id);
        Response::success('Match retrieved successfully', $match);
    }

    /**
     * Get all matches for a user
     * GET /api/matches/user/{userId}
     * 
     * @param int $userId User ID
     */
    public function getByUser($userId)
    {
        $matches = $this->matchService->getByUserId($userId);
        Response::success('Matches retrieved successfully', $matches);
    }

    /**
     * Get matches by type for a user
     * GET /api/matches/user/{userId}/type/{matchType}
     * 
     * @param int $userId User ID
     * @param string $matchType Match type (skill, interest, project)
     */
    public function getByUserAndType($userId, $matchType)
    {
        $matches = $this->matchService->getByUserIdAndType($userId, $matchType);
        Response::success('Matches retrieved successfully', $matches);
    }

    /**
     * Get top matches for a user by type
     * GET /api/matches/user/{userId}/top/{matchType}?limit=10
     * 
     * @param int $userId User ID
     * @param string $matchType Match type (skill, interest, project)
     */
    public function getTopMatches($userId, $matchType)
    {
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 10;
        $minScore = isset($_GET['min_score']) ? (float)$_GET['min_score'] : 10; // Default minimum score: 10%
        $matches = $this->matchService->getTopMatches($userId, $matchType, $limit, $minScore);
        Response::success('Top matches retrieved successfully', $matches);
    }

    /**
     * Calculate and store skill matches for a user
     * POST /api/matches/calculate-skills/{userId}
     * Requires: JWT token in Authorization header
     * Note: Compares user with all other users and creates/updates skill match records
     * 
     * @param int $userId User ID
     */
    public function calculateSkills($userId)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Authorization check: users can only calculate their own matches
        if ($currentUserId && $currentUserId != $userId) {
            Response::error('You can only calculate matches for yourself', 403);
            return;
        }
        
        // Calculate and store skill matches
        $matches = $this->matchService->calculateAndStoreSkillMatches($userId);
        
        Response::success('Skill matches calculated and stored successfully', [
            'count' => count($matches),
            'matches' => $matches
        ]);
    }

    /**
     * Calculate and store interest matches for a user
     * POST /api/matches/calculate-interests/{userId}
     * Requires: JWT token in Authorization header
     * Note: Compares user with all other users and creates/updates interest match records
     * 
     * @param int $userId User ID
     */
    public function calculateInterests($userId)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Authorization check: users can only calculate their own matches
        if ($currentUserId && $currentUserId != $userId) {
            Response::error('You can only calculate matches for yourself', 403);
            return;
        }
        
        // Calculate and store interest matches
        $matches = $this->matchService->calculateAndStoreInterestMatches($userId);
        
        Response::success('Interest matches calculated and stored successfully', [
            'count' => count($matches),
            'matches' => $matches
        ]);
    }

    /**
     * Create a new match
     * POST /api/matches
     * Requires: JWT token in Authorization header
     * Request body: { "user_id": 1, "matched_user_id": 2, "score": 85.5, "match_type": "skill" }
     * Note: ValidationException will be thrown if match already exists
     */
    public function create()
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Create match using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $match = $this->matchService->create($data, $currentUserId);
        
        // Return success response with created match
        Response::success('Match created successfully', $match, 201);
    }

    /**
     * Update an existing match
     * PUT /api/matches/{id}
     * Requires: JWT token in Authorization header
     * Request body: { "score": 90.0 }
     * Note: Exceptions are automatically handled by ExceptionHandler
     * 
     * @param int $id Match ID
     */
    public function update($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update match using service
        // Exceptions will be automatically caught and handled
        $match = $this->matchService->update($id, $data, $currentUserId);
        
        // Return success response with updated match
        Response::success('Match updated successfully', $match);
    }

    /**
     * Delete a match
     * DELETE /api/matches/{id}
     * Requires: JWT token in Authorization header
     * Note: UnauthorizedException will be thrown if user tries to delete another user's match
     * 
     * @param int $id Match ID
     */
    public function delete($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Delete match using service
        // If match not found or unauthorized, exceptions will be thrown and handled automatically
        $this->matchService->delete($id, $currentUserId);
        
        // Return success response
        Response::success('Match deleted successfully');
    }
}




