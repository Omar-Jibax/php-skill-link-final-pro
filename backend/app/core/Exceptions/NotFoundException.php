<?php

namespace App\Core\Exceptions;

/**
 * Not Found Exception
 * Thrown when a requested resource is not found
 * Use this for 404 errors
 */
class NotFoundException extends \Exception
{
    /**
     * Constructor
     * 
     * @param string $message Error message (default: 'Resource not found')
     * @param int $code HTTP status code (default: 404)
     */
    public function __construct($message = 'Resource not found', $code = 404)
    {
        parent::__construct($message, $code);
    }
}





