<?php

namespace App\Models;

use App\Core\Model;

/**
 * ProjectInvitation Model
 * Handles all database operations for the project_invitations table
 * This table stores project invitations sent to users
 */
class ProjectInvitation extends Model
{
    // Table name in database
    protected $table = 'project_invitations';
    
    // Primary key column name
    protected $primaryKey = 'id';

    /**
     * Find invitation by project_id, sender_id, and receiver_id
     * 
     * @param int $projectId Project ID
     * @param int $senderId Sender user ID
     * @param int $receiverId Receiver user ID
     * @return array|null Returns invitation data or null if not found
     */
    public function findByProjectAndSenderAndReceiver($projectId, $senderId, $receiverId)
    {
        $stmt = $this->db->prepare("SELECT * FROM `{$this->table}` WHERE project_id = ? AND sender_id = ? AND receiver_id = ?");
        $stmt->execute([$projectId, $senderId, $receiverId]);
        $result = $stmt->fetch(\PDO::FETCH_ASSOC);
        return $result ?: null;
    }

    /**
     * Find all invitations by project_id
     * 
     * @param int $projectId Project ID
     * @return array List of invitations
     */
    public function findByProjectId($projectId)
    {
        return $this->where('project_id', $projectId);
    }

    /**
     * Find all invitations by sender_id
     * 
     * @param int $senderId Sender user ID
     * @return array List of invitations
     */
    public function findBySenderId($senderId)
    {
        return $this->where('sender_id', $senderId);
    }

    /**
     * Find all invitations by receiver_id
     * 
     * @param int $receiverId Receiver user ID
     * @return array List of invitations
     */
    public function findByReceiverId($receiverId)
    {
        return $this->where('receiver_id', $receiverId);
    }

    /**
     * Find invitations by status
     * 
     * @param string $status Invitation status (pending, accepted, rejected)
     * @return array List of invitations
     */
    public function findByStatus($status)
    {
        return $this->where('status', $status);
    }

    /**
     * Find pending invitations for a receiver
     * 
     * @param int $receiverId Receiver user ID
     * @return array List of pending invitations
     */
    public function findPendingByReceiver($receiverId)
    {
        $stmt = $this->db->prepare("SELECT * FROM `{$this->table}` WHERE receiver_id = ? AND status = 'pending' AND (expires_at IS NULL OR expires_at > NOW())");
        $stmt->execute([$receiverId]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }
}




