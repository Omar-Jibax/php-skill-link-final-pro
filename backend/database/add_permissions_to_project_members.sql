-- ============================================
-- Add permissions column to project_members table
-- MySQL Compatible Version
-- ============================================
-- This migration adds dynamic permission support for project members
-- Run this script on your MySQL/MariaDB database
-- ============================================

-- Method 1: Simple ALTER TABLE (use this if column doesn't exist)
-- If you get an error that column already exists, skip this and use Method 2
ALTER TABLE project_members 
ADD COLUMN permissions JSON DEFAULT NULL AFTER role;

-- ============================================
-- Method 2: Safe approach (checks if column exists first)
-- Uncomment below if you want to check before adding
-- ============================================
/*
DELIMITER $$

DROP PROCEDURE IF EXISTS AddPermissionsColumn$$

CREATE PROCEDURE AddPermissionsColumn()
BEGIN
    DECLARE column_exists INT DEFAULT 0;
    
    SELECT COUNT(*) INTO column_exists
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'project_members'
      AND COLUMN_NAME = 'permissions';
    
    IF column_exists = 0 THEN
        ALTER TABLE project_members 
        ADD COLUMN permissions JSON DEFAULT NULL AFTER role;
        SELECT 'Column "permissions" added successfully!' AS result;
    ELSE
        SELECT 'Column "permissions" already exists!' AS result;
    END IF;
END$$

DELIMITER ;

CALL AddPermissionsColumn();
DROP PROCEDURE IF EXISTS AddPermissionsColumn;
*/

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
