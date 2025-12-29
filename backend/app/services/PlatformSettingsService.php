<?php

namespace App\Services;

use App\Models\PlatformSetting;
use App\Core\Exceptions\ValidationException;
use App\Services\RoleService;

/**
 * Platform Settings Service
 * Contains business logic for platform settings operations
 */
class PlatformSettingsService
{
    private $settingsModel;

    /**
     * Constructor - Initialize the Platform Setting model
     */
    public function __construct()
    {
        $this->settingsModel = new PlatformSetting();
    }

    /**
     * Get all platform settings
     * 
     * @return array All settings as key-value pairs
     */
    public function getAll()
    {
        try {
            return $this->settingsModel->getAllAsKeyValue();
        } catch (\PDOException $e) {
            // Table might not exist yet - return defaults
            error_log('PlatformSettings table might not exist: ' . $e->getMessage());
            return $this->getDefaultSettings();
        } catch (\Exception $e) {
            error_log('Error getting platform settings: ' . $e->getMessage());
            return $this->getDefaultSettings();
        }
    }

    /**
     * Get default settings if table doesn't exist
     * 
     * @return array Default settings
     */
    private function getDefaultSettings()
    {
        return [
            'platform_name' => 'Student Skill Link',
            'language' => 'en-US',
            'default_role_id' => 3,
            'require_email_verification' => true,
            'send_welcome_email' => true,
            'google_sso_key' => '',
            'fresh_google_key' => '',
            'video_conferencing_key' => '',
            'maintenance_mode' => false,
            'max_file_size' => 10485760,
            'allowed_file_types' => 'jpg,jpeg,png,pdf,doc,docx',
        ];
    }

    /**
     * Get a single setting by key
     * 
     * @param string $key Setting key
     * @return mixed Setting value or null if not found
     */
    public function getByKey($key)
    {
        $setting = $this->settingsModel->findByKey($key);
        return $setting ? $setting['setting_value'] : null;
    }

    /**
     * Update platform settings
     * 
     * @param array $settings Array of setting_key => setting_value pairs
     * @return array Updated settings
     * @throws ValidationException If validation fails
     */
    public function update($settings)
    {
        try {
            // Validate required fields
            $allowedKeys = [
                'platform_name',
                'language',
                'default_role_id',
                'require_email_verification',
                'send_welcome_email',
                'google_sso_key',
                'fresh_google_key',
                'video_conferencing_key',
                'maintenance_mode',
                'max_file_size',
                'allowed_file_types',
            ];

            $updated = [];
            
            foreach ($settings as $key => $value) {
                if (!in_array($key, $allowedKeys)) {
                    continue; // Skip unknown keys
                }

                // Determine type
                $type = 'string';
                if (in_array($key, ['require_email_verification', 'send_welcome_email', 'maintenance_mode'])) {
                    $type = 'boolean';
                } elseif (in_array($key, ['default_role_id', 'max_file_size'])) {
                    $type = 'integer';
                }

                // Update setting
                $this->settingsModel->upsert($key, $value, $type);
                $updated[$key] = $value;
            }

            return $this->getAll();
        } catch (\PDOException $e) {
            // Check if table doesn't exist
            if (strpos($e->getMessage(), "doesn't exist") !== false || 
                strpos($e->getMessage(), 'Table') !== false ||
                strpos($e->getMessage(), 'Unknown table') !== false) {
                error_log('PlatformSettings table does not exist. Please run: backend/database/platform_settings_table.sql');
                throw new \Exception('Database configuration is not set up. Please contact your system administrator.');
            }
            error_log('Database error in PlatformSettingsService::update: ' . $e->getMessage());
            throw new \Exception('Failed to save settings. Please try again.');
        } catch (\Exception $e) {
            // Re-throw if it's already a user-friendly message
            if (strpos($e->getMessage(), 'Database configuration') !== false) {
                throw $e;
            }
            error_log('Error updating platform settings: ' . $e->getMessage());
            throw new \Exception('Failed to save settings. Please try again.');
        }
    }

    /**
     * Get formatted settings for frontend
     * Maps database keys to frontend-friendly keys
     * 
     * @return array Formatted settings
     */
    public function getFormatted()
    {
        try {
            $all = $this->getAll();
            
            return [
                'platform_name' => $all['platform_name'] ?? 'Student Skill Link',
                'language' => $all['language'] ?? 'en-US',
                'default_role_id' => $all['default_role_id'] ?? 3,
                'default_role' => $this->getRoleNameById($all['default_role_id'] ?? 3),
                'require_email_verification' => $all['require_email_verification'] ?? true,
                'send_welcome_email' => $all['send_welcome_email'] ?? true,
                'google_sso_key' => $all['google_sso_key'] ?? '',
                'fresh_google_key' => $all['fresh_google_key'] ?? '',
                'video_conferencing_key' => $all['video_conferencing_key'] ?? '',
                'maintenance_mode' => $all['maintenance_mode'] ?? false,
                'max_file_size' => $all['max_file_size'] ?? 10485760,
                'allowed_file_types' => $all['allowed_file_types'] ?? 'jpg,jpeg,png,pdf,doc,docx',
            ];
        } catch (\Exception $e) {
            error_log('Error formatting settings: ' . $e->getMessage());
            // Return defaults on error
            return [
                'platform_name' => 'Student Skill Link',
                'language' => 'en-US',
                'default_role_id' => 3,
                'default_role' => 'student',
                'require_email_verification' => true,
                'send_welcome_email' => true,
                'google_sso_key' => '',
                'fresh_google_key' => '',
                'video_conferencing_key' => '',
                'maintenance_mode' => false,
                'max_file_size' => 10485760,
                'allowed_file_types' => 'jpg,jpeg,png,pdf,doc,docx',
            ];
        }
    }

    /**
     * Get role name by ID
     * 
     * @param int $roleId Role ID
     * @return string Role name or 'student' as default
     */
    private function getRoleNameById($roleId)
    {
        try {
            $roleService = new RoleService();
            $role = $roleService->getById($roleId);
            return strtolower($role['name'] ?? 'student');
        } catch (\Exception $e) {
            return 'student';
        }
    }
}

