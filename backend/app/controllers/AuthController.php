<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\AuthService;
use App\Helpers\CookieHelper;

/**
 * Auth Controller
 * 
 * Handles authentication-related HTTP requests (register, login, logout).
 * This controller manages both JWT tokens and secure cookies for authentication.
 * 
 * For beginners: Controllers receive HTTP requests and return responses.
 * They use services to handle business logic.
 */
class AuthController extends Controller
{
    private $authService;

    public function __construct()
    {
        $this->authService = new AuthService();
    }

    /**
     * Register new user
     * POST /api/auth/register
     * 
     * This endpoint:
     * 1. Validates user input
     * 2. Creates a new user account
     * 3. Generates a JWT token
     * 4. Creates a server-side session
     * 5. Sets a secure authentication cookie
     * 
     * Note: ValidationException will be thrown and handled automatically if validation fails
     */
    public function register()
    {
        $data = $this->getRequestData();
        
        // Register user using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $result = $this->authService->register($data);
        
        // Set secure authentication cookie
        // Cookie expires in 1 hour (3600 seconds) - matches JWT expiration
        $tokenExpiration = 3600; // Can be configured in config.php
        CookieHelper::setAuthCookie(AuthService::AUTH_COOKIE_NAME, $result['token'], $tokenExpiration);
        
        Response::success('User registered successfully', $result, 201);
    }

    /**
     * Login user
     * POST /api/auth/login
     * Request body: { "email": "...", "password": "..." }
     * 
     * This endpoint:
     * 1. Validates user credentials
     * 2. Generates a JWT token
     * 3. Creates a server-side session
     * 4. Sets a secure authentication cookie
     * 
     * Note: UnauthorizedException will be thrown and handled automatically if credentials are invalid
     */
    public function login()
    {
        $data = $this->getRequestData();
        
        // Login user using service
        // If credentials are invalid, UnauthorizedException will be thrown and handled automatically
        $result = $this->authService->login($data['email'] ?? '', $data['password'] ?? '');
        
        // Set secure authentication cookie
        // Cookie expires in 1 hour (3600 seconds) - matches JWT expiration
        $tokenExpiration = 3600; // Can be configured in config.php
        CookieHelper::setAuthCookie(AuthService::AUTH_COOKIE_NAME, $result['token'], $tokenExpiration);
        
        Response::success('Login successful', $result);
    }

    /**
     * Logout user
     * POST /api/auth/logout
     * 
     * This endpoint:
     * 1. Clears the server-side session
     * 2. Deletes the authentication cookie
     * 3. Updates user's online status
     * 
     * Works with JWT token in Authorization header, cookie, or session
     */
    public function logout()
    {
        // Try to get user from token, cookie, or session
        try {
            $user = $this->authService->getUserFromToken($this->getAuthToken());
            $this->authService->logout($user['id']);
        } catch (\Exception $e) {
            // Even if token is invalid, clear session and cookie
            $this->authService->logout();
        }
        
        Response::success('Logout successful');
    }

    /**
     * Get current user
     * GET /api/auth/me
     * Requires: JWT token in Authorization header
     * Note: UnauthorizedException will be thrown and handled automatically if token is invalid
     */
    public function me()
    {
        $token = $this->getAuthToken();
        
        // Get user from token
        // If token is invalid, UnauthorizedException will be thrown and handled automatically
        $user = $this->authService->getUserFromToken($token);
        Response::success('User retrieved successfully', $user);
    }
}

