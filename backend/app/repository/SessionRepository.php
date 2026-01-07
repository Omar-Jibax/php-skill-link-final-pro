<?php

namespace App\Repository;

use App\Models\Session;
use App\Models\User;

/**
 * Session Repository
 * Acts as a data access layer between Service and Model
 * Contains methods for complex database queries related to sessions
 */
class SessionRepository
{
    private $sessionModel;

    /**
     * Constructor - Initialize the Session model
     */
    public function __construct()
    {
        $this->sessionModel = new Session();
    }

    /**
     * Get all sessions from database
     * 
     * @return array List of all sessions
     */
    public function getAll()
    {
        return $this->sessionModel->all();
    }

    /**
     * Get a single session by ID
     * 
     * @param int $id Session ID
     * @return array|null Session data or null if not found
     */
    public function getById($id)
    {
        return $this->sessionModel->find($id);
    }

    /**
     * Get sessions by mentor_id
     * 
     * @param int $mentorId Mentor ID
     * @return array List of sessions
     */
    public function getByMentorId($mentorId)
    {
        return $this->sessionModel->findByMentorId($mentorId);
    }

    /**
     * Get sessions by mentee_id
     * 
     * @param int $menteeId Mentee ID
     * @return array List of sessions
     */
    public function getByMenteeId($menteeId)
    {
        return $this->sessionModel->findByMenteeId($menteeId);
    }

    /**
     * Get sessions by status
     * 
     * @param string $status Session status
     * @return array List of sessions with the specified status
     */
    public function getByStatus($status)
    {
        return $this->sessionModel->findByStatus($status);
    }

    /**
     * Get active sessions for a mentor
     * 
     * @param int $mentorId Mentor ID
     * @return array List of active sessions
     */
    public function getActiveSessions($mentorId)
    {
        return $this->sessionModel->findActiveSessions($mentorId);
    }

    /**
     * Get upcoming sessions for a mentor
     * 
     * @param int $mentorId Mentor ID
     * @return array List of upcoming sessions
     */
    public function getUpcomingSessions($mentorId)
    {
        return $this->sessionModel->findUpcomingSessions($mentorId);
    }

    /**
     * Create a new session
     * 
     * @param array $data Session data
     * @return array Created session data
     */
    public function create($data)
    {
        return $this->sessionModel->create($data);
    }

    /**
     * Update an existing session
     * 
     * @param int $id Session ID
     * @param array $data Updated session data
     * @return array Updated session data
     */
    public function update($id, $data)
    {
        return $this->sessionModel->update($id, $data);
    }

    /**
     * Delete a session
     * 
     * @param int $id Session ID
     * @return bool True if deleted successfully
     */
    public function delete($id)
    {
        return $this->sessionModel->delete($id);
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
     * Attach user data to session
     * 
     * @param array $session Session data
     * @return array Session data with user information
     */
    public function attachUsers($session)
    {
        // Attach mentor data
        if (isset($session['mentor_id'])) {
            $mentor = $this->getUserById($session['mentor_id']);
            if ($mentor) {
                unset($mentor['password_hash']); // Remove password for security
                $session['mentor'] = $mentor;
            } else {
                $session['mentor'] = null;
            }
        }

        // Attach mentee data
        if (isset($session['mentee_id']) && $session['mentee_id']) {
            $mentee = $this->getUserById($session['mentee_id']);
            if ($mentee) {
                unset($mentee['password_hash']); // Remove password for security
                $session['mentee'] = $mentee;
            } else {
                $session['mentee'] = null;
            }
        } else {
            $session['mentee'] = null;
        }

        return $session;
    }

    /**
     * Attach user data to multiple sessions
     * 
     * @param array $sessionsList Array of session data
     * @return array Array of sessions with user information
     */
    public function attachUsersToMany($sessionsList)
    {
        return array_map([$this, 'attachUsers'], $sessionsList);
    }
}
























