<?php
/**
 * Application Configuration
 * 
 * Copy this file to config.php and update the values for your environment
 */

// Database Configuration
define('DB_HOST', 'localhost');
define('DB_NAME', 'student_skill_link');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_CHARSET', 'utf8mb4');

// Application Settings
define('APP_NAME', 'Student Skill Link');
define('APP_ENV', 'development'); // development, production
define('APP_URL', 'http://localhost');

// JWT Configuration
// IMPORTANT: Change this to a secure random string in production!
// Generate a secure key: openssl rand -base64 32
define('JWT_SECRET', 'your-secret-key-change-in-production');
define('JWT_ALGORITHM', 'HS256');
define('JWT_EXPIRATION', 3600); // 1 hour

// File Upload Settings
define('UPLOAD_DIR', __DIR__ . '/../../public/uploads/');
define('MAX_FILE_SIZE', 5242880); // 5MB
define('ALLOWED_FILE_TYPES', ['image/jpeg', 'image/png', 'image/gif', 'application/pdf']);

// Timezone
date_default_timezone_set('UTC');

// WebSocket Configuration
define('WS_SERVER_URL', 'http://localhost:8080');
define('WS_SERVER_HOST', 'localhost');
define('WS_SERVER_PORT', 8080);

// CORS Configuration (Optional)
// If you need to add custom frontend origins, uncomment and modify:
// define('FRONTEND_ORIGINS', [
//     'https://yourdomain.com',
//     'https://www.yourdomain.com',
// ]);
// Default allowed origins are configured in backend/public/index.php






