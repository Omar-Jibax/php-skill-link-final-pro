<?php

namespace App\Core\Exceptions;

/**
 * Database Exception
 * Thrown when database operations fail
 * Use this for database-related errors (500 status code)
 */
class DatabaseException extends \Exception
{
    /**
     * Constructor
     * 
     * @param string $message Error message
     * @param int $code HTTP status code (default: 500)
     */
    public function __construct($message = 'Database error occurred', $code = 500)
    {
        parent::__construct($message, $code);
    }
}





