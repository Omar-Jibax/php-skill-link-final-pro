<?php

namespace App\Repository;

use App\Models\ProjectInvitation;
use App\Models\Project;
use App\Models\User;
use App\Models\ProjectMember;

/**
 * ProjectInvitation Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to project invitations
 */
class ProjectInvitationRepository
{
    private $projectInvitationModel;

    /**
     * Constructor - Initialize the ProjectInvitation model
     */
    public function __construct()
    {
        $this->projectInvitationModel = new ProjectInvitation();
    }

    /**
     * Get all project invitations from database
     * 
     * @return array List of all project invitations
     */
    public function getAll()
    {
        return $this->projectInvitationModel->all();
    }

    /**
     * Get a single invitation by ID
     * 
     * @param int $id Invitation ID
     * @return array|null Invitation data or null if not found
     */
    public function getById($id)
    {
        return $this->projectInvitationModel->find($id);
    }

    /**
     * Get invitation by project_id, sender_id, and receiver_id
     * 
     * @param int $projectId Project ID
     * @param int $senderId Sender user ID
     * @param int $receiverId Receiver user ID
     * @return array|null Invitation data or null if not found
     */
    public function getByProjectAndSenderAndReceiver($projectId, $senderId, $receiverId)
    {
        return $this->projectInvitationModel->findByProjectAndSenderAndReceiver($projectId, $senderId, $receiverId);
    }

    /**
     * Get all invitations by project_id
     * 
     * @param int $projectId Project ID
     * @return array List of invitations
     */
    public function getByProjectId($projectId)
    {
        return $this->projectInvitationModel->findByProjectId($projectId);
    }

    /**
     * Get all invitations by sender_id
     * 
     * @param int $senderId Sender user ID
     * @return array List of invitations
     */
    public function getBySenderId($senderId)
    {
        return $this->projectInvitationModel->findBySenderId($senderId);
    }

    /**
     * Get all invitations by receiver_id
     * 
     * @param int $receiverId Receiver user ID
     * @return array List of invitations
     */
    public function getByReceiverId($receiverId)
    {
        return $this->projectInvitationModel->findByReceiverId($receiverId);
    }

    /**
     * Get invitations by status
     * 
     * @param string $status Invitation status
     * @return array List of invitations
     */
    public function getByStatus($status)
    {
        return $this->projectInvitationModel->findByStatus($status);
    }

    /**
     * Get pending invitations for a receiver (not expired)
     * 
     * @param int $receiverId Receiver user ID
     * @return array List of pending invitations
     */
    public function getPendingByReceiver($receiverId)
    {
        return $this->projectInvitationModel->findPendingByReceiver($receiverId);
    }

    /**
     * Count pending requests for a project (where sender is not the owner)
     * 
     * @param int $projectId Project ID
     * @param int $ownerId Project owner ID
     * @return int Number of pending requests
     */
    public function countPendingRequests($projectId, $ownerId)
    {
        try {
            // Use Database directly to avoid reflection issues
            $db = \App\Core\Database::getInstance();
            
            $stmt = $db->prepare("
                SELECT COUNT(*) as count 
                FROM project_invitations 
                WHERE project_id = ? 
                AND sender_id != ? 
                AND receiver_id = ? 
                AND status = 'pending'
            ");
            $stmt->execute([$projectId, $ownerId, $ownerId]);
            $result = $stmt->fetch(\PDO::FETCH_ASSOC);
            return (int)($result['count'] ?? 0);
        } catch (\Exception $e) {
            // Log error and return 0 to prevent blocking requests
            error_log('Error counting pending requests: ' . $e->getMessage());
            return 0;
        }
    }

    /**
     * Create a new invitation
     * 
     * @param array $data Invitation data (must include 'project_id', 'sender_id', 'receiver_id')
     * @return array Created invitation data
     */
    public function create($data)
    {
        return $this->projectInvitationModel->create($data);
    }

    /**
     * Update an existing invitation
     * 
     * @param int $id Invitation ID
     * @param array $data Updated invitation data
     * @return array Updated invitation data
     */
    public function update($id, $data)
    {
        return $this->projectInvitationModel->update($id, $data);
    }

    /**
     * Delete an invitation
     * 
     * @param int $id Invitation ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->projectInvitationModel->delete($id);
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
     * Get user data by ID
     * 
     * @param int $userId User ID
     * @return array|null User data or null if not found
     */
    public function getUserById($userId)
    {
        $userModel = new User();
        return $userModel->find($userId);
    }

    /**
     * Check if user is already a member of the project
     * 
     * @param int $projectId Project ID
     * @param int $userId User ID
     * @return bool True if user is a member
     */
    public function isUserMember($projectId, $userId)
    {
        $projectMemberModel = new ProjectMember();
        $member = $projectMemberModel->findByProjectAndUser($projectId, $userId);
        return $member !== null;
    }

    /**
     * Add user as project member
     * 
     * @param int $projectId Project ID
     * @param int $userId User ID
     * @param string $role Member role (default: 'Member')
     * @return array Created project member data
     */
    public function addProjectMember($projectId, $userId, $role = 'Member')
    {
        $projectMemberModel = new ProjectMember();
        return $projectMemberModel->create([
            'project_id' => $projectId,
            'user_id' => $userId,
            'role' => $role
        ]);
    }

    /**
     * Attach project, sender, and receiver data to invitation
     * 
     * @param array $invitation Invitation data
     * @return array Invitation data with project and user information
     */
    public function attachProjectAndUsers($invitation)
    {
        // Attach project data
        if (isset($invitation['project_id'])) {
            $project = $this->getProjectById($invitation['project_id']);
            if ($project) {
                $invitation['project'] = $project;
            } else {
                $invitation['project'] = null;
            }
        }

        // Attach sender data
        if (isset($invitation['sender_id'])) {
            $sender = $this->getUserById($invitation['sender_id']);
            if ($sender) {
                unset($sender['password_hash']); // Remove password for security
                $invitation['sender'] = $sender;
            } else {
                $invitation['sender'] = null;
            }
        }

        // Attach receiver data
        if (isset($invitation['receiver_id'])) {
            $receiver = $this->getUserById($invitation['receiver_id']);
            if ($receiver) {
                unset($receiver['password_hash']); // Remove password for security
                $invitation['receiver'] = $receiver;
            } else {
                $invitation['receiver'] = null;
            }
        }

        return $invitation;
    }

    /**
     * Attach project and user data to multiple invitations
     * 
     * @param array $invitationsList Array of invitation data
     * @return array Array of invitations with project and user information
     */
    public function attachProjectsAndUsersToMany($invitationsList)
    {
        return array_map([$this, 'attachProjectAndUsers'], $invitationsList);
    }
}




