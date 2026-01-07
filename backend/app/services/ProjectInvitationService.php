<?php

namespace App\Services;

use App\Repository\ProjectInvitationRepository;
use App\Services\NotificationService;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;

/**
 * ProjectInvitation Service
 * Contains business logic for project invitation operations
 * Handles validation, expiration checks, and automatic member creation on acceptance
 */
class ProjectInvitationService
{
    private $projectInvitationRepository;

    /**
     * Constructor - Initialize the ProjectInvitation repository
     */
    public function __construct()
    {
        $this->projectInvitationRepository = new ProjectInvitationRepository();
    }

    /**
     * Get all project invitations
     * 
     * @return array List of all invitations (with project and user data)
     */
    public function getAll()
    {
        $invitations = $this->projectInvitationRepository->getAll();
        return $this->projectInvitationRepository->attachProjectsAndUsersToMany($invitations);
    }

    /**
     * Get a single invitation by ID
     * 
     * @param int $id Invitation ID
     * @return array Invitation data (with project and user data)
     * @throws NotFoundException If invitation not found
     */
    public function getById($id)
    {
        $invitation = $this->projectInvitationRepository->getById($id);
        
        if (!$invitation) {
            throw new NotFoundException('Invitation not found');
        }
        
        // Attach project and user data
        $invitation = $this->projectInvitationRepository->attachProjectAndUsers($invitation);
        
        return $invitation;
    }

    /**
     * Get all invitations by project_id
     * 
     * @param int $projectId Project ID
     * @return array List of invitations (with project and user data)
     */
    public function getByProjectId($projectId)
    {
        $invitations = $this->projectInvitationRepository->getByProjectId($projectId);
        return $this->projectInvitationRepository->attachProjectsAndUsersToMany($invitations);
    }

    /**
     * Get all invitations by sender_id
     * 
     * @param int $senderId Sender user ID
     * @return array List of invitations (with project and user data)
     */
    public function getBySenderId($senderId)
    {
        $invitations = $this->projectInvitationRepository->getBySenderId($senderId);
        return $this->projectInvitationRepository->attachProjectsAndUsersToMany($invitations);
    }

    /**
     * Get all invitations by receiver_id
     * 
     * @param int $receiverId Receiver user ID
     * @return array List of invitations (with project and user data)
     */
    public function getByReceiverId($receiverId)
    {
        $invitations = $this->projectInvitationRepository->getByReceiverId($receiverId);
        return $this->projectInvitationRepository->attachProjectsAndUsersToMany($invitations);
    }

    /**
     * Get pending invitations for a receiver (not expired)
     * 
     * @param int $receiverId Receiver user ID
     * @return array List of pending invitations (with project and user data)
     */
    public function getPendingByReceiver($receiverId)
    {
        $invitations = $this->projectInvitationRepository->getPendingByReceiver($receiverId);
        return $this->projectInvitationRepository->attachProjectsAndUsersToMany($invitations);
    }

    /**
     * Get invitations by status
     * 
     * @param string $status Invitation status
     * @return array List of invitations (with project and user data)
     */
    public function getByStatus($status)
    {
        // Validate status enum
        $allowedStatuses = ['pending', 'accepted', 'rejected'];
        if (!in_array($status, $allowedStatuses)) {
            throw new ValidationException('Invalid status value', [
                'status' => ['Status must be: pending, accepted, or rejected']
            ]);
        }

        $invitations = $this->projectInvitationRepository->getByStatus($status);
        return $this->projectInvitationRepository->attachProjectsAndUsersToMany($invitations);
    }

    /**
     * Check if invitation has expired
     * 
     * @param array $invitation Invitation data
     * @return bool True if expired
     */
    private function isExpired($invitation)
    {
        if (!isset($invitation['expires_at']) || $invitation['expires_at'] === null) {
            return false; // No expiration date means never expires
        }

        $expiresAt = strtotime($invitation['expires_at']);
        $now = time();
        
        return $expiresAt < $now;
    }

    /**
     * Create a new project invitation
     * 
     * @param array $data Invitation data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Created invitation data (with project and user data)
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user is not authorized to send invitations
     */
    public function create($data, $currentUserId = null)
    {
        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'project_id' => 'required|numeric',
            'sender_id' => 'required|numeric',
            'receiver_id' => 'required|numeric',
            'message' => '',
            'status' => 'max:20',
            'expires_at' => ''
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate that sender_id != receiver_id (can't invite yourself)
        if ($data['sender_id'] == $data['receiver_id']) {
            throw new ValidationException('Cannot create invitation', [
                'receiver_id' => ['You cannot send an invitation to yourself']
            ]);
        }

        // Check if project exists (moved earlier to check owner)
        $project = $this->projectInvitationRepository->getProjectById($data['project_id']);
        if (!$project) {
            throw new NotFoundException('Project not found');
        }

        // Validate status enum if provided
        if (isset($data['status'])) {
            $allowedStatuses = ['pending', 'accepted', 'rejected'];
            if (!in_array($data['status'], $allowedStatuses)) {
                throw new ValidationException('Invalid status value', [
                    'status' => ['Status must be: pending, accepted, or rejected']
                ]);
            }
        }

        // Authorization check: only project owner or admin can send invitations
        if ($currentUserId && $currentUserId != $data['sender_id']) {
            throw new UnauthorizedException('You can only send invitations as yourself');
        }

        // Check if sender exists
        $sender = $this->projectInvitationRepository->getUserById($data['sender_id']);
        if (!$sender) {
            throw new NotFoundException('Sender user not found');
        }

        // Determine if this is a request (student requesting to join) or invitation (owner inviting student)
        $isOwner = $data['sender_id'] == $project['owner_id'];
        $isRequest = !$isOwner; // If sender is not owner, it's a request
        
        // Check if trying to invite the project owner
        // This check ONLY applies to INVITATIONS (when owner is sending), not REQUESTS (when student is requesting)
        if ($isOwner && $data['receiver_id'] == $project['owner_id']) {
            throw new ValidationException('Action not allowed', [
                'receiver_id' => ['You are the owner of "' . ($project['title'] ?? 'this project') . '". Owners can directly manage members without sending invitations.']
            ]);
        }
        
        // Allow both:
        // 1. Project owners/admins can send invitations to students
        // 2. Students can request to collaborate on any project
        if (!$isOwner) {
            // Check if sender is admin (admins can send invitations)
            $isAdmin = false;
            if (isset($sender['role_id'])) {
                $roleModel = new \App\Models\Role();
                $role = $roleModel->find($sender['role_id']);
                if ($role && $role['role_level'] == 1) {
                    $isAdmin = true;
                }
            }
            
            // If not admin, it's a collaboration request (allowed for all students)
            // No need to throw exception - students can request to collaborate
        }

        // Check if receiver exists
        $receiver = $this->projectInvitationRepository->getUserById($data['receiver_id']);
        if (!$receiver) {
            throw new NotFoundException('Receiver user not found');
        }

        // Check if receiver is already a member
        if ($this->projectInvitationRepository->isUserMember($data['project_id'], $data['receiver_id'])) {
            throw new ValidationException('User is already a member', [
                'receiver_id' => ['This user is already a member of this project']
            ]);
        }

        // Check project request limit (only for requests, not invitations)
        // A request is when a student (non-owner) requests to join
        $isRequest = !$isOwner;
        if ($isRequest && isset($project['max_requests']) && $project['max_requests'] !== null && $project['max_requests'] > 0) {
            try {
                $currentRequests = $this->projectInvitationRepository->countPendingRequests(
                    $data['project_id'],
                    $project['owner_id']
                );
                
                if ($currentRequests >= $project['max_requests']) {
                    throw new ValidationException('Project request limit reached', [
                        'project_id' => [
                            'This project has reached the maximum number of allowed requests (' . 
                            $project['max_requests'] . ') and is no longer accepting new participants.'
                        ]
                    ]);
                }
            } catch (\App\Core\Exceptions\ValidationException $e) {
                // Re-throw validation exceptions
                throw $e;
            } catch (\Exception $e) {
                // Log other errors but don't block the request
                error_log('Error checking request limit: ' . $e->getMessage());
                // Continue with request creation if limit check fails
            }
        }

        // Check if pending invitation already exists
        $existing = $this->projectInvitationRepository->getByProjectAndSenderAndReceiver(
            $data['project_id'],
            $data['sender_id'],
            $data['receiver_id']
        );
        if ($existing && $existing['status'] === 'pending') {
            // Check if expired
            if (!$this->isExpired($existing)) {
                throw new ValidationException('Invitation already exists', [
                    'receiver_id' => ['A pending invitation already exists for this user']
                ]);
            }
        }

        // Set default status if not provided
        if (!isset($data['status'])) {
            $data['status'] = 'pending';
        }

        // Create the invitation
        $invitation = $this->projectInvitationRepository->create($data);
        
        // Attach project and user data
        $invitation = $this->projectInvitationRepository->attachProjectAndUsers($invitation);
        
        // Create notification for the receiver (project owner or student who requested)
        $this->createProjectInvitationNotification($invitation, $project, $sender, $receiver);
        
        return $invitation;
    }

    /**
     * Update an existing invitation
     * 
     * @param int $id Invitation ID
     * @param array $data Updated invitation data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated invitation data (with project and user data)
     * @throws NotFoundException If invitation not found
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user is not authorized to update invitation
     */
    public function update($id, $data, $currentUserId = null)
    {
        // Check if invitation exists
        $invitation = $this->projectInvitationRepository->getById($id);
        if (!$invitation) {
            throw new NotFoundException('Invitation not found');
        }

        // Authorization check: only sender or receiver can update
        if ($currentUserId) {
            $isSender = $currentUserId == $invitation['sender_id'];
            $isReceiver = $currentUserId == $invitation['receiver_id'];
            
            if (!$isSender && !$isReceiver) {
                throw new UnauthorizedException('You can only update invitations you sent or received');
            }
        }

        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'message' => '',
            'status' => 'max:20',
            'expires_at' => ''
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate status enum if provided
        if (isset($data['status'])) {
            $allowedStatuses = ['pending', 'accepted', 'rejected'];
            if (!in_array($data['status'], $allowedStatuses)) {
                throw new ValidationException('Invalid status value', [
                    'status' => ['Status must be: pending, accepted, or rejected']
                ]);
            }
        }

        // Don't allow updating project_id, sender_id, or receiver_id
        unset($data['project_id']);
        unset($data['sender_id']);
        unset($data['receiver_id']);

        // Update the invitation
        $updatedInvitation = $this->projectInvitationRepository->update($id, $data);
        
        // Attach project and user data
        $updatedInvitation = $this->projectInvitationRepository->attachProjectAndUsers($updatedInvitation);
        
        return $updatedInvitation;
    }

    /**
     * Accept a pending invitation
     * Automatically creates project member when accepted
     * 
     * @param int $id Invitation ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated invitation data (with project and user data)
     * @throws NotFoundException If invitation not found
     * @throws ValidationException If invitation is not pending or expired
     * @throws UnauthorizedException If user is not the receiver
     */
    public function accept($id, $currentUserId = null)
    {
        $invitation = $this->projectInvitationRepository->getById($id);
        if (!$invitation) {
            throw new NotFoundException('Invitation not found');
        }

        // Authorization check: 
        // - For requests: only the receiver (owner) can accept
        // - For invitations: only the receiver (student) can accept
        $project = $this->projectInvitationRepository->getProjectById($invitation['project_id']);
        
        if (!$project) {
            throw new NotFoundException('Project not found');
        }
        
        // Cast to int to ensure proper comparison (avoid string vs int mismatch)
        $senderId = (int)$invitation['sender_id'];
        $projectOwnerId = (int)$project['owner_id'];
        $receiverId = (int)$invitation['receiver_id'];
        $currentUserId = $currentUserId ? (int)$currentUserId : null;
        
        $isRequest = $senderId != $projectOwnerId;
        
        if ($currentUserId) {
            if ($isRequest) {
                // For requests: receiver (owner) must accept
                if ($currentUserId != $receiverId) {
                    throw new UnauthorizedException(
                        'Only the project owner can accept join requests. ' .
                        'You are not authorized to accept this request.'
                    );
                }
            } else {
                // For invitations: receiver (student) must accept
                if ($currentUserId != $receiverId) {
                    throw new UnauthorizedException(
                        'Only the receiver can accept invitations. ' .
                        'This appears to be an invitation sent by the project owner, not a join request. ' .
                        'Only the invited student can accept it.'
                    );
                }
            }
        } else {
            throw new UnauthorizedException('Authentication required to accept invitation');
        }

        // Check if invitation is pending
        if ($invitation['status'] !== 'pending') {
            throw new ValidationException('Invitation is not pending', [
                'status' => ['Only pending invitations can be accepted']
            ]);
        }

        // Check if invitation has expired
        if ($this->isExpired($invitation)) {
            throw new ValidationException('Invitation has expired', [
                'expires_at' => ['This invitation has expired']
            ]);
        }

        // Project already loaded above for authorization check
        
        // Determine which user to add as project member
        // If it's a request: sender (student) joins the project
        // If it's an invitation: receiver (student) joins the project
        $userIdToAdd = $isRequest ? $senderId : $receiverId;
        
        // Check if user is already a member (in case of race condition or duplicate accept)
        if ($this->projectInvitationRepository->isUserMember($invitation['project_id'], $userIdToAdd)) {
            throw new ValidationException('User is already a member', [
                'user_id' => ['This user is already a member of this project']
            ]);
        }
        
        $this->projectInvitationRepository->addProjectMember(
            $invitation['project_id'],
            $userIdToAdd,
            'Member' // Default role when accepting invitation/request
        );

        // Update invitation status to accepted
        $updatedInvitation = $this->projectInvitationRepository->update($id, ['status' => 'accepted']);
        
        // Attach project and user data
        $updatedInvitation = $this->projectInvitationRepository->attachProjectAndUsers($updatedInvitation);
        
        // Create notification
        // Project already loaded above, reuse it
        $sender = $this->projectInvitationRepository->getUserById($senderId);
        $receiver = $this->projectInvitationRepository->getUserById($receiverId);
        
        // $isRequest already calculated above, reuse it
        
        if ($isRequest) {
            // Student requested to join - notify the student (sender) that owner accepted
            $this->createProjectRequestAcceptedNotification($updatedInvitation, $project, $sender, $receiver);
        } else {
            // Owner invited student - notify the owner (sender) that student accepted
            $this->createProjectInvitationAcceptedNotification($updatedInvitation, $project, $sender, $receiver);
        }
        
        return $updatedInvitation;
    }

    /**
     * Reject a pending invitation
     * 
     * @param int $id Invitation ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated invitation data (with project and user data)
     * @throws NotFoundException If invitation not found
     * @throws ValidationException If invitation is not pending
     * @throws UnauthorizedException If user is not the receiver
     */
    public function reject($id, $currentUserId = null)
    {
        $invitation = $this->projectInvitationRepository->getById($id);
        if (!$invitation) {
            throw new NotFoundException('Invitation not found');
        }

        // Authorization check:
        // - For requests: only the receiver (owner) can reject
        // - For invitations: only the receiver (student) can reject
        $project = $this->projectInvitationRepository->getProjectById($invitation['project_id']);
        
        // Cast to int to ensure proper comparison (avoid string vs int mismatch)
        $senderId = (int)$invitation['sender_id'];
        $projectOwnerId = (int)$project['owner_id'];
        $receiverId = (int)$invitation['receiver_id'];
        $currentUserId = $currentUserId ? (int)$currentUserId : null;
        
        $isRequest = $senderId != $projectOwnerId;
        
        if ($currentUserId) {
            if ($isRequest) {
                // For requests: receiver (owner) must reject
                if ($currentUserId != $receiverId) {
                    throw new UnauthorizedException('Only the project owner can reject join requests');
                }
            } else {
                // For invitations: receiver (student) must reject
                if ($currentUserId != $receiverId) {
                    throw new UnauthorizedException('Only the receiver can reject invitations');
                }
            }
        }

        // Check if invitation is pending
        if ($invitation['status'] !== 'pending') {
            throw new ValidationException('Invitation is not pending', [
                'status' => ['Only pending invitations can be rejected']
            ]);
        }

        // Update invitation status to rejected
        $updatedInvitation = $this->projectInvitationRepository->update($id, ['status' => 'rejected']);
        
        // Attach project and user data
        $updatedInvitation = $this->projectInvitationRepository->attachProjectAndUsers($updatedInvitation);
        
        // Create notification for rejection
        $project = $this->projectInvitationRepository->getProjectById($invitation['project_id']);
        $sender = $this->projectInvitationRepository->getUserById($invitation['sender_id']);
        $receiver = $this->projectInvitationRepository->getUserById($invitation['receiver_id']);
        
        // Determine if this is a request or invitation
        $isRequest = $invitation['sender_id'] != $project['owner_id'];
        
        if ($isRequest) {
            // Student requested to join - notify the student (sender) that owner rejected
            $this->createProjectRequestRejectedNotification($updatedInvitation, $project, $sender, $receiver);
        } else {
            // Owner invited student - notify the student (receiver) that owner rejected
            $this->createProjectInvitationRejectedNotification($updatedInvitation, $project, $sender, $receiver);
        }
        
        return $updatedInvitation;
    }

    /**
     * Delete an invitation
     * 
     * @param int $id Invitation ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If invitation not found
     * @throws UnauthorizedException If user is not authorized to delete invitation
     */
    public function delete($id, $currentUserId = null)
    {
        // Check if invitation exists
        $invitation = $this->projectInvitationRepository->getById($id);
        if (!$invitation) {
            throw new NotFoundException('Invitation not found');
        }

        // Authorization check: only sender or receiver can delete
        if ($currentUserId) {
            $isSender = $currentUserId == $invitation['sender_id'];
            $isReceiver = $currentUserId == $invitation['receiver_id'];
            
            if (!$isSender && !$isReceiver) {
                // Check if current user is admin
                $currentUser = $this->projectInvitationRepository->getUserById($currentUserId);
                if (!$currentUser || !isset($currentUser['role_id'])) {
                    throw new UnauthorizedException('You can only delete invitations you sent or received');
                }
                
                $roleModel = new \App\Models\Role();
                $role = $roleModel->find($currentUser['role_id']);
                if (!$role || $role['role_level'] != 1) {
                    throw new UnauthorizedException('You can only delete invitations you sent or received');
                }
            }
        }

        // Delete the invitation
        return $this->projectInvitationRepository->delete($id);
    }

    /**
     * Create notification when project invitation is sent
     * 
     * @param array $invitation Invitation data
     * @param array $project Project data
     * @param array $sender Sender user data
     * @param array $receiver Receiver user data
     */
    private function createProjectInvitationNotification($invitation, $project, $sender, $receiver)
    {
        try {
            $notificationService = new NotificationService();
            
            // Determine if this is a request (student requesting to join) or invitation (owner inviting student)
            $isRequest = $sender['id'] != $project['owner_id'];
            
            if ($isRequest) {
                // Student is requesting to join - notify project owner
                $notificationService->create([
                    'user_id' => $project['owner_id'],
                    'type' => 'project_invite',
                    'title' => 'New Collaboration Request',
                    'message' => $sender['full_name'] . ' wants to collaborate on your project "' . $project['title'] . '"' . 
                                ($invitation['message'] ? ': ' . $invitation['message'] : '')
                ], $sender['id']); // Allow sender to create notification for owner
            } else {
                // Owner is inviting student - notify the student
                $notificationService->create([
                    'user_id' => $receiver['id'],
                    'type' => 'project_invite',
                    'title' => 'Project Invitation',
                    'message' => $sender['full_name'] . ' invited you to collaborate on "' . $project['title'] . '"' . 
                                ($invitation['message'] ? ': ' . $invitation['message'] : '')
                ], $sender['id']); // Allow sender (owner) to create notification for receiver
            }
        } catch (\Exception $e) {
            // Log error but don't fail the invitation creation
            error_log('Error creating project invitation notification: ' . $e->getMessage());
        }
    }

    /**
     * Create notification when project invitation is accepted (owner invited student)
     * 
     * @param array $invitation Invitation data
     * @param array $project Project data
     * @param array $sender Sender user data (owner)
     * @param array $receiver Receiver user data (student)
     */
    private function createProjectInvitationAcceptedNotification($invitation, $project, $sender, $receiver)
    {
        try {
            $notificationService = new NotificationService();
            
            // Notify the sender (project owner) that invitation was accepted
            $notificationService->create([
                'user_id' => $sender['id'],
                'type' => 'project_update',
                'title' => 'Collaboration Invitation Accepted',
                'message' => $receiver['full_name'] . ' accepted your invitation to collaborate on "' . $project['title'] . '"'
            ], $receiver['id']);
        } catch (\Exception $e) {
            error_log('Error creating project invitation accepted notification: ' . $e->getMessage());
        }
    }

    /**
     * Create notification when project request is accepted (student requested to join)
     * 
     * @param array $invitation Invitation data
     * @param array $project Project data
     * @param array $sender Sender user data (student)
     * @param array $receiver Receiver user data (owner)
     */
    private function createProjectRequestAcceptedNotification($invitation, $project, $sender, $receiver)
    {
        try {
            $notificationService = new NotificationService();
            
            // Notify the sender (student) that their request was accepted
            $notificationService->create([
                'user_id' => $sender['id'],
                'type' => 'project_update',
                'title' => 'Request Accepted! 🎉',
                'message' => $receiver['full_name'] . ' accepted your request to join "' . $project['title'] . '". You can now access the collaboration workspace!'
            ], $receiver['id']);
        } catch (\Exception $e) {
            error_log('Error creating project request accepted notification: ' . $e->getMessage());
        }
    }

    /**
     * Create notification when project request is rejected (student requested to join)
     * 
     * @param array $invitation Invitation data
     * @param array $project Project data
     * @param array $sender Sender user data (student)
     * @param array $receiver Receiver user data (owner)
     */
    private function createProjectRequestRejectedNotification($invitation, $project, $sender, $receiver)
    {
        try {
            $notificationService = new NotificationService();
            
            // Notify the sender (student) that their request was rejected
            $notificationService->create([
                'user_id' => $sender['id'],
                'type' => 'project_update',
                'title' => 'Request Declined',
                'message' => 'Your request to join "' . $project['title'] . '" was declined.'
            ], $receiver['id']);
        } catch (\Exception $e) {
            error_log('Error creating project request rejected notification: ' . $e->getMessage());
        }
    }

    /**
     * Create notification when project invitation is rejected (owner invited student)
     * 
     * @param array $invitation Invitation data
     * @param array $project Project data
     * @param array $sender Sender user data (owner)
     * @param array $receiver Receiver user data (student)
     */
    private function createProjectInvitationRejectedNotification($invitation, $project, $sender, $receiver)
    {
        try {
            $notificationService = new NotificationService();
            
            // Notify the receiver (student) that invitation was rejected
            $notificationService->create([
                'user_id' => $receiver['id'],
                'type' => 'project_update',
                'title' => 'Invitation Declined',
                'message' => 'Your invitation to join "' . $project['title'] . '" was declined.'
            ], $sender['id']);
        } catch (\Exception $e) {
            error_log('Error creating project invitation rejected notification: ' . $e->getMessage());
        }
    }
}




