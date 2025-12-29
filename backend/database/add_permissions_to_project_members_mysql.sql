-- ============================================
-- Add permissions column to project_members table
-- MySQL Compatible Version
-- ============================================
-- This migration adds dynamic permission support for project members
-- Run this script on your MySQL/MariaDB database
-- ============================================

-- Check if column exists and add it if it doesn't
-- Note: MySQL doesn't support IF NOT EXISTS in ALTER TABLE
-- So we'll use a stored procedure approach or simple ALTER TABLE

-- Option 1: Simple ALTER TABLE (will fail if column already exists)
-- Uncomment the line below if you're sure the column doesn't exist
-- ALTER TABLE project_members ADD COLUMN permissions JSON DEFAULT NULL AFTER role;

-- Option 2: Safe approach using stored procedure (recommended)
DELIMITER $$

DROP PROCEDURE IF EXISTS AddPermissionsColumn$$

CREATE PROCEDURE AddPermissionsColumn()
BEGIN
    DECLARE column_exists INT DEFAULT 0;
    
    -- Check if column exists
    SELECT COUNT(*) INTO column_exists
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'project_members'
      AND COLUMN_NAME = 'permissions';
    
    -- Add column if it doesn't exist
    IF column_exists = 0 THEN
        ALTER TABLE project_members 
        ADD COLUMN permissions JSON DEFAULT NULL AFTER role;
        
        SELECT 'Column "permissions" added successfully!' AS result;
    ELSE
        SELECT 'Column "permissions" already exists!' AS result;
    END IF;
END$$

DELIMITER ;

-- Execute the procedure
CALL AddPermissionsColumn();

-- Clean up the procedure (optional)
DROP PROCEDURE IF EXISTS AddPermissionsColumn;

-- ============================================
-- Alternative: Direct ALTER TABLE (if column doesn't exist)
-- ============================================
-- If you prefer a simpler approach and know the column doesn't exist,
-- you can just run this single command:
-- 
-- ALTER TABLE project_members 
-- ADD COLUMN permissions JSON DEFAULT NULL AFTER role;
-- ============================================

-- ============================================
-- Verify the column was added
-- ============================================
DESCRIBE project_members;

-- Or check with:
-- SHOW COLUMNS FROM project_members LIKE 'permissions';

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

-- ============================================
-- Example: Update permissions for a member
-- ============================================
-- UPDATE project_members 
-- SET permissions = JSON_OBJECT(
--     'can_create_tasks', true,
--     'can_edit_tasks', true,
--     'can_delete_tasks', false,
--     'can_assign_tasks', true,
--     'can_manage_tasks', false
-- )
-- WHERE id = 1;
-- ============================================

