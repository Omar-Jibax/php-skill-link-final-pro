<?php

namespace App\Core;

use App\Core\Database;

class Model
{
    protected $db;
    protected $table;
    protected $primaryKey = 'id';

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    /**
     * Get table name
     * 
     * @return string Table name
     */
    public function getTable()
    {
        return $this->table;
    }

    /**
     * Find all records
     */
    public function all()
    {
        $stmt = $this->db->query("SELECT * FROM {$this->table}");
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    /**
     * Find record by ID
     */
    public function find($id)
    {
        $stmt = $this->db->prepare("SELECT * FROM {$this->table} WHERE {$this->primaryKey} = ?");
        $stmt->execute([$id]);
        return $stmt->fetch(\PDO::FETCH_ASSOC);
    }

    /**
     * Create new record
     */
    public function create($data)
    {
        $fields = array_keys($data);
        $values = array_values($data);
        $placeholders = str_repeat('?,', count($values) - 1) . '?';
        
        // Escape table name and field names with backticks to avoid reserved keyword conflicts
        $escapedTable = '`' . $this->table . '`';
        $escapedFields = array_map(function($field) {
            return '`' . $field . '`';
        }, $fields);
        
        $sql = "INSERT INTO {$escapedTable} (" . implode(', ', $escapedFields) . ") VALUES ({$placeholders})";
        $stmt = $this->db->prepare($sql);
        $stmt->execute($values);
        
        return $this->find($this->db->lastInsertId());
    }

    /**
     * Update record
     */
    public function update($id, $data)
    {
        $fields = array_keys($data);
        $values = array_values($data);
        $set = implode(' = ?, ', $fields) . ' = ?';
        
        $sql = "UPDATE {$this->table} SET {$set} WHERE {$this->primaryKey} = ?";
        $stmt = $this->db->prepare($sql);
        $stmt->execute(array_merge($values, [$id]));
        
        return $this->find($id);
    }

    /**
     * Delete record
     */
    public function delete($id)
    {
        $stmt = $this->db->prepare("DELETE FROM {$this->table} WHERE {$this->primaryKey} = ?");
        return $stmt->execute([$id]);
    }

    /**
     * Find by condition
     */
    public function where($column, $value)
    {
        $stmt = $this->db->prepare("SELECT * FROM {$this->table} WHERE {$column} = ?");
        $stmt->execute([$value]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }
}

