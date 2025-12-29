<?php

namespace App\Core\Exceptions;

/**
 * Validation Exception
 * Thrown when data validation fails
 * Use this for validation errors (422 status code)
 */
class ValidationException extends \Exception
{
    protected $errors;

    /**
     * Constructor
     * 
     * @param string $message Error message
     * @param array $errors Array of validation errors (optional)
     * @param int $code HTTP status code (default: 422)
     */
    public function __construct($message = 'Validation failed', $errors = [], $code = 422)
    {
        parent::__construct($message, $code);
        $this->errors = $errors;
    }

    /**
     * Get validation errors
     * 
     * @return array Array of validation errors
     */
    public function getErrors()
    {
        return $this->errors;
    }
}





