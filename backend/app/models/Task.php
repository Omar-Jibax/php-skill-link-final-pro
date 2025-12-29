<?php

namespace App\Models;

use App\Core\Model;

/**
 * Task Model
 * Handles all database operations for the tasks table
 * This table stores task information for projects
 */
class Task extends Model
{
    // Table name in database
    protected $table = 'tasks';
    
    // Primary key column name
    protected $primaryKey = 'id';

    /**
     * Find tasks by project_id
     * 
     * @param int $projectId Project ID
     * @return array List of tasks
     */
    public function findByProjectId($projectId)
    {
        return $this->where('project_id', $projectId);
    }

    /**
     * Find tasks by status
     * 
     * @param string $status Task status (todo, in_progress, done)
     * @return array List of tasks
     */
    public function findByStatus($status)
    {
        return $this->where('status', $status);
    }

    /**
     * Find tasks by priority
     * 
     * @param string $priority Task priority (low, medium, high)
     * @return array List of tasks
     */
    public function findByPriority($priority)
    {
        return $this->where('priority', $priority);
    }

    /**
     * Find tasks by assignee
     * 
     * @param int $userId User ID
     * @return array List of tasks
     */
    public function findByAssignee($userId)
    {
        // This would require a task_assignees pivot table
        // For now, we'll use a simple approach
        $stmt = $this->db->prepare("SELECT * FROM `{$this->table}` WHERE JSON_CONTAINS(assignee_ids, ?)");
        $stmt->execute([json_encode($userId)]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }
}

