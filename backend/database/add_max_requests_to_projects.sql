-- =====================================================
-- Add max_requests column to projects table
-- =====================================================
-- This adds the ability for project owners to set a maximum
-- number of join requests allowed for their project.
-- NULL means unlimited requests.
-- =====================================================

-- Add max_requests column (nullable - NULL means unlimited)
ALTER TABLE projects 
ADD COLUMN max_requests INT NULL DEFAULT NULL 
AFTER deadline;

-- Add index for better query performance
CREATE INDEX idx_max_requests ON projects(max_requests);

-- =====================================================
-- Verify the column was added
-- =====================================================
-- DESCRIBE projects;
-- =====================================================

