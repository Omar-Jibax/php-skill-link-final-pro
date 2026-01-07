-- =====================================================
-- Platform Settings Table
-- =====================================================
-- Stores platform-wide configuration settings
-- Run this SQL to create the table

CREATE TABLE IF NOT EXISTS platform_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    setting_key VARCHAR(100) NOT NULL UNIQUE,
    setting_value TEXT,
    setting_type VARCHAR(50) DEFAULT 'string',
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_setting_key (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default settings
INSERT INTO platform_settings (setting_key, setting_value, setting_type, description) VALUES
('platform_name', 'Student Skill Link', 'string', 'Platform name displayed to users'),
('language', 'en-US', 'string', 'Default platform language'),
('default_role_id', '3', 'integer', 'Default role ID for new users (3 = Student)'),
('require_email_verification', '1', 'boolean', 'Require email verification for new users'),
('send_welcome_email', '1', 'boolean', 'Send welcome email to new users'),
('google_sso_key', '', 'string', 'Google SSO API key'),
('fresh_google_key', '', 'string', 'Fresh Google API key'),
('video_conferencing_key', '', 'string', 'Video conferencing API key'),
('maintenance_mode', '0', 'boolean', 'Enable maintenance mode'),
('max_file_size', '10485760', 'integer', 'Maximum file upload size in bytes (10MB)'),
('allowed_file_types', 'jpg,jpeg,png,pdf,doc,docx', 'string', 'Comma-separated list of allowed file types')
ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value);








