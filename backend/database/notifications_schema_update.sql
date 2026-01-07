-- =====================================================
-- Notifications Table Schema Update
-- =====================================================
-- Add sender_id and link columns to notifications table
-- Run this SQL to update the existing table

-- Add sender_id column if it doesn't exist
ALTER TABLE notifications 
ADD COLUMN IF NOT EXISTS sender_id INT NULL AFTER user_id;

-- Add link column if it doesn't exist
ALTER TABLE notifications 
ADD COLUMN IF NOT EXISTS link VARCHAR(500) NULL AFTER message;

-- Add foreign key for sender_id
ALTER TABLE notifications
ADD CONSTRAINT fk_notifications_sender 
FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE SET NULL;

-- Add index on sender_id for faster queries
CREATE INDEX IF NOT EXISTS idx_sender_id ON notifications(sender_id);

-- Add index on type for filtering
CREATE INDEX IF NOT EXISTS idx_type ON notifications(type);

-- Ensure title column exists (from previous update)
ALTER TABLE notifications 
ADD COLUMN IF NOT EXISTS title VARCHAR(255) NOT NULL DEFAULT '' AFTER user_id;




















