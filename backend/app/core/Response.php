<?php

namespace App\Core;

use App\Core\Exceptions\ValidationException;
use App\Core\Exceptions\NotFoundException;
use App\Core\Exceptions\UnauthorizedException;
use App\Core\Exceptions\ForbiddenException;

class Response
{
    /**
     * Send JSON response
     */
    public static function json($data, $statusCode = 200)
    {
        // Clean any output that might have been sent (prevents HTML errors from breaking JSON)
        if (ob_get_level() > 0) {
            ob_clean();
        }
        
        http_response_code($statusCode);
        header('Content-Type: application/json');
        echo json_encode($data, JSON_PRETTY_PRINT);
        exit;
    }

    /**
     * Send success response
     */
    public static function success($message, $data = null, $statusCode = 200)
    {
        self::json([
            'success' => true,
            'message' => $message,
            'data' => $data
        ], $statusCode);
    }

    /**
     * Send error response
     */
    public static function error($message, $statusCode = 400, $errors = null)
    {
        self::json([
            'success' => false,
            'message' => $message,
            'errors' => $errors
        ], $statusCode);
    }

    /**
     * Send not found response
     */
    public static function notFound($message = 'Resource not found')
    {
        self::error($message, 404);
    }

    /**
     * Send unauthorized response
     */
    public static function unauthorized($message = 'Unauthorized')
    {
        self::error($message, 401);
    }

    /**
     * Send forbidden response
     */
    public static function forbidden($message = 'Forbidden')
    {
        self::error($message, 403);
    }

    /**
     * Send validation error response
     */
    public static function validationError($errors, $message = 'Validation failed')
    {
        self::error($message, 422, $errors);
    }

    /**
     * Handle exception and send appropriate response
     * This method automatically determines the response based on exception type
     * 
     * @param \Exception $exception The exception to handle
     */
    public static function handleException($exception)
    {
        // Handle custom exceptions
        if ($exception instanceof ValidationException) {
            self::validationError($exception->getErrors(), $exception->getMessage());
        } elseif ($exception instanceof NotFoundException) {
            self::notFound($exception->getMessage());
        } elseif ($exception instanceof UnauthorizedException) {
            self::unauthorized($exception->getMessage());
        } elseif ($exception instanceof ForbiddenException) {
            self::forbidden($exception->getMessage());
        } else {
            // Handle generic exceptions
            $code = $exception->getCode() ?: 500;
            self::error($exception->getMessage(), $code);
        }
    }
}
