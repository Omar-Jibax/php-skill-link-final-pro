-- =====================================================
-- Add Skill-Based Request System with Capacity Management
-- =====================================================
-- This migration adds:
-- 1. skill_id to connections table (to track which skill is requested)
-- 2. max_students to user_skills table (mentor capacity per skill)
-- 3. Indexes for performance

-- Step 1: Add skill_id to connections table
ALTER TABLE connections 
ADD COLUMN skill_id INT NULL AFTER target_user_id;

-- Add foreign key constraint
ALTER TABLE connections
ADD CONSTRAINT fk_connections_skill
FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE SET NULL;

-- Add index for performance
CREATE INDEX idx_connections_skill ON connections(skill_id);
CREATE INDEX idx_connections_user_skill_status ON connections(user_id, skill_id, status);

-- Step 2: Add max_students to user_skills table (for mentor capacity)
ALTER TABLE user_skills
ADD COLUMN max_students INT NULL DEFAULT NULL AFTER level;

-- Add comment to clarify usage
ALTER TABLE user_skills
MODIFY COLUMN max_students INT NULL DEFAULT NULL COMMENT 'Maximum number of students mentor can accept for this skill (NULL = unlimited)';

-- Step 3: Create index for capacity queries
CREATE INDEX idx_user_skills_max_students ON user_skills(user_id, skill_id, max_students);

-- Step 4: Remove unique constraint on connections if it exists (from previous fix)
-- Run this if you haven't already:
-- ALTER TABLE connections DROP INDEX IF EXISTS unique_connection;
-- ALTER TABLE connections DROP INDEX IF EXISTS connections_user_id_target_user_id_unique;

-- After migration:
-- - Connections can now track which skill is being requested
-- - Mentors can set max_students per skill in user_skills table
-- - System can check capacity before allowing new requests
-- - Duplicate requests (same student + skill + pending/accepted) are prevented




















