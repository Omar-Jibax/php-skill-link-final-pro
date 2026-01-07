<?php

namespace App\Helpers;

/**
 * Session Helper
 * 
 * This class provides a simple and secure way to manage PHP sessions.
 * It handles session initialization, data storage, and cleanup.
 * 
 * For beginners: Sessions allow the server to remember information about a user
 * across multiple page requests. This is essential for authentication.
 */
class SessionHelper
{
    /**
     * Check if sessions are already started
     * 
     * @return bool True if session is active
     */
    private static function isStarted()
    {
        return session_status() === PHP_SESSION_ACTIVE;
    }

    /**
     * Start a new session or resume existing one
     * 
     * This method ensures sessions are started securely with proper configuration.
     * It should be called once at the beginning of each request.
     * 
     * @return bool True if session started successfully
     */
    public static function start()
    {
        // Only start if not already started
        if (self::isStarted()) {
            return true;
        }

        // Configure session security settings
        // These settings help protect against session hijacking and fixation attacks
        ini_set('session.cookie_httponly', 1); // Prevent JavaScript access to session cookie
        ini_set('session.cookie_secure', 0); // Set to 1 in production with HTTPS
        ini_set('session.use_only_cookies', 1); // Only use cookies, not URL parameters
        ini_set('session.cookie_samesite', 'Lax'); // CSRF protection

        // Start the session
        return session_start();
    }

    /**
     * Set a value in the session
     * 
     * Example: SessionHelper::set('user_id', 123);
     * 
     * @param string $key The key to store the value under
     * @param mixed $value The value to store (can be string, number, array, etc.)
     * @return void
     */
    public static function set($key, $value)
    {
        self::start();
        $_SESSION[$key] = $value;
    }

    /**
     * Get a value from the session
     * 
     * Example: $userId = SessionHelper::get('user_id');
     * 
     * @param string $key The key to retrieve
     * @param mixed $default Optional default value if key doesn't exist
     * @return mixed The stored value or default
     */
    public static function get($key, $default = null)
    {
        self::start();
        return $_SESSION[$key] ?? $default;
    }

    /**
     * Check if a key exists in the session
     * 
     * @param string $key The key to check
     * @return bool True if key exists
     */
    public static function has($key)
    {
        self::start();
        return isset($_SESSION[$key]);
    }

    /**
     * Remove a value from the session
     * 
     * @param string $key The key to remove
     * @return void
     */
    public static function remove($key)
    {
        self::start();
        unset($_SESSION[$key]);
    }

    /**
     * Get all session data
     * 
     * @return array All session data
     */
    public static function all()
    {
        self::start();
        return $_SESSION ?? [];
    }

    /**
     * Clear all session data
     * 
     * This is useful when logging out a user.
     * 
     * @return void
     */
    public static function clear()
    {
        self::start();
        $_SESSION = [];
    }

    /**
     * Destroy the session completely
     * 
     * This removes all session data and the session cookie.
     * Use this when logging out a user.
     * 
     * @return bool True if session was destroyed
     */
    public static function destroy()
    {
        self::start();
        $_SESSION = [];
        
        // Destroy the session cookie
        if (ini_get("session.use_cookies")) {
            $params = session_get_cookie_params();
            setcookie(
                session_name(),
                '',
                time() - 42000,
                $params["path"],
                $params["domain"],
                $params["secure"],
                $params["httponly"]
            );
        }
        
        return session_destroy();
    }

    /**
     * Regenerate session ID
     * 
     * This is a security best practice. It prevents session fixation attacks
     * by creating a new session ID while keeping the session data.
     * 
     * Should be called after successful login.
     * 
     * @return bool True if session ID was regenerated
     */
    public static function regenerate()
    {
        self::start();
        return session_regenerate_id(true);
    }

    /**
     * Get the current session ID
     * 
     * @return string The session ID
     */
    public static function getId()
    {
        self::start();
        return session_id();
    }
}








