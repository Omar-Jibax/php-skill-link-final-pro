<?php

namespace App\Models;

use App\Core\Model;

/**
 * Session Model
 * Handles all database operations for the sessions table
 */
class Session extends Model
{
    // Table name in database
    protected $table = 'sessions';
    
    // Primary key column name
    protected $primaryKey = 'id';

    /**
     * Find sessions by mentor_id
     * 
     * @param int $mentorId Mentor ID
     * @return array List of sessions
     */
    public function findByMentorId($mentorId)
    {
        return $this->where('mentor_id', $mentorId);
    }

    /**
     * Find sessions by mentee_id
     * 
     * @param int $menteeId Mentee ID
     * @return array List of sessions
     */
    public function findByMenteeId($menteeId)
    {
        return $this->where('mentee_id', $menteeId);
    }

    /**
     * Find sessions by status
     * 
     * @param string $status Session status
     * @return array List of sessions with the specified status
     */
    public function findByStatus($status)
    {
        return $this->where('status', $status);
    }

    /**
     * Find active sessions (scheduled or in_progress that haven't ended yet)
     * 
     * @param int $mentorId Mentor ID
     * @return array List of active sessions
     */
    public function findActiveSessions($mentorId)
    {
        // Active sessions are:
        // 1. Status is 'scheduled' or 'in_progress'
        // 2. end_time is in the future (session hasn't ended)
        // 3. Optionally: scheduled sessions that have started (start_time <= NOW()) are also considered active
        $stmt = $this->db->prepare("
            SELECT * FROM {$this->table} 
            WHERE mentor_id = ? 
            AND status IN ('scheduled', 'in_progress') 
            AND end_time >= NOW() 
            ORDER BY start_time ASC
        ");
        $stmt->execute([$mentorId]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    /**
     * Find upcoming sessions
     * 
     * @param int $mentorId Mentor ID
     * @return array List of upcoming sessions
     */
    public function findUpcomingSessions($mentorId)
    {
        $stmt = $this->db->prepare("SELECT * FROM {$this->table} WHERE mentor_id = ? AND status = 'scheduled' AND start_time > NOW() ORDER BY start_time ASC");
        $stmt->execute([$mentorId]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }
}

