-- =====================================================
-- ALTER TABLE Statements Only
-- Add Skill-Based Request System with Capacity Management
-- =====================================================

-- Step 1: Add skill_id to connections table
ALTER TABLE connections 
ADD COLUMN skill_id INT NULL AFTER target_user_id;

-- Add foreign key constraint
ALTER TABLE connections
ADD CONSTRAINT fk_connections_skill
FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE SET NULL;

-- Step 2: Add max_students to user_skills table (for mentor capacity)
ALTER TABLE user_skills
ADD COLUMN max_students INT NULL DEFAULT NULL AFTER level;

-- Add comment to clarify usage
ALTER TABLE user_skills
MODIFY COLUMN max_students INT NULL DEFAULT NULL COMMENT 'Maximum number of students mentor can accept for this skill (NULL = unlimited)';

-- Step 3: Create indexes for performance
CREATE INDEX idx_connections_skill ON connections(skill_id);
CREATE INDEX idx_connections_user_skill_status ON connections(user_id, skill_id, status);
CREATE INDEX idx_user_skills_max_students ON user_skills(user_id, skill_id, max_students);




















