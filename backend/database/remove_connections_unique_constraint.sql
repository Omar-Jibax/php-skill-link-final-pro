-- =====================================================
-- Remove Unique Constraint from Connections Table
-- =====================================================
-- This allows students to send multiple mentorship requests
-- for different skills to the same mentor

-- First, let's check what constraints exist
-- Run this to see existing constraints:
-- SHOW INDEX FROM connections WHERE Key_name LIKE '%unique%';

-- Drop the unique constraint (try different possible names)
-- MySQL syntax:
ALTER TABLE connections DROP INDEX IF EXISTS unique_connection;
ALTER TABLE connections DROP INDEX IF EXISTS connections_user_id_target_user_id_unique;
ALTER TABLE connections DROP INDEX IF EXISTS user_id_target_user_id_unique;

-- If the above doesn't work, find the exact constraint name first:
-- SHOW CREATE TABLE connections;
-- Then use the exact name from the output

-- After removing the constraint, students can send multiple requests
-- for different skills to the same mentor
