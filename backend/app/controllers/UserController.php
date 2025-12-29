<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\UserService;
use App\Services\AuthService;
use App\Services\UploadService;

/**
 * User Controller
 * Handles HTTP requests related to users
 * Includes JWT authentication for protected operations
 */
class UserController extends Controller
{
    private $userService;
    private $authService;

    /**
     * Constructor - Initialize the User and Auth services
     */
    public function __construct()
    {
        $this->userService = new UserService();
        $this->authService = new AuthService();
    }


    /**
     * Get all users
     * GET /api/users
     * Note: Exceptions are automatically handled by ExceptionHandler
     */
    public function index()
    {
        $users = $this->userService->getAll();
        Response::success('Users retrieved successfully', $users);
    }

    /**
     * Get a single user by ID
     * GET /api/users/{id}
     * Note: If user not found, NotFoundException will be thrown and handled automatically
     * 
     * @param int $id User ID
     */
    public function show($id)
    {
        $user = $this->userService->getById($id);
        Response::success('User retrieved successfully', $user);
    }

    /**
     * Create a new user
     * POST /api/users
     * Request body: { "full_name": "...", "email": "...", "password": "...", ... }
     * Note: ValidationException will be thrown and handled automatically if validation fails
     */
    public function create()
    {
        // Get data from request body
        $data = $this->getRequestData();
        
        // Create user using service
        // If validation fails, ValidationException will be thrown and handled by ExceptionHandler
        $user = $this->userService->create($data);
        
        // Return success response with created user
        Response::success('User created successfully', $user, 201);
    }

    /**
     * Update an existing user
     * PUT /api/users/{id}
     * Requires: JWT token in Authorization header
     * Request body: { "full_name": "...", "email": "...", ... }
     * Note: Exceptions are automatically handled by ExceptionHandler
     * 
     * @param int $id User ID
     */
    public function update($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Get data from request body
        $data = $this->getRequestData();
        
        // Update user using service
        // Exceptions will be automatically caught and handled
        $user = $this->userService->update($id, $data, $currentUserId);
        
        // Return success response with updated user
        Response::success('User updated successfully', $user);
    }

    /**
     * Delete a user (soft delete)
     * DELETE /api/users/{id}
     * Requires: JWT token in Authorization header (Admin only)
     * Note: UnauthorizedException will be thrown if user is not admin
     * 
     * @param int $id User ID
     */
    public function delete($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Delete user using service
        // If user not found or unauthorized, exceptions will be thrown and handled automatically
        $this->userService->delete($id, $currentUserId);
        
        // Return success response
        Response::success('User deleted successfully');
    }

    /**
     * Upload profile photo
     * POST /api/users/{id}/photo
     * Requires: JWT token in Authorization header
     * Request: multipart/form-data with 'photo' field
     * 
     * @param int $id User ID
     */
    public function uploadPhoto($id)
    {
        // Get current user ID from JWT token
        $currentUserId = $this->getCurrentUserId();
        
        // Check authorization - users can only upload their own photo
        if ($currentUserId != $id) {
            Response::error('Unauthorized: You can only upload your own profile photo', 403);
            return;
        }

        // Get uploaded file
        $files = $this->getFiles();
        
        if (!isset($files['photo'])) {
            Response::error('No photo file provided', 400);
            return;
        }

        $file = $files['photo'];

        // Validate file
        if ($file['error'] !== UPLOAD_ERR_OK) {
            Response::error('File upload error', 400);
            return;
        }

        // Check file type (only images)
        $allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mimeType = $finfo->file($file['tmp_name']);
        
        if (!in_array($mimeType, $allowedTypes)) {
            Response::error('Invalid file type. Only JPEG, PNG, GIF, and WebP images are allowed', 400);
            return;
        }

        // Check file size (max 5MB)
        $maxSize = 5 * 1024 * 1024; // 5MB
        if ($file['size'] > $maxSize) {
            Response::error('File too large. Maximum size is 5MB', 400);
            return;
        }

        try {
            // Upload file
            $uploadService = new UploadService();
            $uploadResult = $uploadService->upload($file, 'profiles/');
            
            // Get full URL for the uploaded file
            // The upload path is relative to public directory: /uploads/profiles/filename.jpg
            $path = $uploadResult['path']; // Already has leading slash: /uploads/profiles/filename.jpg
            
            // Get the base URL - detect the full path from the request
            // SCRIPT_NAME is like: /student_skill_link/backend/public/index.php
            // We need the public directory path: /student_skill_link/backend/public
            $scriptName = $_SERVER['SCRIPT_NAME'] ?? '/index.php';
            $publicPath = dirname($scriptName);
            
            // Normalize: remove trailing slashes and ensure leading slash
            $publicPath = rtrim($publicPath, '/');
            if ($publicPath === '.' || $publicPath === '') {
                $publicPath = '';
            } else {
                $publicPath = '/' . ltrim($publicPath, '/');
            }
            
            // Construct full URL: http://localhost/student_skill_link/backend/public/uploads/profiles/filename.jpg
            $baseUrl = rtrim(APP_URL, '/');
            $photoUrl = $baseUrl . $publicPath . $path;
            
            // Log for debugging
            error_log("Photo URL constructed: $photoUrl (from SCRIPT_NAME: $scriptName, publicPath: $publicPath, path: $path)");
            
            // Update user profile_photo
            $user = $this->userService->update($id, [
                'profile_photo' => $photoUrl,
                'profile_picture_url' => $photoUrl
            ], $currentUserId);
            
            // Return success response with updated user
            Response::success('Profile photo uploaded successfully', [
                'profile_photo' => $photoUrl,
                'profile_picture_url' => $photoUrl,
                'user' => $user
            ]);
        } catch (\Exception $e) {
            Response::error('Failed to upload photo: ' . $e->getMessage(), 500);
        }
    }
}

