<?php

namespace App\Models;

use App\Core\Model;

/**
 * Platform Setting Model
 * Handles all database operations for the platform_settings table
 */
class PlatformSetting extends Model
{
    protected $table = 'platform_settings';
    protected $primaryKey = 'id';

    /**
     * Find setting by key
     * 
     * @param string $key Setting key
     * @return array|null Returns setting data or null if not found
     */
    public function findByKey($key)
    {
        try {
            $result = $this->where('setting_key', $key);
            return (!empty($result) && isset($result[0])) ? $result[0] : null;
        } catch (\PDOException $e) {
            // Table doesn't exist
            error_log('PlatformSettings table does not exist: ' . $e->getMessage());
            return null;
        } catch (\Exception $e) {
            error_log('Error finding setting by key: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Get all settings as key-value pairs
     * 
     * @return array Associative array of setting_key => setting_value
     */
    public function getAllAsKeyValue()
    {
        try {
            $settings = $this->all();
            $result = [];
            
            if (empty($settings)) {
                return $result; // Return empty array if no settings
            }
            
            foreach ($settings as $setting) {
                if (!isset($setting['setting_key'])) {
                    continue; // Skip invalid entries
                }
                
                $key = $setting['setting_key'];
                $value = $setting['setting_value'] ?? '';
                $type = $setting['setting_type'] ?? 'string';
                
                // Convert value based on type
                switch ($type) {
                    case 'boolean':
                        $value = ($value === '1' || $value === 'true' || $value === true);
                        break;
                    case 'integer':
                        $value = (int)$value;
                        break;
                    case 'json':
                        $value = json_decode($value, true);
                        break;
                    default:
                        // Keep as string
                        break;
                }
                
                $result[$key] = $value;
            }
            
            return $result;
        } catch (\PDOException $e) {
            // Table doesn't exist - return empty array
            error_log('PlatformSettings table does not exist: ' . $e->getMessage());
            return [];
        } catch (\Exception $e) {
            error_log('Error getting all settings: ' . $e->getMessage());
            return [];
        }
    }

    /**
     * Update or create a setting
     * 
     * @param string $key Setting key
     * @param mixed $value Setting value
     * @param string $type Setting type
     * @return array Updated or created setting
     */
    public function upsert($key, $value, $type = 'string')
    {
        try {
            // Convert value to string for storage
            if ($type === 'boolean') {
                $value = $value ? '1' : '0';
            } elseif ($type === 'json') {
                $value = json_encode($value);
            } else {
                $value = (string)$value;
            }
            
            $existing = $this->findByKey($key);
            
            if ($existing && isset($existing['id'])) {
                return $this->update($existing['id'], [
                    'setting_value' => $value,
                    'setting_type' => $type,
                ]);
            } else {
                return $this->create([
                    'setting_key' => $key,
                    'setting_value' => $value,
                    'setting_type' => $type,
                ]);
            }
        } catch (\PDOException $e) {
            // Check if error is about table not existing
            if (strpos($e->getMessage(), "doesn't exist") !== false || 
                strpos($e->getMessage(), 'Table') !== false) {
                error_log('PlatformSettings table does not exist: ' . $e->getMessage());
                error_log('Please run: backend/database/platform_settings_table.sql');
                throw new \Exception('Database configuration required. Please contact your system administrator.');
            }
            error_log('Database error in PlatformSetting::upsert: ' . $e->getMessage());
            throw new \Exception('Failed to save settings. Please try again.');
        } catch (\Exception $e) {
            error_log('Error upserting setting: ' . $e->getMessage());
            throw $e;
        }
    }
}

