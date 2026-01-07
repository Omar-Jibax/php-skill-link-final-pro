-- =====================================================
-- Notifications Table Schema Update (MySQL Compatible)
-- =====================================================
-- Add sender_id and link columns to notifications table
-- Run this SQL to update the existing table

-- Add sender_id column (run only if column doesn't exist)
ALTER TABLE notifications 
ADD COLUMN sender_id INT NULL AFTER user_id;

-- Add link column (run only if column doesn't exist)
ALTER TABLE notifications 
ADD COLUMN link VARCHAR(500) NULL AFTER message;

-- Add foreign key for sender_id (if it doesn't exist)
-- Note: If foreign key already exists, this will fail - that's okay
ALTER TABLE notifications
ADD CONSTRAINT fk_notifications_sender 
FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE SET NULL;

-- Add index on sender_id for faster queries (if it doesn't exist)
CREATE INDEX idx_sender_id ON notifications(sender_id);

-- Add index on type for filtering (if it doesn't exist)
CREATE INDEX idx_type ON notifications(type);

-- Ensure title column exists (from previous update)
-- Run only if title column doesn't exist
ALTER TABLE notifications 
ADD COLUMN title VARCHAR(255) NOT NULL DEFAULT '' AFTER user_id;




















