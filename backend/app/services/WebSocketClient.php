<?php

namespace App\Services;

/**
 * WebSocket Client Helper
 * Sends notifications to WebSocket server for real-time delivery
 */
class WebSocketClient
{
    /**
     * WebSocket server URL
     */
    private $wsUrl;

    /**
     * Constructor
     */
    public function __construct()
    {
        // Get WebSocket URL from config or use default
        $this->wsUrl = defined('WS_SERVER_URL') ? WS_SERVER_URL : 'http://localhost:8080';
    }

    /**
     * Send notification to WebSocket server via queue
     * Uses file-based queue to communicate with WebSocket server
     * 
     * @param int $userId User ID to send notification to
     * @param array $payload Notification payload
     * @return bool True if queued successfully, false otherwise
     */
    public function sendToUser($userId, $payload)
    {
        try {
            // Use file-based queue to communicate with WebSocket server
            // The queue file is in storage/queue/notifications.json
            $queueFile = __DIR__ . '/../../storage/queue/notifications.json';
            $queueDir = dirname($queueFile);
            
            // Create queue directory if it doesn't exist
            if (!is_dir($queueDir)) {
                mkdir($queueDir, 0755, true);
            }
            
            // Read existing queue
            $queue = [];
            if (file_exists($queueFile)) {
                $content = file_get_contents($queueFile);
                $queue = json_decode($content, true) ?: [];
            }
            
            // Add new notification to queue
            $queue[] = [
                'user_id' => $userId,
                'payload' => $payload,
                'timestamp' => time()
            ];
            
            // Write queue back to file
            file_put_contents($queueFile, json_encode($queue), LOCK_EX);
            
            return true;
        } catch (\Exception $e) {
            // Log error but don't fail the notification creation
            error_log('WebSocket notification error: ' . $e->getMessage());
            return false;
        }
    }
}


























