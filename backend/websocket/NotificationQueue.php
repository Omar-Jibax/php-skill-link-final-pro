<?php

/**
 * Notification Queue
 * Simple file-based queue for WebSocket notifications
 * Used to communicate between PHP-FPM and WebSocket server
 */
if (!class_exists('NotificationQueue')) {
    class NotificationQueue
    {
        private $queueFile;

        public function __construct()
        {
            $queueDir = __DIR__ . '/../storage/queue';
            if (!is_dir($queueDir)) {
                mkdir($queueDir, 0755, true);
            }
            $this->queueFile = $queueDir . '/notifications.json';
        }

        /**
         * Add notification to queue
         * 
         * @param int $userId User ID
         * @param array $payload Notification payload
         */
        public function push($userId, $payload)
        {
            $queue = $this->readQueue();
            $queue[] = [
                'user_id' => $userId,
                'payload' => $payload,
                'timestamp' => time()
            ];
            $this->writeQueue($queue);
        }

        /**
         * Get and remove notifications from queue
         * 
         * @return array Array of notifications
         */
        public function pop()
        {
            $queue = $this->readQueue();
            $this->writeQueue([]); // Clear queue
            return $queue;
        }

        /**
         * Read queue from file
         * 
         * @return array
         */
        private function readQueue()
        {
            if (!file_exists($this->queueFile)) {
                return [];
            }
            
            $content = file_get_contents($this->queueFile);
            $queue = json_decode($content, true);
            
            return is_array($queue) ? $queue : [];
        }

        /**
         * Write queue to file
         * 
         * @param array $queue
         */
        private function writeQueue($queue)
        {
            file_put_contents($this->queueFile, json_encode($queue), LOCK_EX);
        }
    }
}

