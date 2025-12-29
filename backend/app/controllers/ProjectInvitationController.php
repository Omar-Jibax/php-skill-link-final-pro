<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\ProjectInvitationService;
use App\Services\AuthService;

/**
 * ProjectInvitation Controller
 * Handles HTTP requests related to project invitations
 * Receives requests, calls service methods, and returns responses
 */
class ProjectInvitationController extends Controller
{
    private $projectInvitationService;
    private $authService;

    /**
     * Constructor - Initialize the ProjectInvitation and Auth services
     */
    public function __construct()
    {
        $this->projectInvitationService = new ProjectInvitationService();
        $this->authService = new AuthService();
    }

    /**
     * Get all project invitations
     * GET /api/project-invitations
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        $invitations = $this->projectInvitationService->getAll();
        Response::success('Project invitations retrieved successfully', $invitations);
    }

    /**
     * Get a single invitation by ID
     * GET /api/project-invitations/{id}
     * Note: If invitation not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id Invitation ID
     */
    public function show($id)
    {
        $invitation = $this->projectInvitationService->getById($id);
        Response::success('Invitation retrieved successfully', $invitation);
    }

    /**
     * Get all invitations by project_id
     * GET /api/project-invitations/project/{projectId}
     * 
     * @param int $projectId Project ID
     */
    public function getByProject($projectId)
    {
        $invitations = $this->projectInvitationService->getByProjectId($projectId);
        Response::success('Invitations retrieved successfully', $invitations);
    }

    /**
     * Get all invitations by sender_id
     * GET /api/project-invitations/sender/{senderId}
     * 
     * @param int $senderId Sender user ID
     */
    public function getBySender($senderId)
    {
        $invitations = $this->projectInvitationService->getBySenderId($senderId);
        Response::success('Invitations retrieved successfully', $invitations);
    }

    /**
     * Get all invitations by receiver_id
     * GET /api/project-invitations/receiver/{receiverId}
     * 
     * @param int $receiverId Receiver user ID
     */
    public function getByReceiver($receiverId)
    {
        $invitations = $this->projectInvitationService->getByReceiverId($receiverId);
        Response::success('Invitations retrieved successfully', $invitations);
    }

    /**
     * Get pending invitations for a receiver (not expired)
     * GET /api/project-invitations/receiver/{receiverId}/pending
     * 
     * @param int $receiverId Receiver user ID
     */
    public function getPendingByReceiver($receiverId)
    {
        $invitations = $this->projectInvitationService->getPendingByReceiver($receiverId);
        Response::success('Pending invitations retrieved successfully', $invitations);
    }

    /**
     * Get invitations by status
     * GET /api/project-invitations/status/{status}
     * 
     * @param string $status Invitation status (pending, accepted, rejected)
     */
    public function getByStatus($status)
    {
        $invitations = $this->projectInvitationService->getByStatus($status);
        Response::success('Invitations retrieved successfully', $invitations);
    }

    /**
     * Create a new project invitation
     * POST /api/project-invitations
     * Requires: JWT token in Authorization header
     * Request body: { "project_id": 1, "sender_id": 1, "receiver_id": 2, "message": "...", "expires_at": "2025-12-31 23:59:59" }
     * Note: Only project owners or admins can send invitations
     */
    public function create()
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        if (!$currentUserId) {
            Response::unauthorized('Authentication required');
            return;
        }
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Automatically set sender_id from JWT token if not provided
        if (!isset($data['sender_id'])) {
            $data['sender_id'] = $currentUserId;
        }
        
        // Create invitation using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $invitation = $this->projectInvitationService->create($data, $currentUserId);
        
        // Return success response with created invitation
        Response::success('Invitation sent successfully', $invitation, 201);
    }

    /**
     * Update an existing invitation
     * PUT /api/project-invitations/{id}
     * Requires: JWT token in Authorization header
     * Request body: { "message": "Updated message" }
     * Note: Only sender or receiver can update
     * 
     * @param int $id Invitation ID
     */
    public function update($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update invitation using service
        // Exceptions will be automatically caught and handled
        $invitation = $this->projectInvitationService->update($id, $data, $currentUserId);
        
        // Return success response with updated invitation
        Response::success('Invitation updated successfully', $invitation);
    }

    /**
     * Accept a pending invitation
     * PUT /api/project-invitations/{id}/accept
     * Requires: JWT token in Authorization header
     * Note: Only the receiver can accept. Automatically creates project member.
     * 
     * @param int $id Invitation ID
     */
    public function accept($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Accept invitation using service
        // This will automatically create a project member
        $invitation = $this->projectInvitationService->accept($id, $currentUserId);
        
        // Return success response
        Response::success('Invitation accepted successfully. You have been added to the project.', $invitation);
    }

    /**
     * Reject a pending invitation
     * PUT /api/project-invitations/{id}/reject
     * Requires: JWT token in Authorization header
     * Note: Only the receiver can reject
     * 
     * @param int $id Invitation ID
     */
    public function reject($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Reject invitation using service
        $invitation = $this->projectInvitationService->reject($id, $currentUserId);
        
        // Return success response
        Response::success('Invitation rejected successfully', $invitation);
    }

    /**
     * Delete an invitation
     * DELETE /api/project-invitations/{id}
     * Requires: JWT token in Authorization header
     * Note: Only sender, receiver, or admin can delete
     * 
     * @param int $id Invitation ID
     */
    public function delete($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Delete invitation using service
        // If invitation not found or unauthorized, exceptions will be thrown and handled automatically
        $this->projectInvitationService->delete($id, $currentUserId);
        
        // Return success response
        Response::success('Invitation deleted successfully');
    }
}




