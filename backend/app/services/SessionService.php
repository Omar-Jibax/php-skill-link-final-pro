<?php

namespace App\Services;

use App\Repository\SessionRepository;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;

/**
 * Session Service
 * Contains business logic for session operations
 * Handles validation and data processing before database operations
 */
class SessionService
{
    private $sessionRepository;

    /**
     * Constructor - Initialize the Session repository
     */
    public function __construct()
    {
        $this->sessionRepository = new SessionRepository();
    }

    /**
     * Get all sessions
     * 
     * @return array List of all sessions (with user data)
     */
    public function getAll()
    {
        $sessions = $this->sessionRepository->getAll();
        return $this->sessionRepository->attachUsersToMany($sessions);
    }

    /**
     * Get a single session by ID
     * 
     * @param int $id Session ID
     * @return array Session data (with user data)
     * @throws NotFoundException If session not found
     */
    public function getById($id)
    {
        $session = $this->sessionRepository->getById($id);
        
        if (!$session) {
            throw new NotFoundException('Session not found');
        }
        
        // Attach user data
        $session = $this->sessionRepository->attachUsers($session);
        
        return $session;
    }

    /**
     * Get sessions by mentor_id
     * 
     * @param int $mentorId Mentor ID
     * @return array List of sessions (with user data)
     */
    public function getByMentorId($mentorId)
    {
        $sessions = $this->sessionRepository->getByMentorId($mentorId);
        return $this->sessionRepository->attachUsersToMany($sessions);
    }

    /**
     * Get sessions by mentee_id
     * 
     * @param int $menteeId Mentee ID
     * @return array List of sessions (with user data)
     */
    public function getByMenteeId($menteeId)
    {
        $sessions = $this->sessionRepository->getByMenteeId($menteeId);
        return $this->sessionRepository->attachUsersToMany($sessions);
    }

    /**
     * Get active sessions for a mentor
     * 
     * @param int $mentorId Mentor ID
     * @return array List of active sessions (with user data)
     */
    public function getActiveSessions($mentorId)
    {
        $sessions = $this->sessionRepository->getActiveSessions($mentorId);
        return $this->sessionRepository->attachUsersToMany($sessions);
    }

    /**
     * Get upcoming sessions for a mentor
     * 
     * @param int $mentorId Mentor ID
     * @return array List of upcoming sessions (with user data)
     */
    public function getUpcomingSessions($mentorId)
    {
        $sessions = $this->sessionRepository->getUpcomingSessions($mentorId);
        return $this->sessionRepository->attachUsersToMany($sessions);
    }

    /**
     * Create a new session
     * 
     * @param array $data Session data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Created session data (with user data)
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to create session for another mentor
     */
    public function create($data, $currentUserId = null)
    {
        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'mentor_id' => 'required|numeric',
            'title' => 'required|min:3|max:200',
            'start_time' => 'required',
            'end_time' => 'required',
            'status' => 'max:20',
            'meeting_platform' => 'max:50',
            'meeting_link' => 'max:500',
            'location' => 'max:200'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate that end_time is after start_time
        $startTime = strtotime($data['start_time']);
        $endTime = strtotime($data['end_time']);
        
        if ($endTime <= $startTime) {
            throw new ValidationException('Invalid time range', [
                'end_time' => ['End time must be after start time']
            ]);
        }

        // Validate status enum if provided
        if (isset($data['status'])) {
            $allowedStatuses = ['scheduled', 'in_progress', 'completed', 'cancelled'];
            if (!in_array($data['status'], $allowedStatuses)) {
                throw new ValidationException('Invalid status value', [
                    'status' => ['Status must be: scheduled, in_progress, completed, or cancelled']
                ]);
            }
        }

        // Validate meeting_platform enum if provided
        if (isset($data['meeting_platform'])) {
            $allowedPlatforms = ['zoom', 'google-meet', 'microsoft-teams', 'in-person', 'other'];
            if (!in_array($data['meeting_platform'], $allowedPlatforms)) {
                throw new ValidationException('Invalid platform value', [
                    'meeting_platform' => ['Platform must be: zoom, google-meet, microsoft-teams, in-person, or other']
                ]);
            }
        }

        // Authorization check: users can only create sessions for themselves as mentor
        if ($currentUserId && $currentUserId != $data['mentor_id']) {
            throw new UnauthorizedException('You can only create sessions for yourself as mentor');
        }

        // Check if mentor exists
        $mentor = $this->sessionRepository->getUserById($data['mentor_id']);
        if (!$mentor) {
            throw new NotFoundException('Mentor not found');
        }

        // Check if mentee exists (if provided)
        if (isset($data['mentee_id']) && $data['mentee_id']) {
            $mentee = $this->sessionRepository->getUserById($data['mentee_id']);
            if (!$mentee) {
                throw new NotFoundException('Mentee not found');
            }
        }

        // Set default status if not provided
        if (!isset($data['status'])) {
            $data['status'] = 'scheduled';
        }

        // Set default meeting_platform if not provided
        if (!isset($data['meeting_platform'])) {
            $data['meeting_platform'] = 'zoom';
        }

        // Create the session
        $session = $this->sessionRepository->create($data);
        
        // Attach user data
        $session = $this->sessionRepository->attachUsers($session);
        
        // Send notifications to mentees
        try {
            $notificationService = new \App\Services\NotificationService();
            $connectionService = new \App\Services\ConnectionService();
            
            // Get mentor info for the notification
            $mentorName = $mentor['full_name'] ?? 'Your mentor';
            $sessionTitle = $data['title'] ?? 'a session';
            $sessionId = $session['id'] ?? null;
            
            // Format start time for notification
            $startTimeFormatted = date('F j, Y \a\t g:i A', strtotime($data['start_time']));
            
            // If session has a specific mentee, notify only that mentee
            if (isset($data['mentee_id']) && $data['mentee_id']) {
                $notificationService->create([
                    'user_id' => $data['mentee_id'],
                    'sender_id' => $currentUserId,
                    'type' => 'session_created',
                    'title' => 'New Session Created 📅',
                    'message' => $mentorName . ' created a new session: "' . $sessionTitle . '" scheduled for ' . $startTimeFormatted,
                    'link' => $sessionId ? '/sessions/' . $sessionId : '/sessions'
                ], $currentUserId);
            } else {
                // If no specific mentee, notify all mentees of this mentor
                // Get all accepted connections (mentees) for this mentor
                try {
                    $connectionRepository = new \App\Repository\ConnectionRepository();
                    $menteeConnections = $connectionRepository->getAcceptedConnections($data['mentor_id'], 'request');
                    
                    foreach ($menteeConnections as $connection) {
                        // Determine mentee user ID from connection structure
                        // In mentorship: mentor is target_user_id, student is user_id
                        $menteeId = null;
                        if ($connection['target_user_id'] == $data['mentor_id']) {
                            // Mentor is the target, so student is the initiator (user_id)
                            $menteeId = $connection['user_id'];
                        } elseif ($connection['user_id'] == $data['mentor_id']) {
                            // Mentor is the initiator, so student is the target
                            $menteeId = $connection['target_user_id'];
                        }
                        
                        if ($menteeId && $menteeId != $data['mentor_id']) {
                            $notificationService->create([
                                'user_id' => $menteeId,
                                'sender_id' => $currentUserId,
                                'type' => 'session_created',
                                'title' => 'New Session Created 📅',
                                'message' => $mentorName . ' created a new session: "' . $sessionTitle . '" scheduled for ' . $startTimeFormatted,
                                'link' => $sessionId ? '/sessions/' . $sessionId : '/sessions'
                            ], $currentUserId);
                        }
                    }
                } catch (\Exception $e) {
                    error_log('Error getting mentees for session notification: ' . $e->getMessage());
                }
            }
        } catch (\Exception $e) {
            // Log error but don't fail the session creation
            error_log('Error sending session notification: ' . $e->getMessage());
        }
        
        return $session;
    }

    /**
     * Update an existing session
     * 
     * @param int $id Session ID
     * @param array $data Updated session data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated session data (with user data)
     * @throws NotFoundException If session not found
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to update another mentor's session
     */
    public function update($id, $data, $currentUserId = null)
    {
        // Check if session exists
        $session = $this->sessionRepository->getById($id);
        if (!$session) {
            throw new NotFoundException('Session not found');
        }

        // Authorization check: only the mentor can update their own sessions
        if ($currentUserId && $currentUserId != $session['mentor_id']) {
            throw new UnauthorizedException('You can only update your own sessions');
        }

        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'title' => 'min:3|max:200',
            'start_time' => '',
            'end_time' => '',
            'status' => 'max:20',
            'meeting_platform' => 'max:50',
            'meeting_link' => 'max:500',
            'location' => 'max:200'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate that end_time is after start_time if both are provided
        if (isset($data['start_time']) && isset($data['end_time'])) {
            $startTime = strtotime($data['start_time']);
            $endTime = strtotime($data['end_time']);
            
            if ($endTime <= $startTime) {
                throw new ValidationException('Invalid time range', [
                    'end_time' => ['End time must be after start time']
                ]);
            }
        } elseif (isset($data['end_time'])) {
            // If only end_time is provided, check against existing start_time
            $startTime = strtotime($session['start_time']);
            $endTime = strtotime($data['end_time']);
            
            if ($endTime <= $startTime) {
                throw new ValidationException('Invalid time range', [
                    'end_time' => ['End time must be after start time']
                ]);
            }
        } elseif (isset($data['start_time'])) {
            // If only start_time is provided, check against existing end_time
            $startTime = strtotime($data['start_time']);
            $endTime = strtotime($session['end_time']);
            
            if ($endTime <= $startTime) {
                throw new ValidationException('Invalid time range', [
                    'start_time' => ['Start time must be before end time']
                ]);
            }
        }

        // Validate status enum if provided
        if (isset($data['status'])) {
            $allowedStatuses = ['scheduled', 'in_progress', 'completed', 'cancelled'];
            if (!in_array($data['status'], $allowedStatuses)) {
                throw new ValidationException('Invalid status value', [
                    'status' => ['Status must be: scheduled, in_progress, completed, or cancelled']
                ]);
            }
        }

        // Validate meeting_platform enum if provided
        if (isset($data['meeting_platform'])) {
            $allowedPlatforms = ['zoom', 'google-meet', 'microsoft-teams', 'in-person', 'other'];
            if (!in_array($data['meeting_platform'], $allowedPlatforms)) {
                throw new ValidationException('Invalid platform value', [
                    'meeting_platform' => ['Platform must be: zoom, google-meet, microsoft-teams, in-person, or other']
                ]);
            }
        }

        // Don't allow updating mentor_id
        unset($data['mentor_id']);

        // Update the session
        $updatedSession = $this->sessionRepository->update($id, $data);
        
        // Attach user data
        $updatedSession = $this->sessionRepository->attachUsers($updatedSession);
        
        // Send notification if session was cancelled or updated
        if (isset($data['status'])) {
            try {
                $notificationService = new \App\Services\NotificationService();
                $mentorName = $session['mentor']['full_name'] ?? $session['mentor_name'] ?? 'Your mentor';
                $sessionTitle = $session['title'] ?? 'a session';
                
                // Notify mentee if session has a mentee
                if (isset($session['mentee_id']) && $session['mentee_id']) {
                    if ($data['status'] === 'cancelled') {
                        $notificationService->create([
                            'user_id' => $session['mentee_id'],
                            'sender_id' => $currentUserId,
                            'type' => 'session_cancelled',
                            'title' => 'Session Cancelled',
                            'message' => $mentorName . ' has cancelled the session: "' . $sessionTitle . '"',
                            'link' => '/sessions'
                        ], $currentUserId);
                    } else {
                        $notificationService->create([
                            'user_id' => $session['mentee_id'],
                            'sender_id' => $currentUserId,
                            'type' => 'session_updated',
                            'title' => 'Session Updated',
                            'message' => $mentorName . ' has updated the session: "' . $sessionTitle . '"',
                            'link' => '/sessions/' . $id
                        ], $currentUserId);
                    }
                }
            } catch (\Exception $e) {
                error_log('Error sending session update notification: ' . $e->getMessage());
            }
        }
        
        return $updatedSession;
    }

    /**
     * Delete a session
     * 
     * @param int $id Session ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If session not found
     * @throws UnauthorizedException If user tries to delete another mentor's session
     */
    public function delete($id, $currentUserId = null)
    {
        // Check if session exists
        $session = $this->sessionRepository->getById($id);
        if (!$session) {
            throw new NotFoundException('Session not found');
        }

        // Authorization check: only the mentor can delete their own sessions
        if ($currentUserId && $currentUserId != $session['mentor_id']) {
            throw new UnauthorizedException('You can only delete your own sessions');
        }

        // Delete the session
        return $this->sessionRepository->delete($id);
    }
}

