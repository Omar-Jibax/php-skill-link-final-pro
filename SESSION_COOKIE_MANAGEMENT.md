# Session and Cookie Management Implementation

This document explains the session and cookie management system implemented in the Student Skill Link application.

## Overview

The application now uses a **multi-layered authentication approach** that combines:
1. **JWT Tokens** - For API authentication (stored in localStorage)
2. **PHP Sessions** - For server-side state management
3. **HTTP Cookies** - For secure token storage (HttpOnly cookies)

This approach provides enhanced security and better user experience while maintaining compatibility with existing code.

## Architecture

### Backend Components

#### 1. SessionHelper (`backend/app/helpers/SessionHelper.php`)

A simple, secure wrapper for PHP session management.

**Key Features:**
- Automatic session initialization
- Secure session configuration (HttpOnly, SameSite)
- Session regeneration for security
- Clear, beginner-friendly API

**Usage Example:**
```php
// Set a value
SessionHelper::set('user_id', 123);

// Get a value
$userId = SessionHelper::get('user_id');

// Check if key exists
if (SessionHelper::has('user_id')) {
    // Do something
}

// Clear all session data
SessionHelper::clear();
```

#### 2. CookieHelper (`backend/app/helpers/CookieHelper.php`)

A secure cookie management utility with sensible defaults.

**Key Features:**
- Secure cookie defaults (HttpOnly, SameSite)
- Easy-to-use API
- Special method for authentication cookies

**Usage Example:**
```php
// Set a cookie
CookieHelper::set('preference', 'dark_mode', 3600);

// Set authentication cookie (with enhanced security)
CookieHelper::setAuthCookie('auth_token', $token, 3600);

// Get a cookie
$value = CookieHelper::get('preference');

// Delete a cookie
CookieHelper::delete('preference');
```

#### 3. Updated AuthService (`backend/app/services/AuthService.php`)

Enhanced authentication service that integrates sessions and cookies.

**Key Changes:**
- Creates server-side sessions on login/register
- Stores user data in session
- Supports authentication via token, cookie, or session
- Tracks last activity

**Authentication Flow:**
1. User logs in → JWT token generated
2. Server-side session created
3. Secure cookie set with token
4. Token also returned to frontend (for localStorage)

#### 4. Updated AuthController (`backend/app/controllers/AuthController.php`)

Controller now sets secure cookies on authentication.

**Key Changes:**
- Sets authentication cookie on login
- Sets authentication cookie on register
- Clears session and cookie on logout

#### 5. Updated AuthMiddleware (`backend/app/middleware/AuthMiddleware.php`)

Middleware now checks multiple authentication methods.

**Authentication Priority:**
1. JWT token from Authorization header
2. JWT token from cookie
3. Server-side session

#### 6. Updated Controller Base Class (`backend/app/core/Controller.php`)

Base controller now includes helper methods for sessions and cookies.

**New Methods:**
- `getCurrentUser()` - Get authenticated user
- `getCurrentUserId()` - Get authenticated user ID
- `isAuthenticated()` - Check authentication status
- `getSession()`, `setSession()`, `hasSession()`, `removeSession()` - Session helpers

#### 7. Project Access Tracking (`backend/app/services/ProjectService.php`)

Tracks which projects users access during their session.

**Features:**
- Records project access with timestamps
- Limits to last 50 accessed projects (prevents session bloat)
- Can be used for analytics and security

### Frontend Components

#### 1. Updated auth.js (`frontend/src/lib/auth.js`)

Enhanced to work with both localStorage and cookies.

**Key Features:**
- Still uses localStorage for API requests
- Aware of cookie-based authentication
- Clear documentation for beginners

#### 2. Updated api.js (`frontend/src/lib/api.js`)

API client now includes credentials for cookie support.

**Key Change:**
- Added `credentials: 'include'` to all requests
- This ensures cookies are sent with cross-origin requests

#### 3. Updated AuthContext (`frontend/src/context/AuthContext.jsx`)

Enhanced authentication context with better cookie support.

**Key Features:**
- Works with both token and cookie authentication
- Automatically stores token if received from server
- Handles authentication failures gracefully

## Security Features

### Session Security

1. **HttpOnly Cookies** - Prevents JavaScript access to session cookies
2. **SameSite Protection** - CSRF protection
3. **Session Regeneration** - Prevents session fixation attacks
4. **Secure Configuration** - Proper session settings

### Cookie Security

1. **HttpOnly Flag** - Prevents XSS attacks
2. **SameSite=Lax** - CSRF protection
3. **Secure Flag** - Should be enabled in production with HTTPS
4. **Automatic Expiration** - Matches JWT token expiration

### Authentication Security

1. **Multiple Authentication Methods** - Token, cookie, or session
2. **Session Validation** - Verifies session matches token
3. **Automatic Cleanup** - Clears invalid sessions
4. **Activity Tracking** - Monitors user activity

## Usage Examples

### Backend: Checking Authentication

```php
// In a controller
class MyController extends Controller
{
    public function myMethod()
    {
        // Get current user
        $user = $this->getCurrentUser();
        
        // Get user ID
        $userId = $this->getCurrentUserId();
        
        // Check if authenticated
        if ($this->isAuthenticated()) {
            // User is logged in
        }
        
        // Use session
        $this->setSession('key', 'value');
        $value = $this->getSession('key');
    }
}
```

### Backend: Project Access Tracking

```php
// Project access is automatically tracked when getting a project
$project = $projectService->getById($projectId, $userId);

// Get recently accessed projects
$recentProjects = $projectService->getRecentlyAccessedProjects($userId);
```

### Frontend: Authentication

```javascript
// Login (handles both token and cookie)
const { login } = useAuth();
await login(email, password);

// Check authentication
const { user, isAuthenticated } = useAuth();
if (user) {
    // User is logged in
}

// Logout (clears both token and cookie)
const { logout } = useAuth();
logout();
```

## Configuration

### Session Configuration

Session settings are configured in `SessionHelper::start()`:

```php
ini_set('session.cookie_httponly', 1);      // Prevent JS access
ini_set('session.cookie_secure', 0);         // Set to 1 in production
ini_set('session.use_only_cookies', 1);     // Only use cookies
ini_set('session.cookie_samesite', 'Lax');  // CSRF protection
```

### Cookie Configuration

Cookie settings are in `CookieHelper::$defaultOptions`:

```php
private static $defaultOptions = [
    'expires' => 0,        // Session cookie
    'path' => '/',         // Available site-wide
    'domain' => '',        // Current domain
    'secure' => false,     // Set to true in production
    'httponly' => true,    // Prevent JS access
    'samesite' => 'Lax'    // CSRF protection
];
```

### JWT Configuration

JWT settings are in `backend/app/config/config.php`:

```php
define('JWT_SECRET', 'your-secret-key-change-in-production');
define('JWT_ALGORITHM', 'HS256');
define('JWT_EXPIRATION', 3600); // 1 hour
```

## Best Practices

### For Beginners

1. **Always use helper methods** - Don't access `$_SESSION` or `$_COOKIE` directly
2. **Check authentication** - Use `isAuthenticated()` before protected operations
3. **Clear on logout** - Always call logout to clear sessions and cookies
4. **Use session for temporary data** - Use cookies for persistent preferences

### Security

1. **Enable HTTPS in production** - Set `secure` flag to true
2. **Change JWT secret** - Use a strong, random secret in production
3. **Monitor session activity** - Use activity tracking for security
4. **Regular token rotation** - Consider implementing token refresh

### Performance

1. **Limit session data** - Don't store large objects in sessions
2. **Clean old sessions** - Implement session cleanup for inactive users
3. **Use appropriate expiration** - Balance security and user experience

## Troubleshooting

### Cookies Not Being Set

1. Check CORS configuration - Ensure `Access-Control-Allow-Credentials: true`
2. Check cookie domain - Ensure it matches your frontend domain
3. Check HTTPS - Secure cookies require HTTPS in production

### Sessions Not Persisting

1. Check session storage - Ensure PHP has write access to session directory
2. Check session configuration - Verify session settings in php.ini
3. Check session start - Ensure `SessionHelper::start()` is called early

### Authentication Failing

1. Check token expiration - Tokens expire after 1 hour by default
2. Check session validity - Sessions may expire on server restart
3. Check cookie settings - Verify cookie configuration matches frontend

## Migration Notes

### Existing Code Compatibility

- **JWT tokens still work** - Existing code using tokens continues to work
- **Backward compatible** - Old authentication methods still supported
- **Gradual migration** - Can migrate to new methods gradually

### Breaking Changes

- None! All changes are backward compatible.

## Future Enhancements

Potential improvements for the future:

1. **Token Refresh** - Implement refresh tokens for longer sessions
2. **Remember Me** - Add "remember me" functionality with longer cookie expiration
3. **Session Sharing** - Share sessions across subdomains
4. **Activity Monitoring** - Enhanced activity tracking and analytics
5. **Security Alerts** - Notify users of suspicious activity

## Summary

The session and cookie management system provides:

✅ **Enhanced Security** - Multiple authentication layers
✅ **Better UX** - Seamless authentication experience
✅ **Beginner Friendly** - Clear, well-documented code
✅ **Maintainable** - Clean structure and best practices
✅ **Flexible** - Supports multiple authentication methods
✅ **Secure** - Implements security best practices

The implementation follows a step-by-step approach that's easy to understand and maintain, making it perfect for learning while still being production-ready.








