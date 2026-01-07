<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\AdminService;
use App\Middleware\AdminMiddleware;

/**
 * Admin Controller
 * Handles HTTP requests related to admin operations
 * Requires admin authentication via AdminMiddleware
 */
class AdminController extends Controller
{
    private $adminService;
    private $adminMiddleware;

    /**
     * Constructor - Initialize the Admin service and middleware
     */
    public function __construct()
    {
        $this->adminService = new AdminService();
        $this->adminMiddleware = new AdminMiddleware();
    }

    /**
     * Get dashboard statistics
     * GET /api/admin/dashboard
     * Requires: Admin authentication
     * 
     * @return void Sends JSON response with dashboard statistics
     */
    public function getDashboard()
    {
        // Verify admin access
        $payload = $this->adminMiddleware->handle();
        if (!$payload) {
            return; // Response already sent by middleware
        }

        try {
            $stats = $this->adminService->getDashboardStats();
            // Log for debugging
            error_log('Admin Dashboard Stats: ' . json_encode($stats));
            Response::success('Dashboard statistics retrieved successfully', $stats);
        } catch (\Exception $e) {
            error_log('Admin Dashboard Error: ' . $e->getMessage());
            error_log('Stack trace: ' . $e->getTraceAsString());
            Response::error('Failed to retrieve dashboard statistics: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Get analytics data
     * GET /api/admin/analytics
     * Requires: Admin authentication
     * 
     * @return void Sends JSON response with analytics data
     */
    public function getAnalytics()
    {
        // Verify admin access
        $payload = $this->adminMiddleware->handle();
        if (!$payload) {
            return; // Response already sent by middleware
        }

        try {
            // For now, return dashboard stats (can be extended later)
            $stats = $this->adminService->getDashboardStats();
            Response::success('Analytics retrieved successfully', $stats);
        } catch (\Exception $e) {
            error_log('Admin Analytics Error: ' . $e->getMessage());
            Response::error('Failed to retrieve analytics: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Get platform settings
     * GET /api/admin/settings
     * Requires: Admin authentication
     * 
     * @return void Sends JSON response with platform settings
     */
    public function getSettings()
    {
        // Verify admin access
        $payload = $this->adminMiddleware->handle();
        if (!$payload) {
            return; // Response already sent by middleware
        }

        try {
            $settingsService = new \App\Services\PlatformSettingsService();
            $settings = $settingsService->getFormatted();
            Response::success('Settings retrieved successfully', $settings);
        } catch (\Exception $e) {
            error_log('Admin Settings Error: ' . $e->getMessage());
            error_log('Stack trace: ' . $e->getTraceAsString());
            Response::error('Failed to retrieve settings: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Update platform settings
     * PUT /api/admin/settings
     * Requires: Admin authentication
     * 
     * @return void Sends JSON response with updated settings
     */
    public function updateSettings()
    {
        // Verify admin access
        $payload = $this->adminMiddleware->handle();
        if (!$payload) {
            return; // Response already sent by middleware
        }

        try {
            $data = $this->getRequestData();
            
            // Map frontend keys to database keys
            $settingsToUpdate = [];
            
            if (isset($data['platform_name'])) {
                $settingsToUpdate['platform_name'] = $data['platform_name'];
            }
            if (isset($data['language'])) {
                $settingsToUpdate['language'] = $data['language'];
            }
            if (isset($data['default_role'])) {
                // Convert role name to role_id
                $roleService = new \App\Services\RoleService();
                $roles = $roleService->getAll();
                $roleId = 3; // Default to student
                foreach ($roles as $role) {
                    if (strtolower($role['name']) === strtolower($data['default_role'])) {
                        $roleId = $role['id'];
                        break;
                    }
                }
                $settingsToUpdate['default_role_id'] = $roleId;
            }
            if (isset($data['require_email_verification'])) {
                $settingsToUpdate['require_email_verification'] = $data['require_email_verification'];
            }
            if (isset($data['send_welcome_email'])) {
                $settingsToUpdate['send_welcome_email'] = $data['send_welcome_email'];
            }
            if (isset($data['google_sso_key'])) {
                $settingsToUpdate['google_sso_key'] = $data['google_sso_key'];
            }
            if (isset($data['fresh_google_key'])) {
                $settingsToUpdate['fresh_google_key'] = $data['fresh_google_key'];
            }
            if (isset($data['video_conferencing_key'])) {
                $settingsToUpdate['video_conferencing_key'] = $data['video_conferencing_key'];
            }

            $settingsService = new \App\Services\PlatformSettingsService();
            $updated = $settingsService->update($settingsToUpdate);
            $formatted = $settingsService->getFormatted();
            
            Response::success('Settings updated successfully', $formatted);
        } catch (\Exception $e) {
            error_log('Admin Settings Update Error: ' . $e->getMessage());
            error_log('Stack trace: ' . $e->getTraceAsString());
            Response::error('Failed to update settings: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Get user statistics for admin users management
     * GET /api/admin/users/stats
     * Requires: Admin authentication
     * 
     * @return void Sends JSON response with user statistics
     */
    public function getUserStats()
    {
        // Verify admin access
        $payload = $this->adminMiddleware->handle();
        if (!$payload) {
            return; // Response already sent by middleware
        }

        try {
            $stats = $this->adminService->getUserStats();
            Response::success('User statistics retrieved successfully', $stats);
        } catch (\Exception $e) {
            error_log('Admin User Stats Error: ' . $e->getMessage());
            error_log('Stack trace: ' . $e->getTraceAsString());
            Response::error('Failed to retrieve user statistics: ' . $e->getMessage(), 500);
        }
    }
}

