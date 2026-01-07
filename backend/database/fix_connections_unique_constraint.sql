-- =====================================================
-- Fix: Remove Unique Constraint from Connections Table
-- =====================================================
-- Problem: Students cannot send multiple mentorship requests 
--          for different skills to the same mentor
-- Solution: Remove the unique constraint on (user_id, target_user_id)

-- Step 1: Check what constraints exist (run this first)
SHOW INDEX FROM connections WHERE Key_name LIKE '%unique%';

-- Step 2: See the table structure
SHOW CREATE TABLE connections;

-- Step 3: Remove the unique constraint
-- Try these commands one by one until one works:

-- Option 1 (most common name):
ALTER TABLE connections DROP INDEX unique_connection;

-- Option 2 (alternative name):
ALTER TABLE connections DROP INDEX connections_user_id_target_user_id_unique;

-- Option 3 (another alternative):
ALTER TABLE connections DROP INDEX user_id_target_user_id_unique;

-- If none of the above work, find the exact constraint name from Step 1 or Step 2
-- and use: ALTER TABLE connections DROP INDEX <exact_constraint_name>;

-- After running this, students will be able to send multiple requests
-- for different skills to the same mentor.




















