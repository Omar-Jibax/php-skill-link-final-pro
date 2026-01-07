<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\ConnectionService;
use App\Services\AuthService;

/**
 * Connection Controller
 * Handles HTTP requests related to user connections
 * Receives requests, calls service methods, and returns responses
 */
class ConnectionController extends Controller
{
    private $connectionService;
    private $authService;

    /**
     * Constructor - Initialize the Connection and Auth services
     */
    public function __construct()
    {
        $this->connectionService = new ConnectionService();
        $this->authService = new AuthService();
    }


    /**
     * Get all connections
     * GET /api/connections
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        $connections = $this->connectionService->getAll();
        Response::success('Connections retrieved successfully', $connections);
    }

    /**
     * Get a single connection by ID
     * GET /api/connections/{id}
     * Note: If connection not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id Connection ID
     */
    public function show($id)
    {
        $connection = $this->connectionService->getById($id);
        Response::success('Connection retrieved successfully', $connection);
    }

    /**
     * Get all connections for a user
     * GET /api/connections/user/{userId}
     * 
     * @param int $userId User ID
     */
    public function getByUser($userId)
    {
        $connections = $this->connectionService->getAllByUser($userId);
        Response::success('Connections retrieved successfully', $connections);
    }

    /**
     * Get pending connection requests for a user
     * GET /api/connections/pending/{userId}?type=request
     * 
     * @param int $userId User ID
     */
    public function getPending($userId)
    {
        // Get optional type filter from query parameters
        $type = $_GET['type'] ?? 'request'; // Default to 'request' for mentorship requests
        $connections = $this->connectionService->getPendingRequests($userId, $type);
        Response::success('Pending requests retrieved successfully', $connections);
    }

    /**
     * Get accepted connections for a user
     * GET /api/connections/accepted/{userId}?type=request&role=mentor
     * 
     * @param int $userId User ID
     * Query params:
     *   - type: Filter by connection type (e.g., 'request')
     *   - role: Filter by role - 'mentor' (only where user is target), 'mentee' (only where user is initiator), or null (both)
     */
    public function getAccepted($userId)
    {
        // Get optional type filter from query parameters
        $type = $_GET['type'] ?? 'request'; // Default to 'request' for mentorship connections
        $role = $_GET['role'] ?? null; // 'mentor' = target, 'mentee' = initiator, null = both
        
        $connections = $this->connectionService->getAcceptedConnections($userId, $type, $role);
        Response::success('Accepted connections retrieved successfully', $connections);
    }

    /**
     * Create a new connection request
     * POST /api/connections
     * Requires: JWT token in Authorization header
     * Request body: { "user_id": 1, "target_user_id": 2, "status": "pending" }
     * Note: ValidationException will be thrown if connection already exists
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
        
        // Set user_id from token (sender is always the authenticated user)
        $data['user_id'] = $currentUserId;
        
        // Map receiver_id to target_user_id if provided (for backward compatibility)
        if (isset($data['receiver_id']) && !isset($data['target_user_id'])) {
            $data['target_user_id'] = $data['receiver_id'];
            unset($data['receiver_id']);
        }
        
        // Set default type if not provided (for mentorship requests)
        if (!isset($data['type'])) {
            $data['type'] = 'request';
        }
        
        // Create connection using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $connection = $this->connectionService->create($data, $currentUserId);
        
        // Return success response with created connection
        Response::success('Connection request created successfully', $connection, 201);
    }

    /**
     * Update connection status
     * PUT /api/connections/{id}
     * Requires: JWT token in Authorization header
     * Request body: { "status": "accepted" }
     * Note: Exceptions are automatically handled by ExceptionHandler
     * 
     * @param int $id Connection ID
     */
    public function update($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update connection using service
        // Exceptions will be automatically caught and handled
        $connection = $this->connectionService->update($id, $data, $currentUserId);
        
        // Return success response with updated connection
        Response::success('Connection updated successfully', $connection);
    }

    /**
     * Accept a pending connection request
     * PUT /api/connections/{id}/accept
     * Requires: JWT token in Authorization header
     * Note: Only the target user can accept requests
     * 
     * @param int $id Connection ID
     */
    public function accept($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Accept connection using service
        $connection = $this->connectionService->accept($id, $currentUserId);
        
        // Return success response
        Response::success('Connection request accepted successfully', $connection);
    }

    /**
     * Reject a pending connection request
     * PUT /api/connections/{id}/reject
     * Requires: JWT token in Authorization header
     * Note: Only the target user can reject requests
     * 
     * @param int $id Connection ID
     */
    public function reject($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Reject connection using service
        $connection = $this->connectionService->reject($id, $currentUserId);
        
        // Return success response
        Response::success('Connection request rejected successfully', $connection);
    }

    /**
     * Delete a connection
     * DELETE /api/connections/{id}
     * Requires: JWT token in Authorization header
     * Note: UnauthorizedException will be thrown if user tries to delete another user's connection
     * 
     * @param int $id Connection ID
     */
    public function delete($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Delete connection using service
        // If connection not found or unauthorized, exceptions will be thrown and handled automatically
        $this->connectionService->delete($id, $currentUserId);
        
        // Return success response
        Response::success('Connection deleted successfully');
    }
}




