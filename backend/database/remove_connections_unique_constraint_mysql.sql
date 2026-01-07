-- =====================================================
-- Remove Unique Constraint from Connections Table
-- =====================================================
-- This allows students to send multiple mentorship requests
-- for different skills to the same mentor

-- Step 1: Check existing constraints
-- Run this first to see what constraints exist:
SHOW INDEX FROM connections WHERE Key_name LIKE '%unique%';

-- Step 2: Check the table structure
-- Run this to see the full table definition:
SHOW CREATE TABLE connections;

-- Step 3: Remove the unique constraint
-- Replace 'unique_connection' with the actual constraint name from Step 1
-- Common constraint names:
ALTER TABLE connections DROP INDEX unique_connection;
-- OR
ALTER TABLE connections DROP INDEX connections_user_id_target_user_id_unique;
-- OR
ALTER TABLE connections DROP INDEX user_id_target_user_id_unique;

-- If you get "Unknown key" error, use the exact name from SHOW CREATE TABLE output

-- After removing the constraint:
-- - Students can send multiple requests for different skills
-- - The application will handle duplicate prevention in code
-- - Each request will be stored as a separate connection record




















