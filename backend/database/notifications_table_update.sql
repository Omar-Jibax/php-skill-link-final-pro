-- =====================================================
-- Notifications Table Update
-- =====================================================
-- Add title column to notifications table for better notification display
-- Run this SQL to update the existing table

-- Check if title column exists, if not add it
ALTER TABLE notifications 
ADD COLUMN IF NOT EXISTS title VARCHAR(255) NOT NULL DEFAULT '' AFTER user_id;

-- Update existing notifications to have a title based on their message
UPDATE notifications 
SET title = CASE 
    WHEN type = 'task_assigned' THEN 'Task Assigned to You'
    WHEN type = 'project_invite' THEN 'Project Invitation'
    WHEN type = 'project_update' THEN 'Project Update'
    WHEN type = 'message' THEN 'New Message'
    ELSE 'Notification'
END
WHERE title = '' OR title IS NULL;

-- Add index on user_id if it doesn't exist
CREATE INDEX IF NOT EXISTS idx_user_id ON notifications(user_id);

-- Add index on is_read for faster queries
CREATE INDEX IF NOT EXISTS idx_is_read ON notifications(is_read);

-- Add index on created_at for sorting
CREATE INDEX IF NOT EXISTS idx_created_at ON notifications(created_at);


























