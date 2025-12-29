<?php

namespace App\Models;

use App\Core\Model;

/**
 * UserMatch Model
 * Handles all database operations for the matches table
 * This table stores match scores between users based on skills, interests, or projects
 * Note: Class renamed from "Match" to "UserMatch" to avoid PHP 8.0+ reserved keyword conflict
 */
class UserMatch extends Model
{
    // Table name in database
    protected $table = 'matches';
    
    // Primary key column name
    protected $primaryKey = 'id';

    /**
     * Find match by user_id, matched_user_id, and match_type
     * 
     * @param int $userId User ID
     * @param int $matchedUserId Matched user ID
     * @param string $matchType Match type (skill, interest, project)
     * @return array|null Returns match data or null if not found
     */
    public function findByUserAndMatchedUserAndType($userId, $matchedUserId, $matchType)
    {
        $stmt = $this->db->prepare("SELECT * FROM `{$this->table}` WHERE user_id = ? AND matched_user_id = ? AND `match_type` = ?");
        $stmt->execute([$userId, $matchedUserId, $matchType]);
        $result = $stmt->fetch(\PDO::FETCH_ASSOC);
        return $result ?: null;
    }

    /**
     * Find all matches by user_id
     * 
     * @param int $userId User ID
     * @return array List of matches
     */
    public function findByUserId($userId)
    {
        $stmt = $this->db->prepare("SELECT * FROM `{$this->table}` WHERE user_id = ?");
        $stmt->execute([$userId]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    /**
     * Find all matches by matched_user_id
     * 
     * @param int $matchedUserId Matched user ID
     * @return array List of matches
     */
    public function findByMatchedUserId($matchedUserId)
    {
        $stmt = $this->db->prepare("SELECT * FROM `{$this->table}` WHERE matched_user_id = ?");
        $stmt->execute([$matchedUserId]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    /**
     * Find matches by match_type
     * 
     * @param string $matchType Match type (skill, interest, project)
     * @return array List of matches
     */
    public function findByMatchType($matchType)
    {
        $stmt = $this->db->prepare("SELECT * FROM `{$this->table}` WHERE `match_type` = ?");
        $stmt->execute([$matchType]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    /**
     * Find matches by user_id and match_type
     * 
     * @param int $userId User ID
     * @param string $matchType Match type
     * @return array List of matches
     */
    public function findByUserIdAndType($userId, $matchType, $minScore = 10)
    {
        // Only return matches with score >= minimum threshold (default 10%)
        // This filters out very weak matches that aren't meaningful
        $stmt = $this->db->prepare("SELECT * FROM `{$this->table}` WHERE user_id = ? AND `match_type` = ? AND score >= ? ORDER BY score DESC");
        $stmt->execute([$userId, $matchType, $minScore]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    /**
     * Override all() to escape table name
     */
    public function all()
    {
        $stmt = $this->db->query("SELECT * FROM `{$this->table}`");
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    /**
     * Override find() to escape table name and primary key
     */
    public function find($id)
    {
        $stmt = $this->db->prepare("SELECT * FROM `{$this->table}` WHERE `{$this->primaryKey}` = ?");
        $stmt->execute([$id]);
        return $stmt->fetch(\PDO::FETCH_ASSOC);
    }

    /**
     * Override create() to escape table name and all column names
     */
    public function create($data)
    {
        $fields = array_keys($data);
        $values = array_values($data);
        $placeholders = str_repeat('?,', count($values) - 1) . '?';
        
        // Escape all field names with backticks to avoid reserved keyword conflicts
        $escapedFields = array_map(function($field) {
            return '`' . $field . '`';
        }, $fields);
        
        $sql = "INSERT INTO `{$this->table}` (" . implode(', ', $escapedFields) . ") VALUES ({$placeholders})";
        $stmt = $this->db->prepare($sql);
        $stmt->execute($values);
        
        return $this->find($this->db->lastInsertId());
    }

    /**
     * Override update() to escape table name and all column names
     */
    public function update($id, $data)
    {
        $fields = array_keys($data);
        $values = array_values($data);
        
        // Escape all field names with backticks to avoid reserved keyword conflicts
        $escapedFields = array_map(function($field) {
            return '`' . $field . '`';
        }, $fields);
        
        $set = implode(' = ?, ', $escapedFields) . ' = ?';
        
        $sql = "UPDATE `{$this->table}` SET {$set} WHERE `{$this->primaryKey}` = ?";
        $stmt = $this->db->prepare($sql);
        $stmt->execute(array_merge($values, [$id]));
        
        return $this->find($id);
    }

    /**
     * Override delete() to escape table name and primary key
     */
    public function delete($id)
    {
        $stmt = $this->db->prepare("DELETE FROM `{$this->table}` WHERE `{$this->primaryKey}` = ?");
        return $stmt->execute([$id]);
    }
}




