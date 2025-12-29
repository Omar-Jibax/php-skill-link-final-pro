-- ============================================
-- Complete project_members table structure
-- MySQL/MariaDB Compatible
-- ============================================
-- This file contains the complete table structure
-- Use this if you need to recreate the table
-- ============================================

-- Drop table if exists (WARNING: This will delete all data!)
-- DROP TABLE IF EXISTS project_members;

-- Create project_members table with permissions column
CREATE TABLE IF NOT EXISTS project_members (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    user_id INT NOT NULL,
    role VARCHAR(50) DEFAULT 'Member',
    permissions JSON DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Foreign keys (adjust table names if different)
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    -- Unique constraint: a user can only be a member once per project
    UNIQUE KEY unique_project_user (project_id, user_id),
    
    -- Indexes for better query performance
    INDEX idx_project_id (project_id),
    INDEX idx_user_id (user_id),
    INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- If table already exists, just add the column:
-- ============================================
-- ALTER TABLE project_members 
-- ADD COLUMN permissions JSON DEFAULT NULL AFTER role;
-- ============================================

-- ============================================
-- Verify table structure
-- ============================================
DESCRIBE project_members;

-- ============================================
-- Example permissions JSON structure:
-- ============================================
-- {
--   "can_create_tasks": true,
--   "can_edit_tasks": true,
--   "can_delete_tasks": false,
--   "can_assign_tasks": true,
--   "can_manage_tasks": false
-- }
-- ============================================

