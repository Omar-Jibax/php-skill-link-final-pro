<?php

namespace App\Helpers;

/**
 * Error Logger Helper
 * Provides simple methods to log errors and debug information
 * Useful for tracking application behavior and debugging
 */
class ErrorLogger
{
    /**
     * Log directory path
     */
    private static $logDir = null;

    /**
     * Get log directory path
     * Creates the directory if it doesn't exist
     * 
     * @return string Log directory path
     */
    private static function getLogDir()
    {
        if (self::$logDir === null) {
            self::$logDir = __DIR__ . '/../../storage/logs';
            
            // Create directory if it doesn't exist
            if (!is_dir(self::$logDir)) {
                mkdir(self::$logDir, 0755, true);
            }
        }
        
        return self::$logDir;
    }

    /**
     * Log an error message
     * 
     * @param string $message Error message to log
     * @param array $context Additional context data (optional)
     */
    public static function error($message, $context = [])
    {
        self::writeLog('ERROR', $message, $context);
    }

    /**
     * Log a warning message
     * 
     * @param string $message Warning message to log
     * @param array $context Additional context data (optional)
     */
    public static function warning($message, $context = [])
    {
        self::writeLog('WARNING', $message, $context);
    }

    /**
     * Log an info message
     * 
     * @param string $message Info message to log
     * @param array $context Additional context data (optional)
     */
    public static function info($message, $context = [])
    {
        self::writeLog('INFO', $message, $context);
    }

    /**
     * Log a debug message
     * Only logs in development mode
     * 
     * @param string $message Debug message to log
     * @param array $context Additional context data (optional)
     */
    public static function debug($message, $context = [])
    {
        // Only log debug messages in development
        if (defined('APP_ENV') && APP_ENV === 'development') {
            self::writeLog('DEBUG', $message, $context);
        }
    }

    /**
     * Write log entry to file
     * 
     * @param string $level Log level (ERROR, WARNING, INFO, DEBUG)
     * @param string $message Log message
     * @param array $context Additional context data
     */
    private static function writeLog($level, $message, $context = [])
    {
        $timestamp = date('Y-m-d H:i:s');
        $logDir = self::getLogDir();
        $logFile = $logDir . '/app-' . date('Y-m-d') . '.log';

        // Format log entry
        $logEntry = "[{$timestamp}] [{$level}] {$message}";
        
        // Add context if provided
        if (!empty($context)) {
            $logEntry .= "\nContext: " . json_encode($context, JSON_PRETTY_PRINT);
        }
        
        $logEntry .= "\n\n";

        // Write to log file
        file_put_contents($logFile, $logEntry, FILE_APPEND);
    }

    /**
     * Clear old log files
     * Removes log files older than specified days
     * 
     * @param int $days Number of days to keep logs (default: 30)
     */
    public static function clearOldLogs($days = 30)
    {
        $logDir = self::getLogDir();
        $files = glob($logDir . '/*.log');
        $cutoffTime = time() - ($days * 24 * 60 * 60);

        foreach ($files as $file) {
            if (filemtime($file) < $cutoffTime) {
                unlink($file);
            }
        }
    }
}





