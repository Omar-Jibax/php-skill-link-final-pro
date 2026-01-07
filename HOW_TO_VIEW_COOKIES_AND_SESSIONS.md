# How to View Cookies and Sessions

This guide explains multiple ways to view and inspect cookies and sessions in your application.

## Method 1: Using Browser Developer Tools (Easiest)

### View Cookies in Browser

1. **Open Developer Tools**
   - Press `F12` or `Ctrl+Shift+I` (Windows/Linux)
   - Press `Cmd+Option+I` (Mac)
   - Or right-click → "Inspect"

2. **Navigate to Application/Storage Tab**
   - **Chrome/Edge**: Click "Application" tab → "Cookies" in left sidebar
   - **Firefox**: Click "Storage" tab → "Cookies"
   - **Safari**: Click "Storage" tab → "Cookies"

3. **View Cookie Details**
   - You'll see all cookies for the current domain
   - Look for `auth_token` cookie (if set)
   - Check cookie properties:
     - **Name**: Cookie name
     - **Value**: Cookie value (JWT token)
     - **Domain**: Which domain the cookie belongs to
     - **Path**: Cookie path (usually `/`)
     - **Expires**: When the cookie expires
     - **HttpOnly**: Whether JavaScript can access it (security)
     - **Secure**: Whether it requires HTTPS
     - **SameSite**: CSRF protection setting

### View Cookies via Console

You can also check cookies in the browser console:

```javascript
// View all cookies
document.cookie

// Check if auth_token exists (if not HttpOnly)
document.cookie.includes('auth_token')
```

**Note**: HttpOnly cookies (like our `auth_token`) cannot be accessed via JavaScript for security reasons. You'll need to use the Application/Storage tab or the debug API.

## Method 2: Using Debug API Endpoints

We've created special debug endpoints to view session and cookie data.

### View Session Data

```bash
GET http://localhost/student_skill_link/backend/public/api/debug/session
```

**Response includes:**
- Session ID
- All session data (user_id, user_email, last_activity, etc.)
- Session configuration
- Session file path

### View Cookie Data

```bash
GET http://localhost/student_skill_link/backend/public/api/debug/cookies
```

**Response includes:**
- All cookies received by server
- Auth cookie status
- Cookie count

### View Authentication Status

```bash
GET http://localhost/student_skill_link/backend/public/api/debug/auth
```

**Response includes:**
- Token status (header and cookie)
- Session user data
- Current authenticated user
- Authentication status

### View All Debug Information

```bash
GET http://localhost/student_skill_link/backend/public/api/debug/all
```

**Response includes:**
- Session data
- Cookie data
- Authentication status
- Server information

### Using in Browser

1. **Open browser console** (F12)
2. **Make a fetch request:**

```javascript
// View session
fetch('http://localhost/student_skill_link/backend/public/api/debug/session', {
  credentials: 'include' // Important: include cookies
})
  .then(r => r.json())
  .then(data => console.log('Session:', data));

// View cookies
fetch('http://localhost/student_skill_link/backend/public/api/debug/cookies', {
  credentials: 'include'
})
  .then(r => r.json())
  .then(data => console.log('Cookies:', data));

// View auth status
fetch('http://localhost/student_skill_link/backend/public/api/debug/auth', {
  credentials: 'include'
})
  .then(r => r.json())
  .then(data => console.log('Auth:', data));

// View all
fetch('http://localhost/student_skill_link/backend/public/api/debug/all', {
  credentials: 'include'
})
  .then(r => r.json())
  .then(data => console.log('All Debug Info:', data));
```

### Using Postman or Similar Tools

1. Set request method to `GET`
2. Enter URL: `http://localhost/student_skill_link/backend/public/api/debug/session`
3. In Headers, add:
   - `Authorization: Bearer YOUR_TOKEN` (if you have one)
4. Make sure cookies are enabled in Postman settings
5. Send request

## Method 3: View PHP Session Files Directly

PHP stores session data in files on the server. You can view them directly.

### Find Session Save Path

1. **Check via Debug API:**
   ```bash
   GET /api/debug/session
   ```
   Look for `session_save_path` in the response.

2. **Or check PHP configuration:**
   ```php
   echo session_save_path();
   ```

### Default Locations

- **Windows (XAMPP)**: Usually `C:\xampp\tmp\` or `C:\Windows\Temp\`
- **Linux**: Usually `/var/lib/php/sessions/` or `/tmp/`
- **Mac**: Usually `/var/tmp/` or `/tmp/`

### View Session Files

1. Navigate to the session save path
2. Look for files named `sess_` followed by the session ID
3. Open the file in a text editor
4. Session data is stored in serialized format

**Example session file name:**
```
sess_abc123def456ghi789
```

**Example session file content:**
```
user_id|i:5;user_email|s:15:"user@example.com";last_activity|i:1234567890;
```

### Get Your Session ID

1. Use debug API: `GET /api/debug/session`
2. Look for `session_id` in response
3. Search for file: `sess_YOUR_SESSION_ID`

## Method 4: Using Browser Network Tab

1. **Open Developer Tools** (F12)
2. **Go to Network tab**
3. **Make a request** (login, or any API call)
4. **Click on the request**
5. **View Headers**:
   - **Request Headers**: See if `Authorization: Bearer TOKEN` is sent
   - **Response Headers**: See `Set-Cookie` headers (when cookies are set)
   - **Cookies tab**: View all cookies sent/received

## Method 5: Programmatic Access (For Developers)

### In PHP (Backend)

```php
// View session data
use App\Helpers\SessionHelper;

$sessionData = SessionHelper::all();
print_r($sessionData);

// View specific session value
$userId = SessionHelper::get('user_id');
echo "User ID: " . $userId;

// View session ID
$sessionId = SessionHelper::getId();
echo "Session ID: " . $sessionId;
```

```php
// View cookies
use App\Helpers\CookieHelper;

$allCookies = CookieHelper::all();
print_r($allCookies);

// View specific cookie
$authToken = CookieHelper::get('auth_token');
echo "Auth Token: " . $authToken;
```

### In JavaScript (Frontend)

```javascript
// View localStorage (where JWT token is stored)
console.log('Token:', localStorage.getItem('auth_token'));

// View all localStorage
console.log('All localStorage:', { ...localStorage });

// Check authentication status
import { getAuthToken, isAuthenticated } from '@/lib/auth';
console.log('Token:', getAuthToken());
console.log('Is Authenticated:', isAuthenticated());
```

## Understanding the Data

### Session Data Structure

When logged in, your session typically contains:

```php
[
    'user_id' => 5,
    'user_email' => 'user@example.com',
    'last_activity' => 1234567890,
    'accessed_projects' => [
        // Recently accessed projects
    ]
]
```

### Cookie Data Structure

- **auth_token**: JWT token for authentication
- **PHPSESSID**: PHP session ID (if using default PHP sessions)

### Authentication Flow

1. **Login**: 
   - JWT token generated
   - Token stored in:
     - localStorage (frontend)
     - Cookie (backend sets it)
     - Session (backend stores user data)

2. **Subsequent Requests**:
   - Frontend sends token in `Authorization` header
   - Browser automatically sends cookie
   - Backend checks both token and session

## Troubleshooting

### Cookies Not Showing

1. **Check CORS**: Ensure `credentials: 'include'` is set in fetch requests
2. **Check Domain**: Cookies are domain-specific
3. **Check HttpOnly**: HttpOnly cookies won't show in `document.cookie`
4. **Check Expiration**: Cookies may have expired

### Sessions Not Persisting

1. **Check File Permissions**: PHP needs write access to session directory
2. **Check Session Path**: Verify `session_save_path()` is correct
3. **Check Session Start**: Ensure `SessionHelper::start()` is called
4. **Check Expiration**: Sessions expire after inactivity

### Debug Endpoints Not Working

1. **Check Routes**: Ensure debug routes are added to `routes.php`
2. **Check Authentication**: Some endpoints may require authentication
3. **Check CORS**: Ensure CORS is properly configured
4. **Check PHP Errors**: Look at server error logs

## Security Warning

⚠️ **IMPORTANT**: The debug endpoints should be **disabled in production**!

To disable debug endpoints:

1. Remove or comment out debug routes in `routes.php`
2. Or add authentication check in `DebugController`
3. Or restrict access by IP address

Example to protect debug endpoints:

```php
// In DebugController constructor
public function __construct()
{
    // Only allow in development
    if (APP_ENV !== 'development') {
        Response::forbidden('Debug endpoints disabled in production');
        exit;
    }
}
```

## Quick Reference

| What to View | Method | Endpoint/Command |
|-------------|--------|------------------|
| Session Data | Debug API | `GET /api/debug/session` |
| Cookie Data | Debug API | `GET /api/debug/cookies` |
| Auth Status | Debug API | `GET /api/debug/auth` |
| All Debug Info | Debug API | `GET /api/debug/all` |
| Browser Cookies | DevTools | Application/Storage → Cookies |
| Session Files | File System | Check `session_save_path()` |
| Network Cookies | DevTools | Network → Request → Cookies tab |
| localStorage | Console | `localStorage.getItem('auth_token')` |

## Example: Complete Debug Workflow

1. **Login to your application**
2. **Open browser console** (F12)
3. **Run debug commands:**

```javascript
// Check localStorage token
console.log('localStorage token:', localStorage.getItem('auth_token'));

// Check session via API
fetch('http://localhost/student_skill_link/backend/public/api/debug/session', {
  credentials: 'include'
})
  .then(r => r.json())
  .then(data => {
    console.log('Session Data:', data);
    console.log('Session ID:', data.data.session_config.session_id);
    console.log('User ID in Session:', data.data.session_data.user_id);
  });

// Check cookies via API
fetch('http://localhost/student_skill_link/backend/public/api/debug/cookies', {
  credentials: 'include'
})
  .then(r => r.json())
  .then(data => {
    console.log('Cookie Data:', data);
    console.log('Auth Cookie Exists:', data.data.auth_cookie_exists);
  });

// Check auth status
fetch('http://localhost/student_skill_link/backend/public/api/debug/auth', {
  credentials: 'include'
})
  .then(r => r.json())
  .then(data => {
    console.log('Auth Status:', data);
    console.log('Is Authenticated:', data.data.is_authenticated);
    console.log('Current User:', data.data.current_user);
  });
```

4. **Check browser cookies**:
   - DevTools → Application → Cookies
   - Look for `auth_token` cookie

5. **Check session files** (if needed):
   - Get session ID from debug API
   - Navigate to session save path
   - Open `sess_SESSION_ID` file

This gives you a complete view of your authentication state!








