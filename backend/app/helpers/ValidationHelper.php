<?php

namespace App\Helpers;

use App\Core\Database;
use App\Core\Exceptions\ValidationException;

class ValidationHelper
{
    /**
     * Validate data against rules
     */
    public static function validate($data, $rules)
    {
        $errors = [];

        foreach ($rules as $field => $ruleString) {
            $rulesArray = explode('|', $ruleString);

            foreach ($rulesArray as $rule) {
                $ruleParts = explode(':', $rule);
                $ruleName = $ruleParts[0];
                $ruleValue = $ruleParts[1] ?? null;

                $value = $data[$field] ?? null;

                switch ($ruleName) {
                    case 'required':
                        if (empty($value)) {
                            $errors[$field][] = ucfirst($field) . ' is required';
                        }
                        break;

                    case 'email':
                        if (!empty($value) && !filter_var($value, FILTER_VALIDATE_EMAIL)) {
                            $errors[$field][] = ucfirst($field) . ' must be a valid email';
                        }
                        break;

                    case 'min':
                        if (!empty($value) && strlen($value) < (int)$ruleValue) {
                            $errors[$field][] = ucfirst($field) . ' must be at least ' . $ruleValue . ' characters';
                        }
                        break;

                    case 'max':
                        if (!empty($value) && strlen($value) > (int)$ruleValue) {
                            $errors[$field][] = ucfirst($field) . ' must not exceed ' . $ruleValue . ' characters';
                        }
                        break;

                    case 'numeric':
                        if (!empty($value) && !is_numeric($value)) {
                            $errors[$field][] = ucfirst($field) . ' must be numeric';
                        }
                        break;

                    case 'unique':
                        if (!empty($value)) {
                            list($table, $column) = explode(',', $ruleValue);
                            $db = Database::getInstance();
                            $stmt = $db->prepare("SELECT COUNT(*) FROM {$table} WHERE {$column} = ?");
                            $stmt->execute([$value]);
                            
                            if ($stmt->fetchColumn() > 0) {
                                $errors[$field][] = ucfirst($field) . ' already exists';
                            }
                        }
                        break;
                }
            }
        }

        return $errors;
    }

    /**
     * Validate that required fields are present and not empty
     * 
     * @param array $data Data to validate
     * @param array $requiredFields Array of required field names
     * @throws ValidationException If any required fields are missing
     */
    public static function validateRequired($data, $requiredFields)
    {
        $errors = [];

        foreach ($requiredFields as $field) {
            if (!isset($data[$field]) || $data[$field] === '' || $data[$field] === null) {
                $errors[$field][] = ucfirst($field) . ' is required';
            }
        }

        if (!empty($errors)) {
            throw new ValidationException('Validation failed', $errors);
        }
    }
}
























