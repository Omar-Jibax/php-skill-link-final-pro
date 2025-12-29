<?php

namespace App\Core\Exceptions;

/**
 * Forbidden Exception
 * Thrown when user doesn't have permission to access a resource
 * Use this for 403 errors
 */
class ForbiddenException extends \Exception
{
    /**
     * Constructor
     * 
     * @param string $message Error message (default: 'Forbidden')
     * @param int $code HTTP status code (default: 403)
     */
    public function __construct($message = 'Forbidden', $code = 403)
    {
        parent::__construct($message, $code);
    }
}





