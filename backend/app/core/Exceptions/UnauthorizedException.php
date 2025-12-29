<?php

namespace App\Core\Exceptions;

/**
 * Unauthorized Exception
 * Thrown when user is not authenticated
 * Use this for 401 errors
 */
class UnauthorizedException extends \Exception
{
    /**
     * Constructor
     * 
     * @param string $message Error message (default: 'Unauthorized')
     * @param int $code HTTP status code (default: 401)
     */
    public function __construct($message = 'Unauthorized', $code = 401)
    {
        parent::__construct($message, $code);
    }
}





