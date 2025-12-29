# WebSocket Real-time Notification System Setup Guide

## 🎯 Overview

This system provides real-time notifications using WebSockets (Ratchet) for instant delivery of notifications to connected clients.

## 📋 Prerequisites

- PHP 7.4 or higher
- Composer installed
- Ratchet library (already installed via `composer require cboden/ratchet`)

## 🚀 Quick Start

### 1. Update Database Schema

First, add the `title` column to the notifications table:

```sql
-- Run this SQL in your MySQL database
ALTER TABLE notifications
ADD COLUMN IF NOT EXISTS title VARCHAR(255) NOT NULL DEFAULT '' AFTER user_id;

-- Update existing notifications
UPDATE notifications
SET title = CASE
    WHEN type = 'task_assigned' THEN 'Task Assigned to You'
    WHEN type = 'project_invite' THEN 'Project Invitation'
    WHEN type = 'project_update' THEN 'Project Update'
    WHEN type = 'message' THEN 'New Message'
    ELSE 'Notification'
END
WHERE title = '' OR title IS NULL;
```

Or run the provided SQL file:

```bash
mysql -u root -p skill_link_system < backend/database/notifications_table_update.sql
```

### 2. Start WebSocket Server

Open a terminal and run:

```bash
cd backend
php websocket/run.php
```

You should see:

```
========================================
WebSocket Notification Server
========================================
Starting server on 0.0.0.0:8080
Press Ctrl+C to stop the server
========================================

Notification Server started on port 8080
```

### 3. Start Frontend

In another terminal:

```bash
cd frontend
npm run dev
```

### 4. Test the System

1. Log in as a user (e.g., Ibrahim)
2. Assign a task to another user (e.g., Geelle)
3. Geelle should receive:
   - **Toast notification** instantly (via WebSocket)
   - **Notification in database** (persistent storage)
   - **Notification in notifications page** (when they check)

## 🏗️ Architecture

### Backend Components

1. **WebSocket Server** (`backend/websocket/NotificationServer.php`)

   - Handles WebSocket connections
   - Authenticates users via JWT tokens
   - Delivers notifications to connected clients
   - Processes notification queue

2. **Notification Queue** (`backend/websocket/NotificationQueue.php`)

   - File-based queue for communication between PHP-FPM and WebSocket server
   - Stores notifications temporarily until WebSocket server processes them

3. **WebSocket Client** (`backend/websocket/WebSocketClient.php`)

   - Helper service to send notifications to WebSocket server
   - Used by NotificationService

4. **NotificationService** (Updated)
   - Creates notifications in database
   - Sends notifications via WebSocket for real-time delivery

### Frontend Components

1. **useWebSocket Hook** (`frontend/src/hooks/useWebSocket.js`)

   - Manages WebSocket connection
   - Handles reconnection logic
   - Shows toast notifications
   - Updates notification state

2. **WebSocketProvider** (`frontend/src/components/WebSocketProvider.jsx`)
   - Initializes WebSocket connection when user is authenticated
   - Wraps the application to provide real-time notifications

## 🔒 Security Features

1. **JWT Authentication**: All WebSocket connections require valid JWT tokens
2. **User Isolation**: Users can only receive their own notifications
3. **Connection Validation**: Invalid tokens are rejected immediately
4. **Error Handling**: Graceful error handling prevents crashes

## 📡 Notification Types

The system supports these notification types:

- `task_assigned` - When a task is assigned to a user
- `project_invite` - When invited to a project
- `project_update` - Project-related updates
- `message` - New messages
- `match` - New match found
- `system` - System notifications

## 🔧 Configuration

### Backend Configuration

Edit `backend/app/config/config.php`:

```php
// WebSocket Configuration
define('WS_SERVER_URL', 'http://localhost:8080');
define('WS_SERVER_HOST', 'localhost');
define('WS_SERVER_PORT', 8080);
```

### Frontend Configuration

The WebSocket URL is hardcoded in `frontend/src/hooks/useWebSocket.js`:

```javascript
const wsUrl = `ws://localhost:8080?token=${encodeURIComponent(token)}`;
```

For production, update this to use environment variables.

## 🚀 Production Deployment

### Using Supervisor (Recommended)

Create `backend/websocket/supervisor.conf`:

```ini
[program:websocket-server]
command=php /path/to/backend/websocket/run.php
directory=/path/to/backend
autostart=true
autorestart=true
user=www-data
redirect_stderr=true
stdout_logfile=/path/to/backend/storage/logs/websocket.log
```

Then:

```bash
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl start websocket-server
```

### Using PM2 (Alternative)

```bash
pm2 start backend/websocket/run.php --name websocket-server
pm2 save
pm2 startup
```

### Using systemd (Linux)

Create `/etc/systemd/system/websocket-server.service`:

```ini
[Unit]
Description=WebSocket Notification Server
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/path/to/backend
ExecStart=/usr/bin/php /path/to/backend/websocket/run.php
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Then:

```bash
sudo systemctl enable websocket-server
sudo systemctl start websocket-server
```

## 🔍 Troubleshooting

### WebSocket Not Connecting

1. **Check if server is running:**

   ```bash
   ps aux | grep "websocket/run.php"
   ```

2. **Check port 8080 is available:**

   ```bash
   netstat -an | grep 8080
   ```

3. **Check browser console** for WebSocket connection errors

4. **Verify JWT token** is valid and not expired

### Notifications Not Appearing

1. **Check WebSocket connection status** in browser console
2. **Verify notifications are being created** in database
3. **Check backend logs** (`backend/storage/logs/error-*.log`)
4. **Verify queue file** exists and is writable (`backend/storage/queue/notifications.json`)

### Database Errors

1. **Ensure `title` column exists:**

   ```sql
   DESCRIBE notifications;
   ```

2. **Check table structure matches schema**

## 📊 Monitoring

### Check Connected Clients

The WebSocket server logs connection/disconnection events. Monitor the terminal where the server is running.

### Check Notification Queue

```bash
cat backend/storage/queue/notifications.json
```

### Check Server Logs

```bash
tail -f backend/storage/logs/error-$(date +%Y-%m-%d).log
```

## 🔄 How It Works

1. **User logs in** → Frontend receives JWT token
2. **Frontend connects to WebSocket** → Sends JWT token for authentication
3. **WebSocket server validates token** → Stores connection with user_id
4. **Backend creates notification** → NotificationService creates DB record
5. **NotificationService sends to queue** → WebSocketClient adds to queue
6. **WebSocket server processes queue** → Reads from queue every second
7. **WebSocket server sends to client** → User receives instant notification
8. **Frontend shows toast** → User sees notification immediately
9. **Frontend updates state** → Notification appears in notifications page

## 🎉 Features

✅ **Real-time delivery** - Instant notifications via WebSocket
✅ **Database persistence** - All notifications stored in database
✅ **Read/Unread state** - Track notification status
✅ **Toast alerts** - Beautiful toast notifications
✅ **Notification bell** - UI indicator with unread count
✅ **Auto-reconnect** - Automatic reconnection on disconnect
✅ **JWT authentication** - Secure WebSocket connections
✅ **Multiple notification types** - Support for various event types

## 📝 Notes

- The WebSocket server must be running for real-time notifications to work
- If WebSocket is unavailable, notifications are still saved to database
- Users can view notifications from database even if WebSocket was down
- The queue system ensures notifications aren't lost if WebSocket server restarts
