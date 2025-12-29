<?php

namespace App\Core;

use App\Helpers\SessionHelper;
use App\Helpers\CookieHelper;
use App\Services\AuthService;

/**
 * Base Controller
 * 
 * All controllers extend this class to get common functionality.
 * This includes request handling, authentication, and session management.
 * 
 * For beginners: Controllers handle HTTP requests. This base class provides
 * common methods that all controllers can use.
 */
class Controller
{
    /**
     * Get request data from request body (JSON)
     * 
     * @return array Parsed JSON data or empty array
     */
    protected function getRequestData()
    {
        $data = file_get_contents('php://input');
        return json_decode($data, true) ?? [];
    }

    /**
     * Get HTTP request method (GET, POST, PUT, DELETE, etc.)
     * 
     * @return string Request method
     */
    protected function getMethod()
    {
        return $_SERVER['REQUEST_METHOD'];
    }

    /**
     * Get query parameters from URL
     * 
     * Example: /api/users?page=1&limit=10
     * Returns: ['page' => '1', 'limit' => '10']
     * 
     * @return array Query parameters
     */
    protected function getQueryParams()
    {
        return $_GET;
    }

    /**
     * Get uploaded files
     * 
     * @return array Files array from $_FILES
     */
    protected function getFiles()
    {
        return $_FILES;
    }

    /**
     * Get HTTP headers
     * 
     * @return array|false Headers array or false
     */
    protected function getHeaders()
    {
        return getallheaders();
    }

    /**
     * Get authorization token
     * 
     * This method tries to get the JWT token from:
     * 1. Authorization header (Bearer token)
     * 2. Cookie (auth_token)
     * 
     * @return string|null Token or null if not found
     */
    protected function getAuthToken()
    {
        // Try Authorization header first
        $headers = $this->getHeaders();
        $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? null;
        
        if ($authHeader && preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
            return $matches[1];
        }
        
        // Try cookie as fallback
        $cookieToken = CookieHelper::get(AuthService::AUTH_COOKIE_NAME);
        if ($cookieToken) {
            return $cookieToken;
        }
        
        return null;
    }

    /**
     * Get current authenticated user
     * 
     * This method gets the user from token, cookie, or session.
     * 
     * @return array|null User data or null if not authenticated
     */
    protected function getCurrentUser()
    {
        try {
            $authService = new AuthService();
            return $authService->getUserFromToken($this->getAuthToken());
        } catch (\Exception $e) {
            return null;
        }
    }

    /**
     * Get current user ID
     * 
     * Convenience method to get just the user ID.
     * 
     * @return int|null User ID or null if not authenticated
     */
    protected function getCurrentUserId()
    {
        $user = $this->getCurrentUser();
        return $user['id'] ?? null;
    }

    /**
     * Check if user is authenticated
     * 
     * @return bool True if user is authenticated
     */
    protected function isAuthenticated()
    {
        $authService = new AuthService();
        return $authService->isAuthenticated();
    }

    /**
     * Get session value
     * 
     * @param string $key Session key
     * @param mixed $default Default value if key doesn't exist
     * @return mixed Session value or default
     */
    protected function getSession($key, $default = null)
    {
        return SessionHelper::get($key, $default);
    }

    /**
     * Set session value
     * 
     * @param string $key Session key
     * @param mixed $value Value to store
     * @return void
     */
    protected function setSession($key, $value)
    {
        SessionHelper::set($key, $value);
    }

    /**
     * Check if session key exists
     * 
     * @param string $key Session key
     * @return bool True if key exists
     */
    protected function hasSession($key)
    {
        return SessionHelper::has($key);
    }

    /**
     * Remove session value
     * 
     * @param string $key Session key
     * @return void
     */
    protected function removeSession($key)
    {
        SessionHelper::remove($key);
    }
}

