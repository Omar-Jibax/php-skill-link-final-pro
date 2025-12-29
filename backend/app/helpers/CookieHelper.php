<?php

namespace App\Helpers;

/**
 * Cookie Helper
 * 
 * This class provides a simple and secure way to manage HTTP cookies.
 * Cookies are small pieces of data stored in the user's browser.
 * 
 * For beginners: Cookies allow the server to store information on the client's browser.
 * This is useful for authentication tokens that need to persist across browser sessions.
 */
class CookieHelper
{
    /**
     * Default cookie settings for security
     * These can be overridden when setting cookies
     */
    private static $defaultOptions = [
        'expires' => 0, // Session cookie (expires when browser closes)
        'path' => '/', // Available across entire site
        'domain' => '', // Current domain
        'secure' => false, // Set to true in production with HTTPS
        'httponly' => true, // Prevent JavaScript access (security)
        'samesite' => 'Lax' // CSRF protection
    ];

    /**
     * Set a cookie with secure defaults
     * 
     * Example: CookieHelper::set('auth_token', 'abc123', 3600);
     * 
     * @param string $name Cookie name
     * @param string $value Cookie value
     * @param int $expiresInSeconds How long until cookie expires (0 = session cookie)
     * @param array $options Additional cookie options to override defaults
     * @return bool True if cookie was set successfully
     */
    public static function set($name, $value, $expiresInSeconds = 0, $options = [])
    {
        // Merge user options with defaults
        $cookieOptions = array_merge(self::$defaultOptions, $options);
        
        // Calculate expiration time
        $expires = $expiresInSeconds > 0 ? time() + $expiresInSeconds : 0;
        
        // Build cookie options array for setcookie (PHP 7.3+)
        // For older PHP versions, we'll use the traditional method
        if (PHP_VERSION_ID >= 70300) {
            // PHP 7.3+ supports options array with SameSite
            $cookieParams = [
                'expires' => $expires,
                'path' => $cookieOptions['path'],
                'domain' => $cookieOptions['domain'],
                'secure' => $cookieOptions['secure'],
                'httponly' => $cookieOptions['httponly'],
                'samesite' => $cookieOptions['samesite']
            ];
            
            return setcookie($name, $value, $cookieParams);
        } else {
            // For older PHP versions, set cookie without SameSite
            // SameSite can be set via session.cookie_samesite in php.ini
            return setcookie(
                $name,
                $value,
                $expires,
                $cookieOptions['path'],
                $cookieOptions['domain'],
                $cookieOptions['secure'],
                $cookieOptions['httponly']
            );
        }
    }

    /**
     * Get a cookie value
     * 
     * Example: $token = CookieHelper::get('auth_token');
     * 
     * @param string $name Cookie name
     * @param mixed $default Default value if cookie doesn't exist
     * @return mixed Cookie value or default
     */
    public static function get($name, $default = null)
    {
        return $_COOKIE[$name] ?? $default;
    }

    /**
     * Check if a cookie exists
     * 
     * @param string $name Cookie name
     * @return bool True if cookie exists
     */
    public static function has($name)
    {
        return isset($_COOKIE[$name]);
    }

    /**
     * Delete a cookie
     * 
     * This sets the cookie with an expiration time in the past,
     * which tells the browser to remove it.
     * 
     * @param string $name Cookie name
     * @param array $options Cookie options (path, domain, etc.)
     * @return bool True if cookie was deleted
     */
    public static function delete($name, $options = [])
    {
        // Merge with defaults
        $cookieOptions = array_merge(self::$defaultOptions, $options);
        
        // Build cookie options array for setcookie (PHP 7.3+)
        if (PHP_VERSION_ID >= 70300) {
            $cookieParams = [
                'expires' => time() - 3600, // 1 hour ago
                'path' => $cookieOptions['path'],
                'domain' => $cookieOptions['domain'],
                'secure' => $cookieOptions['secure'],
                'httponly' => $cookieOptions['httponly'],
                'samesite' => $cookieOptions['samesite']
            ];
            
            return setcookie($name, '', $cookieParams);
        } else {
            // For older PHP versions
            return setcookie(
                $name,
                '',
                time() - 3600, // 1 hour ago
                $cookieOptions['path'],
                $cookieOptions['domain'],
                $cookieOptions['secure'],
                $cookieOptions['httponly']
            );
        }
    }

    /**
     * Set a secure authentication cookie
     * 
     * This is a convenience method specifically for authentication tokens.
     * It uses enhanced security settings.
     * 
     * @param string $name Cookie name (e.g., 'auth_token')
     * @param string $value Cookie value (the token)
     * @param int $expiresInSeconds How long until cookie expires
     * @return bool True if cookie was set
     */
    public static function setAuthCookie($name, $value, $expiresInSeconds = 3600)
    {
        return self::set($name, $value, $expiresInSeconds, [
            'httponly' => true, // Prevent JavaScript access
            'secure' => false, // Set to true in production with HTTPS
            'samesite' => 'Lax' // CSRF protection
        ]);
    }

    /**
     * Get all cookies
     * 
     * @return array All cookies
     */
    public static function all()
    {
        return $_COOKIE ?? [];
    }
}

