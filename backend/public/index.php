<?php

/**
 * Front Controller - All requests enter here
 * 
 * This is the entry point for all API requests.
 * It initializes the application, sets up sessions, and routes requests.
 * 
 * For beginners: This file runs first for every API request.
 * It sets up security headers, starts sessions, and loads the application.
 */

// Start output buffering to catch any accidental output
ob_start();

// Enable error reporting for development
error_reporting(E_ALL);
// Don't display errors directly - let ExceptionHandler handle them as JSON
ini_set('display_errors', 0);
ini_set('log_errors', 1);

// CORS Configuration
// When using credentials (cookies), we must specify exact origins, not wildcard '*'
// This function handles CORS headers properly for credentials support

/**
 * Get allowed origins from configuration or environment
 * 
 * For beginners: CORS (Cross-Origin Resource Sharing) allows the frontend
 * (running on a different port) to access the API. When using cookies,
 * we must specify exact origins for security.
 */
function getAllowedOrigins()
{
    // Define allowed origins
    // In production, add your actual frontend domain here
    $allowedOrigins = [
        'http://localhost:5173',  // Vite dev server (default)
        'http://localhost:3000',  // Alternative dev server
        'http://localhost:5174',  // Alternative Vite port
        'http://127.0.0.1:5173',  // Localhost alternative
        'http://127.0.0.1:3000',  // Localhost alternative
        // Add production domains here:
        // 'https://yourdomain.com',
        // 'https://www.yourdomain.com',
    ];

    // Check if there's a custom origin list in config
    // You can define FRONTEND_ORIGINS in config.php if needed
    if (defined('FRONTEND_ORIGINS')) {
        $customOrigins = constant('FRONTEND_ORIGINS');
        if (is_array($customOrigins)) {
            $allowedOrigins = array_merge($allowedOrigins, $customOrigins);
        }
    }

    return $allowedOrigins;
}

/**
 * Handle CORS headers
 * 
 * This sets the appropriate CORS headers based on the request origin.
 * When credentials are included, we must specify the exact origin (not wildcard).
 * 
 * For beginners: CORS headers tell the browser which origins are allowed
 * to access this API. When using cookies, we must be specific for security.
 */
function handleCORS()
{
    // Get the origin from the request
    $origin = $_SERVER['HTTP_ORIGIN'] ?? null;

    // Get list of allowed origins
    $allowedOrigins = getAllowedOrigins();

    // When using credentials, we MUST specify exact origin (not wildcard)
    if ($origin && in_array($origin, $allowedOrigins)) {
        // Origin is in allowed list - set it explicitly
        header("Access-Control-Allow-Origin: $origin");
    } elseif ($origin) {
        // Origin is present but not in allowed list
        // Don't set Access-Control-Allow-Origin - browser will block the request
        // This is a security feature to prevent unauthorized access
    }
    // If no origin header, it's likely a same-origin request
    // CORS doesn't apply to same-origin requests, so we don't need to set headers

    // Set other CORS headers (only if we're handling a cross-origin request)
    if ($origin) {
        header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS, PATCH');
        header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
        header('Access-Control-Allow-Credentials: true'); // Important for cookies
        header('Access-Control-Max-Age: 86400'); // Cache preflight for 24 hours
    }

    // Set content type for JSON responses
    header('Content-Type: application/json');
}

// Handle CORS
handleCORS();

// Handle preflight requests (OPTIONS method)
// Preflight requests are sent by the browser before the actual request
// to check if the CORS policy allows the request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    // Return 200 OK for preflight requests
    http_response_code(200);
    exit;
}

// Load Composer autoloader (for Firebase JWT and other dependencies)
if (file_exists(__DIR__ . '/../vendor/autoload.php')) {
    require_once __DIR__ . '/../vendor/autoload.php';
}

// Simple Autoloader (for App namespace)
require_once __DIR__ . '/../app/core/Autoloader.php';
Autoloader::register();

// Load configuration
require_once __DIR__ . '/../app/config/config.php';

// Initialize session management
// Sessions must be started before any output is sent
use App\Helpers\SessionHelper;

SessionHelper::start();

// Register global exception handler (must be after config is loaded)
use App\Core\ExceptionHandler;

ExceptionHandler::register();

// Load routes
require_once __DIR__ . '/../app/config/routes.php';

// Initialize router and handle request
use App\Core\Router;

$router = new Router();
$router->dispatch();
