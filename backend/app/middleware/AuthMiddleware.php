<?php

namespace App\Middleware;

use App\Core\Response;
use App\Services\AuthService;
use App\Helpers\CookieHelper;

/**
 * Authentication Middleware
 * 
 * This middleware protects routes that require authentication.
 * It checks for authentication in multiple ways:
 * 1. JWT token in Authorization header
 * 2. JWT token in cookie
 * 3. Server-side session
 * 
 * For beginners: Middleware runs before controllers to check if a user is authenticated.
 * If not authenticated, it stops the request and returns an error.
 */
class AuthMiddleware
{
    private $authService;

    public function __construct()
    {
        $this->authService = new AuthService();
    }

    /**
     * Handle authentication
     * 
     * This method checks if the user is authenticated using:
     * - JWT token from Authorization header
     * - JWT token from cookie
     * - Server-side session
     * 
     * @return array|false Returns user payload if authenticated, false otherwise
     */
    public function handle()
    {
        // Get token from Authorization header
        $headers = getallheaders();
        $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? null;
        $token = null;

        // Try to extract token from Authorization header
        if ($authHeader && preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
            $token = $matches[1];
        }

        // Try to get user from token, cookie, or session
        try {
            $user = $this->authService->getUserFromToken($token);
            
            // Return user payload for use in controllers
            return [
                'user_id' => $user['id'],
                'email' => $user['email'],
                'user' => $user
            ];
        } catch (\Exception $e) {
            // User is not authenticated
            Response::unauthorized('Authentication required');
            return false;
        }
    }
}

