# Quick Setup Guide

This is a quick reference guide for setting up the project. For detailed instructions, see [README.md](README.md).

## 🚀 Quick Start

### Prerequisites

- PHP >= 7.4
- Composer
- Node.js >= 16.x
- MySQL >= 5.7
- XAMPP (recommended for Windows)

### Step 1: Clone and Install Dependencies

```bash
# Clone the repository
git clone <repository-url>
cd student_skill_link

# Backend dependencies
cd backend
composer install

# Frontend dependencies
cd ../frontend
npm install
```

### Step 2: Database Setup

1. Create database:

   ```sql
   CREATE DATABASE student_skill_link CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

2. Configure backend:

   ```bash
   cd backend
   cp app/config/config.example.php app/config/config.php
   # Edit config.php with your database credentials
   ```

3. Import database schema files from `backend/database/` directory

### Step 3: Frontend Configuration

```bash
cd frontend
# Create .env file
cp .env.example .env
# Edit .env and set VITE_API_URL to your backend URL
```

### Step 4: Start Services

**Terminal 1 - Backend (if using PHP built-in server):**

```bash
cd backend/public
php -S localhost:8000
```

**Terminal 2 - Frontend:**

```bash
cd frontend
npm run dev
```

**Terminal 3 - WebSocket Server (optional):**

```bash
cd backend
php websocket/run.php
```

### Step 5: Access Application

- Frontend: http://localhost:5173
- Backend API: http://localhost/student_skill_link/backend/public (XAMPP) or http://localhost:8000 (PHP server)

## 📝 Important Files to Configure

1. **Backend**: `backend/app/config/config.php`

   - Database credentials
   - JWT secret key
   - App URL

2. **Frontend**: `frontend/.env`
   - `VITE_API_URL` - Backend API URL

## 🔧 Common Issues

### Port Already in Use

- Change the port in `vite.config.js` or use a different port for PHP server

### Database Connection Error

- Check database credentials in `config.php`
- Ensure MySQL service is running
- Verify database exists

### CORS Errors

- Check `backend/public/index.php` for allowed origins
- Ensure frontend URL matches allowed origins

### WebSocket Not Working

- Ensure WebSocket server is running on port 8080
- Check firewall settings
- Verify `WS_SERVER_URL` in config.php

## 📚 Need More Help?

See the full [README.md](README.md) for detailed documentation.



