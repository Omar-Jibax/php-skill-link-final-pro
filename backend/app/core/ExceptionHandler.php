<?php

namespace App\Core;

use App\Core\Response;

/**
 * Global Exception Handler
 * Catches and handles all exceptions and errors in the application
 * Provides consistent error responses and logging
 */
class ExceptionHandler
{
    /**
     * Register exception and error handlers
     * Call this method in index.php to activate global error handling
     */
    public static function register()
    {
        // Set exception handler - catches all uncaught exceptions
        set_exception_handler([self::class, 'handleException']);
        
        // Set error handler - catches PHP errors, warnings, notices
        set_error_handler([self::class, 'handleError']);
        
        // Set shutdown handler - catches fatal errors
        register_shutdown_function([self::class, 'handleShutdown']);
    }

    /**
     * Handle uncaught exceptions
     * This method is called automatically when an exception is thrown and not caught
     * 
     * @param \Throwable $exception The exception that was thrown
     */
    public static function handleException($exception)
    {
        // Clear any output that might have been sent
        if (ob_get_level() > 0) {
            ob_clean();
        }

        // Log the exception
        self::logError($exception);

        // Get error details
        $message = $exception->getMessage();
        $exceptionCode = $exception->getCode();
        
        // Convert exception code to HTTP status code
        // PDOException returns SQLSTATE strings (e.g., '42522'), not HTTP codes
        // Custom exceptions return HTTP status codes as integers
        $code = 500; // Default to 500 (Internal Server Error)
        
        if ($exceptionCode) {
            // If it's already an integer and a valid HTTP status code (100-599)
            if (is_int($exceptionCode) && $exceptionCode >= 100 && $exceptionCode <= 599) {
                $code = $exceptionCode;
            } 
            // If it's a numeric string, try to convert it
            elseif (is_numeric($exceptionCode)) {
                $numericCode = (int)$exceptionCode;
                if ($numericCode >= 100 && $numericCode <= 599) {
                    $code = $numericCode;
                }
            }
            // For PDOException and other exceptions with non-HTTP codes, use default 500
        }
        
        // Map specific exception types to HTTP status codes
        if ($exception instanceof \App\Core\Exceptions\ValidationException) {
            // Use the exception's code if it's a valid HTTP status code, otherwise default to 422
            $exceptionCode = $exception->getCode();
            if ($exceptionCode >= 100 && $exceptionCode <= 599) {
                $code = $exceptionCode;
            } else {
                $code = 422; // Unprocessable Entity (default)
            }
        } elseif ($exception instanceof \App\Core\Exceptions\NotFoundException) {
            $code = 404; // Not Found
        } elseif ($exception instanceof \App\Core\Exceptions\UnauthorizedException) {
            $code = 401; // Unauthorized
        } elseif ($exception instanceof \App\Core\Exceptions\ForbiddenException) {
            $code = 403; // Forbidden
        } elseif ($exception instanceof \PDOException) {
            $code = 500; // Database errors are always 500
        }
        
        $file = $exception->getFile();
        $line = $exception->getLine();
        $trace = $exception->getTraceAsString();

        // Prepare error response
        $errorData = [
            'success' => false,
            'message' => $message,
            'code' => $code
        ];

        // Handle ValidationException - include validation errors
        if ($exception instanceof \App\Core\Exceptions\ValidationException) {
            $errors = $exception->getErrors();
            if (!empty($errors)) {
                $errorData['errors'] = $errors;
            }
        }

        // Debug information is only logged to file, not included in response
        // This keeps API responses clean and secure

        // Send error response (ensure $code is an integer)
        http_response_code((int)$code);
        header('Content-Type: application/json');
        echo json_encode($errorData, JSON_PRETTY_PRINT);
        exit;
    }

    /**
     * Handle PHP errors (warnings, notices, etc.)
     * Converts PHP errors into exceptions so they can be handled consistently
     * 
     * @param int $severity Error severity level
     * @param string $message Error message
     * @param string $file File where error occurred
     * @param int $line Line number where error occurred
     * @return bool True to prevent default error handler
     */
    public static function handleError($severity, $message, $file, $line)
    {
        // Don't handle errors that are suppressed with @
        if (!(error_reporting() & $severity)) {
            return false;
        }

        // Convert error to exception
        throw new \ErrorException($message, 0, $severity, $file, $line);
    }

    /**
     * Handle fatal errors
     * Catches errors that occur during script shutdown (like parse errors)
     */
    public static function handleShutdown()
    {
        $error = error_get_last();
        
        if ($error !== null && in_array($error['type'], [E_ERROR, E_CORE_ERROR, E_COMPILE_ERROR, E_PARSE])) {
            // Create exception from fatal error
            $exception = new \ErrorException(
                $error['message'],
                0,
                $error['type'],
                $error['file'],
                $error['line']
            );
            
            self::handleException($exception);
        }
    }

    /**
     * Log error to file
     * Saves error information to a log file for debugging
     * 
     * @param \Throwable $exception The exception to log
     */
    private static function logError($exception)
    {
        // Create logs directory if it doesn't exist
        $logDir = __DIR__ . '/../../storage/logs';
        if (!is_dir($logDir)) {
            mkdir($logDir, 0755, true);
        }

        // Prepare log entry
        $timestamp = date('Y-m-d H:i:s');
        $message = $exception->getMessage();
        $file = $exception->getFile();
        $line = $exception->getLine();
        $trace = $exception->getTraceAsString();
        $type = get_class($exception);

        // Format log entry
        $logEntry = sprintf(
            "[%s] %s: %s in %s on line %d\nStack Trace:\n%s\n\n",
            $timestamp,
            $type,
            $message,
            $file,
            $line,
            $trace
        );

        // Write to log file (one file per day)
        $logFile = $logDir . '/error-' . date('Y-m-d') . '.log';
        file_put_contents($logFile, $logEntry, FILE_APPEND);
    }

    /**
     * Format stack trace for better readability
     * Makes the error trace easier to read in JSON responses
     * 
     * @param string $trace Raw stack trace
     * @return array Formatted trace array
     */
    private static function formatTrace($trace)
    {
        $lines = explode("\n", $trace);
        $formatted = [];
        
        foreach ($lines as $line) {
            if (trim($line)) {
                $formatted[] = trim($line);
            }
        }
        
        return $formatted;
    }
}

