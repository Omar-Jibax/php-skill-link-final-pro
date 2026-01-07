<?php

namespace App\Services;

use App\Repository\ConnectionRepository;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;

/**
 * Connection Service
 * Contains business logic for connection operations
 * Handles validation and data processing before database operations
 */
class ConnectionService
{
    private $connectionRepository;

    /**
     * Constructor - Initialize the Connection repository
     */
    public function __construct()
    {
        $this->connectionRepository = new ConnectionRepository();
    }

    /**
     * Get all connections
     * 
     * @return array List of all connections (with user data)
     */
    public function getAll()
    {
        $connections = $this->connectionRepository->getAll();
        return $this->connectionRepository->attachUsersToMany($connections);
    }

    /**
     * Get a single connection by ID
     * 
     * @param int $id Connection ID
     * @return array Connection data (with user data)
     * @throws NotFoundException If connection not found
     */
    public function getById($id)
    {
        $connection = $this->connectionRepository->getById($id);
        
        if (!$connection) {
            throw new NotFoundException('Connection not found');
        }
        
        // Attach user data
        $connection = $this->connectionRepository->attachUsers($connection);
        
        return $connection;
    }

    /**
     * Get all connections for a user (both as initiator and target)
     * 
     * @param int $userId User ID
     * @return array List of connections (with user data)
     */
    public function getAllByUser($userId)
    {
        $connections = $this->connectionRepository->getAllByUser($userId);
        return $this->connectionRepository->attachUsersToMany($connections);
    }

    /**
     * Get pending connection requests for a user
     * 
     * @param int $userId User ID
     * @param string|null $type Optional: filter by connection type (e.g., 'request')
     * @return array List of pending requests (with user data)
     */
    public function getPendingRequests($userId, $type = null)
    {
        $connections = $this->connectionRepository->getPendingRequests($userId, $type);
        $connectionsWithUsers = $this->connectionRepository->attachUsersToMany($connections);

        // Group by user_id (sender) to aggregate skills
        $uniqueRequests = [];
        
        foreach ($connectionsWithUsers as $connection) {
            $senderId = $connection['user_id'];
            
            // Attach skill info
            $connection = $this->connectionRepository->attachSkill($connection);
            
            if (!isset($uniqueRequests[$senderId])) {
                // Initialize with this connection info
                $uniqueRequests[$senderId] = $connection;
                $uniqueRequests[$senderId]['requested_skills'] = [];
            }
            
            // Add skill to list if present
            if (isset($connection['skill']) && $connection['skill']) {
                $uniqueRequests[$senderId]['requested_skills'][] = $connection['skill'];
            }
            // Keep the original skill_id reference if it's the main display one
        }

        return array_values($uniqueRequests);
    }

    /**
     * Get accepted connections for a user
     * 
     * @param int $userId User ID
     * @param string|null $type Optional: filter by connection type (e.g., 'request')
     * @param string|null $role Optional: filter by role - 'mentor' (only where user is target), 'mentee' (only where user is initiator), or null (both)
     * @return array List of accepted connections (with user data)
     */
    public function getAcceptedConnections($userId, $type = null, $role = null)
    {
        $connections = $this->connectionRepository->getAcceptedConnections($userId, $type);
        
        // Filter by role if specified
        if ($role === 'mentor') {
            // Only connections where user is the target (mentor received requests)
            $connections = array_values(array_filter($connections, function($conn) use ($userId) {
                return $conn['target_user_id'] == $userId && $conn['user_id'] != $userId;
            }));
        } elseif ($role === 'mentee') {
            // Only connections where user is the initiator (student sent requests)
            $connections = array_values(array_filter($connections, function($conn) use ($userId) {
                return $conn['user_id'] == $userId && $conn['target_user_id'] != $userId;
            }));
        }
        
        $connectionsWithUsers = $this->connectionRepository->attachUsersToMany($connections);

        // Deduplicate logic: Group by the "other" user to ensure unique list
        // For mentors viewing mentees: keep connections where mentor is target_user_id
        // For students viewing mentors: keep connections where student is user_id
        $uniqueUsers = [];
        foreach ($connectionsWithUsers as $connection) {
            // Determine who the "other" person is (the one we are connected to)
            $isInitiator = $connection['user_id'] == $userId;
            $otherUserId = $isInitiator ? $connection['target_user_id'] : $connection['user_id'];
            
            if (!$otherUserId) continue;
            
            // Skip if the other user is the same as the current user (shouldn't happen, but safety check)
            if ($otherUserId == $userId) continue;

            // Ensure user data is properly attached
            // For mentors (target_user_id = userId), the mentee is in connection['user']
            // For students (user_id = userId), the mentor is in connection['target_user']
            if ($isInitiator) {
                // User is the initiator, so the other person is the target_user
                $otherUser = $connection['target_user'] ?? null;
            } else {
                // User is the target, so the other person is the initiator (user)
                $otherUser = $connection['user'] ?? null;
            }

            // If user data is missing, try to fetch it
            if (!$otherUser || !isset($otherUser['id'])) {
                $otherUser = $this->connectionRepository->getUserById($otherUserId);
                if (!$otherUser) {
                    // Skip if user doesn't exist
                    continue;
                }
                unset($otherUser['password_hash']); // Remove password for security
            }

            // Verify the user ID matches
            if (!isset($otherUser['id']) || $otherUser['id'] != $otherUserId) {
                continue;
            }

            if (!isset($uniqueUsers[$otherUserId])) {
                // Initialize with this connection info
                $uniqueUsers[$otherUserId] = $connection;
                $uniqueUsers[$otherUserId]['connection_count'] = 1;
                
                // Ensure the 'user' field points to the correct person for frontend
                // For mentors viewing mentees: connection.user should be the mentee
                // For students viewing mentors: connection.target_user should be the mentor
                if (!$isInitiator) {
                    // Mentor viewing mentees: ensure 'user' field is the mentee
                    $uniqueUsers[$otherUserId]['user'] = $otherUser;
                } else {
                    // Student viewing mentors: ensure 'target_user' field is the mentor
                    $uniqueUsers[$otherUserId]['target_user'] = $otherUser;
                }
            } else {
                // Just increment count for duplicates
                $uniqueUsers[$otherUserId]['connection_count']++;
            }
        }

        return array_values($uniqueUsers);
    }

    /**
     * Create a new connection request
     * 
     * @param array $data Connection data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Created connection data (with user data)
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to create connection for another user
     */
    public function create($data, $currentUserId = null)
    {
        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'user_id' => 'required|numeric',
            'target_user_id' => 'required|numeric',
            'status' => 'max:20',
            'type' => 'max:50',
            'message' => ''
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate that user_id != target_user_id (can't connect to yourself)
        if ($data['user_id'] == $data['target_user_id']) {
            throw new ValidationException('Cannot create connection', [
                'target_user_id' => ['You cannot create a connection with yourself']
            ]);
        }

        // Validate status enum if provided
        if (isset($data['status'])) {
            $allowedStatuses = ['pending', 'accepted', 'rejected', 'blocked'];
            if (!in_array($data['status'], $allowedStatuses)) {
                throw new ValidationException('Invalid status value', [
                    'status' => ['Status must be: pending, accepted, rejected, or blocked']
                ]);
            }
        }

        // Validate type enum if provided
        if (isset($data['type'])) {
            $allowedTypes = ['request', 'accepted', 'rejected', 'follow', 'friend'];
            if (!in_array($data['type'], $allowedTypes)) {
                throw new ValidationException('Invalid type value', [
                    'type' => ['Type must be: request, accepted, rejected, follow, or friend']
                ]);
            }
        }

        // Authorization check: users can only create connections for themselves
        if ($currentUserId && $currentUserId != $data['user_id']) {
            throw new UnauthorizedException('You can only create connections for yourself');
        }

        // Check if user exists
        $user = $this->connectionRepository->getUserById($data['user_id']);
        if (!$user) {
            throw new NotFoundException('User not found');
        }

        // Check if target user exists
        $targetUser = $this->connectionRepository->getUserById($data['target_user_id']);
        if (!$targetUser) {
            throw new NotFoundException('Target user not found');
        }

        // For mentorship requests (type='request'), allow multiple pending requests
        // Students can request different skills from the same mentor
        if (isset($data['type']) && $data['type'] === 'request') {
            // Check if there's an identical pending request (exact same message)
            // This prevents duplicate submissions, but allows different skill requests
            $existing = $this->connectionRepository->getByUserAndTarget($data['user_id'], $data['target_user_id']);
            
            if ($existing && $existing['status'] === 'pending' && $existing['type'] === 'request') {
                // Only block if it's an exact duplicate message (same content)
                if (isset($data['message']) && isset($existing['message']) && 
                    trim($data['message']) === trim($existing['message'])) {
                    throw new ValidationException('Duplicate request', [
                        'message' => ['You have already sent an identical request to this mentor. Please modify your message or select different skills.']
                    ]);
                }
                // Otherwise, allow the new request (for different skills/purposes)
            }
            // If connection is accepted or rejected, allow new requests
            // This enables students to request additional skills even after acceptance/rejection
        } else {
            // For non-request types (friends, follows, etc.), check if connection already exists
            $existing = $this->connectionRepository->getByUserAndTarget($data['user_id'], $data['target_user_id']);
            if ($existing) {
                throw new ValidationException('Connection already exists', [
                    'target_user_id' => ['A connection with this user already exists']
                ]);
            }

            // Check reverse direction (target_user_id -> user_id)
            $reverseExisting = $this->connectionRepository->getByUserAndTarget($data['target_user_id'], $data['user_id']);
            if ($reverseExisting) {
                throw new ValidationException('Connection already exists', [
                    'target_user_id' => ['A connection with this user already exists']
                ]);
            }
        }

        // Set default status if not provided
        if (!isset($data['status'])) {
            $data['status'] = 'pending';
        }

        // Set default type if not provided
        if (!isset($data['type'])) {
            $data['type'] = 'request';
        }

        // For mentorship requests, validate skill-based duplicates and capacity
        if (isset($data['type']) && $data['type'] === 'request' && isset($data['skill_id'])) {
            // Check for duplicate request: same student + same skill + same mentor + pending/accepted status
            $duplicateRequests = $this->connectionRepository->getByUserTargetSkillAndStatuses(
                $data['user_id'],
                $data['target_user_id'],
                $data['skill_id'],
                ['pending', 'accepted']
            );
            
            if (!empty($duplicateRequests)) {
                throw new ValidationException('Duplicate request', [
                    'skill_id' => ['You have already requested this skill from this mentor. Please choose a different skill.']
                ], 409); // 409 Conflict
            }

            // Check capacity limit for this mentor's skill
            $userSkillRepository = new \App\Repository\UserSkillRepository();
            $mentorSkill = $userSkillRepository->getByUserAndSkill($data['target_user_id'], $data['skill_id']);
            
            if ($mentorSkill && isset($mentorSkill['max_students']) && $mentorSkill['max_students'] !== null) {
                $currentCount = $this->connectionRepository->countByMentorAndSkill($data['target_user_id'], $data['skill_id']);
                
                if ($currentCount >= $mentorSkill['max_students']) {
                    throw new ValidationException('Capacity limit reached', [
                        'skill_id' => [
                            'This skill has reached its maximum capacity (' . $mentorSkill['max_students'] . ' students). ' .
                            'Requests are no longer being accepted for this skill.'
                        ]
                    ], 409); // 409 Conflict
                }
            }
        }

        // Filter to only include valid fields for the connections table
        // Allowed fields: user_id, target_user_id, skill_id, status, type, message
        $allowedFields = ['user_id', 'target_user_id', 'skill_id', 'status', 'type', 'message'];
        $filteredData = [];
        foreach ($allowedFields as $field) {
            if (isset($data[$field])) {
                $filteredData[$field] = $data[$field];
            }
        }

        // Create the connection
        try {
            $connection = $this->connectionRepository->create($filteredData);
        } catch (\PDOException $e) {
            // Handle unique constraint violation (SQLSTATE 23000 = Integrity constraint violation)
            if ($e->getCode() == 23000 || strpos($e->getMessage(), 'Duplicate entry') !== false || 
                strpos($e->getMessage(), 'unique_connection') !== false) {
                
                // Check if it's a mentorship request - we want to allow multiple for different skills
                if (isset($data['type']) && $data['type'] === 'request') {
                    // Get existing connection
                    $existing = $this->connectionRepository->getByUserAndTarget($data['user_id'], $data['target_user_id']);
                    
                    if ($existing) {
                        // If it's a pending request with the same message, it's a duplicate
                        if ($existing['status'] === 'pending' && 
                            isset($existing['message']) && isset($data['message']) &&
                            trim($existing['message']) === trim($data['message'])) {
                            throw new ValidationException('Duplicate request', [
                                'message' => ['You have already sent an identical request to this mentor. Please modify your message or select different skills.']
                            ]);
                        }
                        
                        // If message is different, it's for different skills - but constraint blocks it
                        // The unique constraint on (user_id, target_user_id) needs to be removed
                        throw new ValidationException('Database constraint prevents multiple requests', [
                            'target_user_id' => [
                                'A database constraint is preventing multiple requests. ' .
                                'To fix this, run this SQL command: ' .
                                'ALTER TABLE connections DROP INDEX unique_connection; ' .
                                '(Or check the exact constraint name with: SHOW INDEX FROM connections WHERE Key_name LIKE \'%unique%\';)'
                            ]
                        ]);
                    }
                } else {
                    // For non-request types, connection already exists
                    throw new ValidationException('Connection already exists', [
                        'target_user_id' => ['A connection with this user already exists']
                    ]);
                }
            }
            // Re-throw other database errors
            throw $e;
        }
        
        // Attach user data
        $connection = $this->connectionRepository->attachUsers($connection);
        
        // Send notification to the mentor (target_user) when a student sends a mentorship request
        if (isset($data['type']) && $data['type'] === 'request' && isset($data['status']) && $data['status'] === 'pending') {
            try {
                $notificationService = new \App\Services\NotificationService();
                
                // Get student (sender) info for the notification
                $student = $this->connectionRepository->getUserById($data['user_id']);
                $studentName = $student['full_name'] ?? 'A student';
                
                // Create notification for the mentor (target_user_id)
                $notificationService->create([
                    'user_id' => $data['target_user_id'],
                    'sender_id' => $data['user_id'],
                    'type' => 'mentorship_request',
                    'title' => 'New Mentorship Request',
                    'message' => $studentName . ' has sent you a mentorship request. Click to review and respond.',
                    'link' => '/mentorship/requests'
                ], $currentUserId);
            } catch (\Exception $e) {
                // Log error but don't fail the connection creation
                error_log('Error sending mentorship request notification: ' . $e->getMessage());
            }
        }
        
        return $connection;
    }

    /**
     * Update connection status (accept, reject, block)
     * 
     * @param int $id Connection ID
     * @param array $data Updated connection data
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated connection data (with user data)
     * @throws NotFoundException If connection not found
     * @throws ValidationException If validation fails
     * @throws UnauthorizedException If user tries to update another user's connection
     */
    public function update($id, $data, $currentUserId = null)
    {
        // Check if connection exists
        $connection = $this->connectionRepository->getById($id);
        if (!$connection) {
            throw new NotFoundException('Connection not found');
        }

        // Authorization check: only the target user can accept/reject pending requests
        // Only the initiator or target can update their own connections
        if ($currentUserId) {
            $isInitiator = $currentUserId == $connection['user_id'];
            $isTarget = $currentUserId == $connection['target_user_id'];
            
            if (!$isInitiator && !$isTarget) {
                throw new UnauthorizedException('You can only update your own connections');
            }
        }

        // Validate input data
        $errors = ValidationHelper::validate($data, [
            'status' => 'max:20'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Validate status enum if provided
        if (isset($data['status'])) {
            $allowedStatuses = ['pending', 'accepted', 'rejected', 'blocked'];
            if (!in_array($data['status'], $allowedStatuses)) {
                throw new ValidationException('Invalid status value', [
                    'status' => ['Status must be: pending, accepted, rejected, or blocked']
                ]);
            }
        }

        // Don't allow updating user_id or target_user_id
        unset($data['user_id']);
        unset($data['target_user_id']);

        // Update the connection
        $updatedConnection = $this->connectionRepository->update($id, $data);
        
        // Attach user data
        $updatedConnection = $this->connectionRepository->attachUsers($updatedConnection);
        
        return $updatedConnection;
    }

    /**
     * Accept a pending connection request
     * 
     * @param int $id Connection ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated connection data (with user data)
     * @throws NotFoundException If connection not found
     * @throws ValidationException If connection is not pending
     * @throws UnauthorizedException If user is not the target of the request
     */
    public function accept($id, $currentUserId = null)
    {
        $connection = $this->connectionRepository->getById($id);
        if (!$connection) {
            throw new NotFoundException('Connection not found');
        }

        // Authorization check: only the target user can accept
        if ($currentUserId && $currentUserId != $connection['target_user_id']) {
            throw new UnauthorizedException('Only the target user can accept connection requests');
        }

        // Check if connection is pending
        if ($connection['status'] !== 'pending') {
            throw new ValidationException('Connection is not pending', [
                'status' => ['Only pending connections can be accepted']
            ]);
        }

        // Update status to accepted
        $updatedConnection = $this->update($id, ['status' => 'accepted'], $currentUserId);

        // Send notification to the student (initiator) that their request was accepted
        try {
            $notificationService = new \App\Services\NotificationService();
            
            // Get mentor info for the notification
            $mentor = $this->connectionRepository->getUserById($connection['target_user_id']);
            $mentorName = $mentor['full_name'] ?? 'The mentor';
            
            // Create notification for the student (user_id is the initiator/student)
            $notificationService->create([
                'user_id' => $connection['user_id'],
                'sender_id' => $currentUserId,
                'type' => 'mentorship_accepted',
                'title' => 'Mentorship Request Accepted! 🎉',
                'message' => $mentorName . ' has accepted your mentorship request. You can now start your mentorship journey together!',
                'link' => '/mentorship'
            ], $currentUserId);
        } catch (\Exception $e) {
            // Log error but don't fail the acceptance
            error_log('Error sending acceptance notification: ' . $e->getMessage());
        }

        return $updatedConnection;
    }

    /**
     * Reject a pending connection request
     * 
     * @param int $id Connection ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return array Updated connection data (with user data)
     * @throws NotFoundException If connection not found
     * @throws ValidationException If connection is not pending
     * @throws UnauthorizedException If user is not the target of the request
     */
    public function reject($id, $currentUserId = null)
    {
        $connection = $this->connectionRepository->getById($id);
        if (!$connection) {
            throw new NotFoundException('Connection not found');
        }

        // Authorization check: only the target user can reject
        if ($currentUserId && $currentUserId != $connection['target_user_id']) {
            throw new UnauthorizedException('Only the target user can reject connection requests');
        }

        // Check if connection is pending
        if ($connection['status'] !== 'pending') {
            throw new ValidationException('Connection is not pending', [
                'status' => ['Only pending connections can be rejected']
            ]);
        }

        // Update status to rejected
        $updatedConnection = $this->update($id, ['status' => 'rejected'], $currentUserId);

        // Send notification to the student (initiator) that their request was rejected
        try {
            $notificationService = new \App\Services\NotificationService();
            
            // Get mentor info for the notification
            $mentor = $this->connectionRepository->getUserById($connection['target_user_id']);
            $mentorName = $mentor['full_name'] ?? 'The mentor';
            
            // Create notification for the student (user_id is the initiator/student)
            $notificationService->create([
                'user_id' => $connection['user_id'],
                'sender_id' => $currentUserId,
                'type' => 'mentorship_rejected',
                'title' => 'Mentorship Request Update',
                'message' => $mentorName . ' has declined your mentorship request. You can explore other mentors who might be a better fit.',
                'link' => '/mentors'
            ], $currentUserId);
        } catch (\Exception $e) {
            // Log error but don't fail the rejection
            error_log('Error sending rejection notification: ' . $e->getMessage());
        }

        return $updatedConnection;
    }

    /**
     * Delete a connection
     * 
     * @param int $id Connection ID
     * @param int|null $currentUserId Current user ID (for authorization)
     * @return bool True if deleted successfully
     * @throws NotFoundException If connection not found
     * @throws UnauthorizedException If user tries to delete another user's connection
     */
    public function delete($id, $currentUserId = null)
    {
        // Check if connection exists
        $connection = $this->connectionRepository->getById($id);
        if (!$connection) {
            throw new NotFoundException('Connection not found');
        }

        // Authorization check: only the initiator or target can delete
        if ($currentUserId) {
            $isInitiator = $currentUserId == $connection['user_id'];
            $isTarget = $currentUserId == $connection['target_user_id'];
            
            if (!$isInitiator && !$isTarget) {
                throw new UnauthorizedException('You can only delete your own connections');
            }
        }

        // Delete the connection
        return $this->connectionRepository->delete($id);
    }
}




