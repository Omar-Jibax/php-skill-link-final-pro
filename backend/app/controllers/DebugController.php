<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Helpers\SessionHelper;
use App\Helpers\CookieHelper;
use App\Services\AuthService;

/**
 * Debug Controller
 * 
 * This controller provides debugging endpoints to view session and cookie data.
 * 
 * WARNING: This should be disabled or protected in production!
 * For beginners: This helps you see what data is stored in sessions and cookies.
 */
class DebugController extends Controller
{
    /**
     * View session data
     * GET /api/debug/session
     * 
     * Returns all session data in a readable format.
     */
    public function viewSession()
    {
        // Get all session data
        $sessionData = SessionHelper::all();
        $sessionId = SessionHelper::getId();
        
        // Get session configuration
        $sessionConfig = [
            'session_id' => $sessionId,
            'session_name' => session_name(),
            'session_status' => session_status(),
            'session_save_path' => session_save_path(),
            'cookie_params' => session_get_cookie_params(),
        ];
        
        Response::success('Session data retrieved', [
            'session_config' => $sessionConfig,
            'session_data' => $sessionData,
            'session_size' => strlen(serialize($sessionData)) . ' bytes'
        ]);
    }

    /**
     * View cookie data
     * GET /api/debug/cookies
     * 
     * Returns all cookies received by the server.
     */
    public function viewCookies()
    {
        // Get all cookies
        $allCookies = CookieHelper::all();
        
        // Get specific auth cookie if it exists
        $authCookie = CookieHelper::get(AuthService::AUTH_COOKIE_NAME);
        
        // Get cookie configuration
        $cookieInfo = [
            'all_cookies' => $allCookies,
            'auth_cookie_exists' => CookieHelper::has(AuthService::AUTH_COOKIE_NAME),
            'auth_cookie_value' => $authCookie ? substr($authCookie, 0, 20) . '...' : null, // Show first 20 chars only
            'cookie_count' => count($allCookies),
            'server_cookies' => $_COOKIE ?? []
        ];
        
        Response::success('Cookie data retrieved', $cookieInfo);
    }

    /**
     * View authentication status
     * GET /api/debug/auth
     * 
     * Shows current authentication status and user information.
     */
    public function viewAuth()
    {
        $token = $this->getAuthToken();
        $cookieToken = CookieHelper::get(AuthService::AUTH_COOKIE_NAME);
        $sessionUserId = SessionHelper::get(AuthService::SESSION_USER_ID);
        $sessionEmail = SessionHelper::get(AuthService::SESSION_USER_EMAIL);
        
        $authInfo = [
            'has_token_in_header' => !empty($token),
            'has_token_in_cookie' => !empty($cookieToken),
            'has_session_user_id' => !empty($sessionUserId),
            'session_user_id' => $sessionUserId,
            'session_user_email' => $sessionEmail,
            'session_last_activity' => SessionHelper::get(AuthService::SESSION_LAST_ACTIVITY),
            'is_authenticated' => $this->isAuthenticated(),
        ];
        
        // Try to get current user
        try {
            $user = $this->getCurrentUser();
            if ($user) {
                $authInfo['current_user'] = [
                    'id' => $user['id'],
                    'email' => $user['email'],
                    'full_name' => $user['full_name'] ?? null,
                    'role' => $user['role'] ?? null
                ];
            }
        } catch (\Exception $e) {
            $authInfo['current_user'] = null;
            $authInfo['auth_error'] = $e->getMessage();
        }
        
        Response::success('Authentication status retrieved', $authInfo);
    }

    /**
     * View all debug information
     * GET /api/debug/all
     * 
     * Returns session, cookie, and authentication data together.
     */
    public function viewAll()
    {
        // Get session data
        $sessionData = SessionHelper::all();
        $sessionId = SessionHelper::getId();
        
        // Get cookie data
        $allCookies = CookieHelper::all();
        
        // Get auth status
        $token = $this->getAuthToken();
        $isAuthenticated = $this->isAuthenticated();
        
        $debugInfo = [
            'session' => [
                'session_id' => $sessionId,
                'data' => $sessionData,
                'size' => strlen(serialize($sessionData)) . ' bytes'
            ],
            'cookies' => [
                'all_cookies' => $allCookies,
                'auth_cookie_exists' => CookieHelper::has(AuthService::AUTH_COOKIE_NAME),
                'cookie_count' => count($allCookies)
            ],
            'authentication' => [
                'has_token' => !empty($token),
                'is_authenticated' => $isAuthenticated,
                'session_user_id' => SessionHelper::get(AuthService::SESSION_USER_ID),
            ],
            'server_info' => [
                'php_version' => PHP_VERSION,
                'session_save_path' => session_save_path(),
                'cookie_params' => session_get_cookie_params()
            ]
        ];
        
        // Try to get current user
        try {
            $user = $this->getCurrentUser();
            if ($user) {
                $debugInfo['authentication']['current_user_id'] = $user['id'];
                $debugInfo['authentication']['current_user_email'] = $user['email'];
            }
        } catch (\Exception $e) {
            $debugInfo['authentication']['error'] = $e->getMessage();
        }
        
        Response::success('Debug information retrieved', $debugInfo);
    }
}








