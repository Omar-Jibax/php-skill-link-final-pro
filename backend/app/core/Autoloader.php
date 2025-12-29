<?php

/**
 * Simple Autoloader
 * Automatically loads classes when they are needed
 * No Composer required - beginner-friendly solution
 */
class Autoloader
{
    /**
     * Register the autoloader
     * Call this method once at the start of your application
     */
    public static function register()
    {
        spl_autoload_register([self::class, 'loadClass']);
    }

    /**
     * Load a class file
     * Maps: App\Core\Database -> app/core/Database.php
     * 
     * @param string $className The class name to load (e.g., App\Core\Database)
     */
    public static function loadClass($className)
    {
        // Only handle App namespace
        if (strpos($className, 'App\\') !== 0) {
            return;
        }
        
        // Remove App\ prefix
        $relativePath = substr($className, 4);
        
        // Convert namespace to path: Core\Database -> core/Database
        $parts = explode('\\', $relativePath);
        
        // Convert directory parts to lowercase, keep class name as-is
        $pathParts = [];
        foreach ($parts as $index => $part) {
            if ($index < count($parts) - 1) {
                // Directory parts: lowercase
                $pathParts[] = strtolower($part);
            } else {
                // Class name: keep original case
                $pathParts[] = $part;
            }
        }
        
        // Build file path
        $baseDir = __DIR__ . '/../';
        $file = $baseDir . implode(DIRECTORY_SEPARATOR, $pathParts) . '.php';
        
        // Try lowercase path first (for Windows)
        if (file_exists($file)) {
            require_once $file;
            return;
        }
        
        // Try with underscore naming convention (jwt_helper.php for JwtHelper class)
        $pathPartsUnderscore = [];
        foreach ($parts as $index => $part) {
            if ($index < count($parts) - 1) {
                // Directory parts: lowercase
                $pathPartsUnderscore[] = strtolower($part);
            } else {
                // Convert class name to underscore format: JwtHelper -> jwt_helper
                // Insert underscore before uppercase letters (except first)
                $className = preg_replace('/(?<!^)([A-Z])/', '_$1', $part);
                $pathPartsUnderscore[] = strtolower($className);
            }
        }
        $file = $baseDir . implode(DIRECTORY_SEPARATOR, $pathPartsUnderscore) . '.php';
        
        if (file_exists($file)) {
            require_once $file;
            return;
        }
        
        // Try with original case for directories (for case-sensitive systems)
        $pathParts = [];
        foreach ($parts as $index => $part) {
            if ($index < count($parts) - 1) {
                // Try original case for directories (Exceptions, not exceptions)
                $pathParts[] = $part;
            } else {
                // Class name: keep original case
                $pathParts[] = $part;
            }
        }
        $file = $baseDir . implode(DIRECTORY_SEPARATOR, $pathParts) . '.php';
        
        if (file_exists($file)) {
            require_once $file;
        }
    }
}

