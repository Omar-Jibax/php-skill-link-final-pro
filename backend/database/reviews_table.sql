-- =====================================================
-- Reviews Table
-- =====================================================
-- This table stores reviews/ratings given by mentees to mentors
-- Run this SQL to create the table if it doesn't exist

CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mentor_id INT NOT NULL,
    mentee_id INT NOT NULL,
    rating DECIMAL(2,1) NOT NULL CHECK (rating >= 1.0 AND rating <= 5.0),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_mentor_id (mentor_id),
    INDEX idx_mentee_id (mentee_id),
    INDEX idx_rating (rating),
    INDEX idx_created_at (created_at),
    
    FOREIGN KEY (mentor_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (mentee_id) REFERENCES users(id) ON DELETE CASCADE,
    
    -- Prevent duplicate reviews from same mentee to same mentor
    UNIQUE KEY unique_mentor_mentee (mentor_id, mentee_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;







