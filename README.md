# Student Skill Link

## Group Information

**Class:** CA226  
**Group:** GROUP A

### Group Members

- **C1220093** – Omar Mohamed Ibrahim
- **C1220023** – Mohamed ahmed nuur
- **C1221246** – Zahra Ali mohamed
- **C1220008** – Abdikani Ahmed Abdullahi

### GitHub Repository

🔗 **Repository Link:** [https://github.com/Omar-Jibax/php-skill-link-final-pro](https://github.com/Omar-Jibax/php-skill-link-final-pro)

---

A comprehensive platform connecting students with mentors and collaborators for skill development, mentorship, and project collaboration.

## 🚀 Features

- **User Management**: Student, Mentor, and Admin roles with role-based access control
- **Skill Matching**: Intelligent matching system to connect students with mentors based on skills
- **Mentorship System**: Request mentorship, schedule sessions, and manage mentorship relationships
- **Project Collaboration**: Create projects, invite team members, manage tasks, and track progress
- **Real-time Notifications**: WebSocket-based notification system for instant updates
- **Skills Progress Tracking**: Monitor and track skill development progress
- **Reviews & Ratings**: Mentees can review and rate their mentors

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **PHP** >= 7.4 (with extensions: pdo, pdo_mysql, json, mbstring, openssl)
- **Composer** (PHP dependency manager)
- **Node.js** >= 16.x and **npm** >= 8.x
- **MySQL** >= 5.7 or **MariaDB** >= 10.3
- **XAMPP** (or similar local server environment) - Optional but recommended
- **Git**

## 🛠️ Installation

### 1. Clone the Repository

```bash
git clone https://github.com/Omar-Jibax/php-skill-link-final-pro.git
cd php-skill-link-final-pro
```

### 2. Backend Setup

#### Step 1: Install PHP Dependencies

```bash
cd backend
composer install
```

#### Step 2: Configure Database

1. Create a MySQL database:

   ```sql
   CREATE DATABASE student_skill_link CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

2. Copy the configuration file:

   ```bash
   cp app/config/config.example.php app/config/config.php
   ```

3. Edit `app/config/config.php` and update the following:
   ```php
   define('DB_HOST', 'localhost');
   define('DB_NAME', 'student_skill_link');
   define('DB_USER', 'your_database_user');
   define('DB_PASS', 'your_database_password');
   define('JWT_SECRET', 'your-secret-key-change-in-production'); // Change this!
   ```

#### Step 3: Import Database Schema

Import the database tables. The SQL files are located in `backend/database/`. You'll need to run them in this order:

1. **Core Tables** (you may need to create these first if they don't exist):

   - `users` table
   - `roles` table
   - `skills` table
   - `user_skills` table
   - `connections` table
   - `projects` table
   - `project_members` table
   - `tasks` table

2. **Additional Tables**:

   ```bash
   # Run these SQL files in your MySQL client or phpMyAdmin:
   - platform_settings_table.sql
   - sessions_table.sql
   - reviews_table.sql
   - tasks_table.sql
   - notifications_schema_update_mysql.sql
   - project_members_table_complete.sql
   - add_skill_capacity_to_connections.sql
   ```

   **Note**: If you encounter errors about existing tables, you can use the `ALTER`-only versions:

   - `add_skill_capacity_alter_only.sql`
   - `notifications_table_update.sql`

#### Step 4: Set Up File Permissions

Ensure the following directories are writable:

```bash
# On Linux/Mac:
chmod -R 755 backend/storage
chmod -R 755 backend/public/uploads

# On Windows (using XAMPP):
# Right-click folders > Properties > Security > Edit permissions
```

#### Step 5: Configure Web Server

**For XAMPP (Windows):**

- Place the project in `C:\xampp\htdocs\student_skill_link`
- Access backend API at: `http://localhost/student_skill_link/backend/public`

**For Apache (Linux/Mac):**

- Create a virtual host pointing to `backend/public` directory
- Or use the built-in PHP server for development:
  ```bash
  cd backend/public
  php -S localhost:8000
  ```

### 3. Frontend Setup

#### Step 1: Install Dependencies

```bash
cd frontend
npm install
```

#### Step 2: Configure Environment Variables

1. Create a `.env` file in the `frontend` directory:

   ```bash
   # Copy the template file
   cp env.template .env
   # Or create manually and copy the content from env.template
   ```

2. Edit `.env` and update the API URL:

   ```env
   VITE_API_URL=http://localhost/student_skill_link/backend/public
   ```

   **Note**: Adjust the URL based on your backend setup:

   - XAMPP: `http://localhost/student_skill_link/backend/public`
   - PHP built-in server: `http://localhost:8000`
   - Custom virtual host: `http://your-domain.com/api`

#### Step 3: Start Development Server

```bash
npm run dev
```

The frontend will be available at `http://localhost:5173` (or the port shown in terminal).

### 4. WebSocket Server Setup (Optional - for Real-time Notifications)

The WebSocket server enables real-time notifications. To start it:

**Windows:**

```bash
cd backend/websocket
start.bat
```

**Linux/Mac:**

```bash
cd backend/websocket
chmod +x start.sh
./start.sh
```

Or run directly:

```bash
cd backend
php websocket/run.php
```

The WebSocket server will run on `localhost:8080` by default.

## 🗂️ Project Structure

```
student_skill_link/
├── backend/
│   ├── app/
│   │   ├── config/          # Configuration files
│   │   ├── controllers/      # API controllers
│   │   ├── core/            # Core framework classes
│   │   ├── helpers/         # Helper functions
│   │   ├── middleware/      # Authentication & authorization
│   │   ├── models/          # Database models
│   │   ├── repository/      # Data access layer
│   │   └── services/        # Business logic
│   ├── database/            # SQL migration files
│   ├── public/              # Public entry point
│   ├── storage/             # Logs and cache
│   ├── websocket/           # WebSocket server
│   └── composer.json        # PHP dependencies
│
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── context/         # React contexts
│   │   ├── hooks/           # Custom hooks
│   │   ├── lib/             # Utilities and API client
│   │   ├── pages/           # Page components
│   │   ├── router/          # Routing configuration
│   │   └── services/        # API services
│   ├── public/              # Static assets
│   └── package.json         # Node dependencies
│
└── README.md
```

## 🔧 Configuration

### Backend Configuration

Edit `backend/app/config/config.php`:

- **Database**: Update `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`
- **JWT Secret**: Change `JWT_SECRET` to a secure random string
- **App URL**: Update `APP_URL` for production
- **WebSocket**: Configure `WS_SERVER_URL`, `WS_SERVER_HOST`, `WS_SERVER_PORT`

### Frontend Configuration

Edit `frontend/.env`:

- **API URL**: Set `VITE_API_URL` to match your backend URL

## 🧪 Testing

### Backend API Testing

You can test the API using:

- **Postman**: Import the collection from `backend/USERSKILL_API_POSTMAN_GUIDE.md`
- **cURL**: Make requests to `http://localhost/student_skill_link/backend/public/api/...`

### Frontend Testing

```bash
cd frontend
npm run dev
```

Visit `http://localhost:5173` and test the application.

## 📝 Database Migrations

When updating the database schema, run the SQL files in `backend/database/` in order. Check the file names for migration order.

## 🚀 Deployment

### Production Checklist

1. **Backend**:

   - Set `APP_ENV` to `'production'` in `config.php`
   - Change `JWT_SECRET` to a strong random string
   - Update database credentials
   - Set proper file permissions
   - Enable HTTPS
   - Configure CORS for production domain

2. **Frontend**:

   - Build for production: `npm run build`
   - Update `VITE_API_URL` to production API URL
   - Deploy `dist/` folder to web server

3. **WebSocket**:
   - Run WebSocket server as a service (use PM2, Supervisor, or systemd)
   - Configure firewall for port 8080

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:

- Check the documentation files in the root directory
- Review `HOW_TO_GRANT_PERMISSIONS.md`
- Review `SESSION_COOKIE_MANAGEMENT.md`
- Review `NOTIFICATION_SYSTEM_IMPLEMENTATION.md`

## 👥 Team Setup

When cloning this project for the first time, follow these steps:

1. **Clone the repository**
2. **Backend Setup**:
   - Run `composer install` in `backend/` directory
   - Copy `config.example.php` to `config.php` and configure
   - Import database schema files
3. **Frontend Setup**:
   - Run `npm install` in `frontend/` directory
   - Copy `.env.example` to `.env` and configure
4. **Start Services**:
   - Start your web server (XAMPP/Apache)
   - Start frontend dev server: `npm run dev` (in frontend/)
   - Start WebSocket server: `php websocket/run.php` (in backend/)

## 📚 Additional Documentation

- `HOW_TO_GRANT_PERMISSIONS.md` - Guide for managing project permissions
- `SESSION_COOKIE_MANAGEMENT.md` - Session and cookie configuration
- `NOTIFICATION_SYSTEM_IMPLEMENTATION.md` - Real-time notifications setup
- `SKILLS_PROGRESS_DATA_SPECIFICATION.md` - Skills tracking specification
- `WEBSOCKET_SETUP.md` - WebSocket server configuration

---

**Happy Coding! 🎉**
