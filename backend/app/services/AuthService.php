<?php

namespace App\Services;

use App\Repository\UserRepository;
use App\Repository\RoleRepository;
use App\Helpers\JwtHelper;
use App\Helpers\SessionHelper;
use App\Helpers\CookieHelper;
use App\Helpers\ValidationHelper;
use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\UnauthorizedException;
use App\Core\Exceptions\NotFoundException;

/**
 * Auth Service
 * 
 * Handles authentication operations including registration, login, and token management.
 * This service uses a combination of:
 * - JWT tokens (for API authentication)
 * - PHP sessions (for server-side state)
 * - HTTP cookies (for secure token storage)
 * 
 * For beginners: This service manages user authentication using multiple security layers.
 * JWT tokens are used for API requests, sessions store user data on the server,
 * and cookies store tokens securely in the browser.
 */
class AuthService
{
    private $userRepository;
    private $roleRepository;
    private $jwtHelper;

    // Cookie name for authentication token
    const AUTH_COOKIE_NAME = 'auth_token';
    
    // Session keys
    const SESSION_USER_ID = 'user_id';
    const SESSION_USER_EMAIL = 'user_email';
    const SESSION_LAST_ACTIVITY = 'last_activity';

    public function __construct()
    {
        $this->userRepository = new UserRepository();
        $this->roleRepository = new RoleRepository();
        $this->jwtHelper = new JwtHelper();
    }

    /**
     * Register new user
     * 
     * @param array $data User registration data
     * @return array User data with JWT token
     * @throws ValidationException If validation fails
     */
    public function register($data)
    {
        // Validate input
        $errors = ValidationHelper::validate($data, [
            'full_name' => 'required|min:2|max:120',
            'email' => 'required|email|max:120',
            'password' => 'required|min:6'
        ]);

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }

        // Check if user exists
        if ($this->userRepository->getByEmail($data['email'])) {
            throw new ValidationException('Email already registered', [
                'email' => ['Email already registered']
            ]);
        }

        // Check if username exists (if provided)
        if (!empty($data['username'])) {
            if ($this->userRepository->getByUsername($data['username'])) {
                throw new ValidationException('Username already taken', [
                    'username' => ['Username already taken']
                ]);
            }
        }

        // Handle role_level - find role_id based on role_level
        if (isset($data['role_level'])) {
            $roleLevel = (int)$data['role_level'];
            // Validate role_level (2 for mentor, 3 for student)
            if (!in_array($roleLevel, [2, 3])) {
                throw new ValidationException('Invalid role level', [
                    'role_level' => ['Role level must be 2 (Mentor) or 3 (Student)']
                ]);
            }

            // Find role by role_level
            $roles = $this->roleRepository->getByLevel($roleLevel);
            if (empty($roles)) {
                throw new ValidationException('Role not found for the specified level', [
                    'role_level' => ['No role found for level ' . $roleLevel]
                ]);
            }

            // Use the first role with this level
            $data['role_id'] = $roles[0]['id'];
            unset($data['role_level']); // Remove role_level, we have role_id now
        }

        // Hash password
        $data['password_hash'] = password_hash($data['password'], PASSWORD_DEFAULT);
        unset($data['password']);

        // Set default values
        if (!isset($data['status'])) {
            $data['status'] = 'active';
        }
        if (!isset($data['is_verified'])) {
            $data['is_verified'] = false;
        }
        if (!isset($data['is_online'])) {
            $data['is_online'] = false;
        }

        // Create user
        $user = $this->userRepository->create($data);

        // Remove password_hash
        unset($user['password_hash']);

        // Attach role data
        $user = $this->userRepository->attachRole($user);

        // Map profile_picture_url to profile_photo for frontend compatibility
        if (isset($user['profile_picture_url'])) {
            $user['profile_photo'] = $user['profile_picture_url'];
        }

        // Generate JWT token
        $token = $this->jwtHelper->generate($user['id'], $user['email']);

        // Create server-side session
        $this->createSession($user['id'], $user['email']);

        // Update last login
        $this->userRepository->update($user['id'], [
            'last_login' => date('Y-m-d H:i:s'),
            'is_online' => true
        ]);

        return [
            'user' => $user,
            'token' => $token,
            'session_id' => SessionHelper::getId()
        ];
    }

    /**
     * Login user
     * Supports login with email or username
     * 
     * @param string $emailOrUsername User email or username
     * @param string $password User password
     * @return array User data with JWT token
     * @throws UnauthorizedException If credentials are invalid
     */
    public function login($emailOrUsername, $password)
    {
        // Try to find user by email first
        $user = $this->userRepository->getByEmail($emailOrUsername);

        // If not found by email, try username
        if (!$user) {
            $user = $this->userRepository->getByUsername($emailOrUsername);
        }

        if (!$user) {
            throw new UnauthorizedException('Invalid email or password');
        }

        // Check if user is active
        if ($user['status'] !== 'active') {
            throw new UnauthorizedException('Your account is ' . $user['status']);
        }

        // Verify password
        if (!password_verify($password, $user['password_hash'])) {
            throw new UnauthorizedException('Invalid email or password');
        }

        // Generate token
        $token = $this->jwtHelper->generate($user['id'], $user['email']);

        // Create server-side session
        $this->createSession($user['id'], $user['email']);

        // Update last login and online status
        $this->userRepository->update($user['id'], [
            'last_login' => date('Y-m-d H:i:s'),
            'is_online' => true
        ]);

        // Remove password_hash
        unset($user['password_hash']);

        // Attach role data
        $user = $this->userRepository->attachRole($user);

        // Map profile_picture_url to profile_photo for frontend compatibility
        if (isset($user['profile_picture_url'])) {
            $user['profile_photo'] = $user['profile_picture_url'];
        }

        return [
            'user' => $user,
            'token' => $token,
            'session_id' => SessionHelper::getId()
        ];
    }

    /**
     * Get user from JWT token
     * 
     * This method tries multiple authentication methods in order:
     * 1. JWT token from Authorization header
     * 2. JWT token from cookie
     * 3. Session data
     * 
     * @param string|null $token JWT token (optional, will try cookie/session if not provided)
     * @return array User data
     * @throws UnauthorizedException If token is invalid or user not found
     */
    public function getUserFromToken($token = null)
    {
        // Try to get token from parameter, cookie, or session
        if (!$token) {
            $token = CookieHelper::get(self::AUTH_COOKIE_NAME);
        }
        
        // If we have a token, verify it
        if ($token) {
            try {
                $payload = $this->jwtHelper->verify($token);
                $user = $this->userRepository->getById($payload['user_id']);

                if (!$user) {
                    throw new NotFoundException('User not found');
                }

                // Verify session matches (if session exists)
                if (SessionHelper::has(self::SESSION_USER_ID)) {
                    $sessionUserId = SessionHelper::get(self::SESSION_USER_ID);
                    if ($sessionUserId != $user['id']) {
                        // Session mismatch - clear it
                        SessionHelper::clear();
                    } else {
                        // Update last activity
                        SessionHelper::set(self::SESSION_LAST_ACTIVITY, time());
                    }
                }

                // Remove password_hash
                unset($user['password_hash']);

                // Attach role data
                $user = $this->userRepository->attachRole($user);

                // Map profile_picture_url to profile_photo for frontend compatibility
                if (isset($user['profile_picture_url'])) {
                    $user['profile_photo'] = $user['profile_picture_url'];
                }

                return $user;
            } catch (\Exception $e) {
                // Token invalid, try session
            }
        }
        
        // Try to get user from session
        if (SessionHelper::has(self::SESSION_USER_ID)) {
            $userId = SessionHelper::get(self::SESSION_USER_ID);
            $user = $this->userRepository->getById($userId);
            
            if ($user) {
                // Update last activity
                SessionHelper::set(self::SESSION_LAST_ACTIVITY, time());
                
                // Remove password_hash
                unset($user['password_hash']);
                
                // Attach role data
                $user = $this->userRepository->attachRole($user);
                
                // Map profile_picture_url to profile_photo for frontend compatibility
                if (isset($user['profile_picture_url'])) {
                    $user['profile_photo'] = $user['profile_picture_url'];
                }
                
                return $user;
            }
        }
        
        throw new UnauthorizedException('Authentication required');
    }

    /**
     * Logout user (update online status and clear session)
     * 
     * This method:
     * 1. Updates the user's online status in the database
     * 2. Clears the server-side session
     * 3. Removes the authentication cookie
     * 
     * @param int|null $userId User ID (optional, will try to get from session)
     */
    public function logout($userId = null)
    {
        // Get user ID from session if not provided
        if (!$userId && SessionHelper::has(self::SESSION_USER_ID)) {
            $userId = SessionHelper::get(self::SESSION_USER_ID);
        }
        
        // Update user status if we have a user ID
        if ($userId) {
            $this->userRepository->update($userId, [
                'is_online' => false,
                'last_seen' => date('Y-m-d H:i:s')
            ]);
        }
        
        // Clear session
        SessionHelper::clear();
        
        // Delete auth cookie
        CookieHelper::delete(self::AUTH_COOKIE_NAME);
    }

    /**
     * Create a server-side session for the user
     * 
     * This stores user information in a PHP session on the server.
     * Sessions are more secure than storing everything in cookies.
     * 
     * @param int $userId User ID
     * @param string $email User email
     * @return void
     */
    private function createSession($userId, $email)
    {
        // Start session if not already started
        SessionHelper::start();
        
        // Regenerate session ID for security (prevents session fixation attacks)
        SessionHelper::regenerate();
        
        // Store user data in session
        SessionHelper::set(self::SESSION_USER_ID, $userId);
        SessionHelper::set(self::SESSION_USER_EMAIL, $email);
        SessionHelper::set(self::SESSION_LAST_ACTIVITY, time());
    }

    /**
     * Check if user is authenticated
     * 
     * This checks if there's a valid session or token.
     * 
     * @return bool True if user is authenticated
     */
    public function isAuthenticated()
    {
        try {
            // Try to get user from token or session
            $this->getUserFromToken();
            return true;
        } catch (\Exception $e) {
            return false;
        }
    }

    /**
     * Get current authenticated user ID
     * 
     * @return int|null User ID or null if not authenticated
     */
    public function getCurrentUserId()
    {
        try {
            $user = $this->getUserFromToken();
            return $user['id'] ?? null;
        } catch (\Exception $e) {
            return null;
        }
    }
}
