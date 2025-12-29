<?php

require __DIR__ . '/../vendor/autoload.php';

use Ratchet\MessageComponentInterface;
use Ratchet\ConnectionInterface;
use App\Helpers\JwtHelper;

/**
 * WebSocket Notification Server
 * Handles real-time notification delivery to connected clients
 * Uses JWT authentication for secure connections
 */
class NotificationServer implements MessageComponentInterface
{
    /**
     * Array of connected clients
     * Key: user_id, Value: ConnectionInterface
     */
    protected $clients = [];

    /**
     * JWT Helper for token verification
     */
    private $jwtHelper;

    /**
     * Constructor
     */
    public function __construct()
    {
        $this->jwtHelper = new JwtHelper();
        echo "Notification Server started on port 8080\n";
    }

    /**
     * Called when a new client connects
     * 
     * @param ConnectionInterface $conn The connection
     */
    public function onOpen(ConnectionInterface $conn)
    {
        // Get query parameters from the connection
        $query = [];
        parse_str($conn->httpRequest->getUri()->getQuery(), $query);
        
        // Get token from query or Authorization header
        $token = $query['token'] ?? null;
        
        // Try to get from Authorization header if not in query
        if (!$token) {
            $headers = $conn->httpRequest->getHeaders();
            if (isset($headers['Authorization'][0])) {
                $authHeader = $headers['Authorization'][0];
                $token = str_replace('Bearer ', '', $authHeader);
            }
        }

        if (!$token) {
            echo "Connection rejected: No token provided\n";
            $conn->close();
            return;
        }

        try {
            // Verify JWT token
            $decoded = $this->jwtHelper->verify($token);
            $userId = $decoded['user_id'] ?? null;

            if (!$userId) {
                echo "Connection rejected: Invalid token (no user_id)\n";
                $conn->close();
                return;
            }

            // Store connection with user_id as key
            $this->clients[$userId] = $conn;
            
            // Store user_id in connection resourceId for later reference
            $conn->userId = $userId;
            
            echo "User {$userId} connected (Total clients: " . count($this->clients) . ")\n";
            
            // Send welcome message
            $conn->send(json_encode([
                'type' => 'connected',
                'message' => 'WebSocket connection established',
                'user_id' => $userId
            ]));
            
        } catch (\Exception $e) {
            echo "Connection rejected: Invalid token - " . $e->getMessage() . "\n";
            $conn->close();
        }
    }

    /**
     * Called when a client sends a message
     * 
     * @param ConnectionInterface $from The connection that sent the message
     * @param string $msg The message
     */
    public function onMessage(ConnectionInterface $from, $msg)
    {
        // Handle ping/pong for keep-alive
        if ($msg === 'ping') {
            $from->send('pong');
            return;
        }

        // Try to parse JSON message
        $data = json_decode($msg, true);
        
        if ($data && isset($data['type'])) {
            switch ($data['type']) {
                case 'ping':
                    $from->send(json_encode(['type' => 'pong']));
                    break;
                default:
                    // Echo back for debugging
                    echo "Message from user {$from->userId}: {$msg}\n";
            }
        }
    }

    /**
     * Called when a client disconnects
     * 
     * @param ConnectionInterface $conn The connection
     */
    public function onClose(ConnectionInterface $conn)
    {
        if (isset($conn->userId)) {
            $userId = $conn->userId;
            unset($this->clients[$userId]);
            echo "User {$userId} disconnected (Total clients: " . count($this->clients) . ")\n";
        }
    }

    /**
     * Called when an error occurs
     * 
     * @param ConnectionInterface $conn The connection
     * @param \Exception $e The exception
     */
    public function onError(ConnectionInterface $conn, \Exception $e)
    {
        echo "Error: {$e->getMessage()}\n";
        $conn->close();
    }

    /**
     * Send notification to a specific user
     * 
     * @param int $userId The user ID to send notification to
     * @param array $payload The notification payload
     * @return bool True if sent successfully, false if user not connected
     */
    public function sendToUser($userId, $payload)
    {
        if (isset($this->clients[$userId])) {
            try {
                $this->clients[$userId]->send(json_encode($payload));
                echo "Notification sent to user {$userId}\n";
                return true;
            } catch (\Exception $e) {
                echo "Error sending notification to user {$userId}: {$e->getMessage()}\n";
                unset($this->clients[$userId]);
                return false;
            }
        } else {
            echo "User {$userId} not connected (Total clients: " . count($this->clients) . ")\n";
            return false;
        }
    }

    /**
     * Broadcast notification to all connected clients
     * 
     * @param array $payload The notification payload
     */
    public function broadcast($payload)
    {
        $message = json_encode($payload);
        $count = 0;
        
        foreach ($this->clients as $userId => $client) {
            try {
                $client->send($message);
                $count++;
            } catch (\Exception $e) {
                echo "Error broadcasting to user {$userId}: {$e->getMessage()}\n";
                unset($this->clients[$userId]);
            }
        }
        
        echo "Broadcast sent to {$count} clients\n";
    }

    /**
     * Get count of connected clients
     * 
     * @return int Number of connected clients
     */
    public function getConnectedCount()
    {
        return count($this->clients);
    }

    /**
     * Process notification queue
     * This method should be called periodically to process queued notifications
     */
    public function processQueue()
    {
        // Use require_once to prevent class redeclaration errors
        require_once __DIR__ . '/NotificationQueue.php';
        $queue = new NotificationQueue();
        $notifications = $queue->pop();

        foreach ($notifications as $item) {
            if (isset($item['user_id']) && isset($item['payload'])) {
                $this->sendToUser($item['user_id'], $item['payload']);
            }
        }
    }
}

