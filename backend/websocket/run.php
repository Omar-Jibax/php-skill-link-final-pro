<?php
/**
 * WebSocket Server Runner
 * 
 * Start the WebSocket server with:
 * php websocket/run.php
 * 
 * Or use Supervisor for production:
 * See websocket/supervisor.conf for configuration
 */

use Ratchet\Server\IoServer;
use Ratchet\Http\HttpServer;
use Ratchet\WebSocket\WsServer;

// Load Composer autoloader
require __DIR__ . '/../vendor/autoload.php';

// Load application config
require __DIR__ . '/../app/config/config.php';

// Load custom autoloader for App namespace
require __DIR__ . '/../app/core/Autoloader.php';
Autoloader::register();

// Load NotificationServer
require __DIR__ . '/NotificationServer.php';

// WebSocket server configuration
$port = 8080;
$host = '0.0.0.0'; // Listen on all interfaces

echo "========================================\n";
echo "WebSocket Notification Server\n";
echo "========================================\n";
echo "Starting server on {$host}:{$port}\n";
echo "Press Ctrl+C to stop the server\n";
echo "========================================\n\n";

// Create NotificationServer instance
$notificationServer = new NotificationServer();

// Create the WebSocket server
$server = IoServer::factory(
    new HttpServer(
        new WsServer($notificationServer)
    ),
    $port,
    $host
);

// Process notification queue every 1 second
$server->loop->addPeriodicTimer(1, function() use ($notificationServer) {
    $notificationServer->processQueue();
});

// Run the server
$server->run();

