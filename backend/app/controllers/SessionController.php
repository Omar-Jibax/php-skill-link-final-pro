<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\SessionService;
use App\Services\AuthService;

/**
 * Session Controller
 * Handles HTTP requests related to mentorship sessions
 * Receives requests, calls service methods, and returns responses
 */
class SessionController extends Controller
{
    private $sessionService;
    private $authService;

    /**
     * Constructor - Initialize the Session and Auth services
     */
    public function __construct()
    {
        $this->sessionService = new SessionService();
        $this->authService = new AuthService();
    }


    /**
     * Get all sessions
     * GET /api/sessions
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        $sessions = $this->sessionService->getAll();
        Response::success('Sessions retrieved successfully', $sessions);
    }

    /**
     * Get a single session by ID
     * GET /api/sessions/{id}
     * Note: If session not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id Session ID
     */
    public function show($id)
    {
        $session = $this->sessionService->getById($id);
        Response::success('Session retrieved successfully', $session);
    }

    /**
     * Get sessions by mentor_id
     * GET /api/sessions/mentor/{mentorId}
     * 
     * @param int $mentorId Mentor ID
     */
    public function getByMentor($mentorId)
    {
        $sessions = $this->sessionService->getByMentorId($mentorId);
        Response::success('Sessions retrieved successfully', $sessions);
    }

    /**
     * Get sessions by mentee_id
     * GET /api/sessions/mentee/{menteeId}
     * 
     * @param int $menteeId Mentee ID
     */
    public function getByMentee($menteeId)
    {
        $sessions = $this->sessionService->getByMenteeId($menteeId);
        Response::success('Sessions retrieved successfully', $sessions);
    }

    /**
     * Get active sessions for a mentor
     * GET /api/sessions/mentor/{mentorId}/active
     * 
     * @param int $mentorId Mentor ID
     */
    public function getActive($mentorId)
    {
        $sessions = $this->sessionService->getActiveSessions($mentorId);
        Response::success('Active sessions retrieved successfully', $sessions);
    }

    /**
     * Get upcoming sessions for a mentor
     * GET /api/sessions/mentor/{mentorId}/upcoming
     * 
     * @param int $mentorId Mentor ID
     */
    public function getUpcoming($mentorId)
    {
        $sessions = $this->sessionService->getUpcomingSessions($mentorId);
        Response::success('Upcoming sessions retrieved successfully', $sessions);
    }

    /**
     * Create a new session
     * POST /api/sessions
     * Requires: JWT token in Authorization header
     * Request body: { "mentor_id": 1, "title": "...", "start_time": "...", "end_time": "...", ... }
     * Note: ValidationException will be thrown if validation fails
     */
    public function create()
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        if (!$currentUserId) {
            Response::error('Authentication required', 401);
            return;
        }
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Set mentor_id from token (mentor is always the authenticated user)
        $data['mentor_id'] = $currentUserId;
        
        // Create session using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $session = $this->sessionService->create($data, $currentUserId);
        
        // Return success response with created session
        Response::success('Session created successfully', $session, 201);
    }

    /**
     * Update session
     * PUT /api/sessions/{id}
     * Requires: JWT token in Authorization header
     * Request body: { "title": "...", "start_time": "...", "end_time": "...", "status": "...", ... }
     * Note: Exceptions are automatically handled by ExceptionHandler
     * 
     * @param int $id Session ID
     */
    public function update($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        if (!$currentUserId) {
            Response::error('Authentication required', 401);
            return;
        }
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update session using service
        // Exceptions will be automatically caught and handled
        $session = $this->sessionService->update($id, $data, $currentUserId);
        
        // Return success response with updated session
        Response::success('Session updated successfully', $session);
    }

    /**
     * Delete a session
     * DELETE /api/sessions/{id}
     * Requires: JWT token in Authorization header
     * Note: Exceptions are automatically handled by ExceptionHandler
     * 
     * @param int $id Session ID
     */
    public function delete($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        if (!$currentUserId) {
            Response::error('Authentication required', 401);
            return;
        }
        
        // Delete session using service
        // Exceptions will be automatically caught and handled
        $this->sessionService->delete($id, $currentUserId);
        
        // Return success response
        Response::success('Session deleted successfully', null);
    }
}

















