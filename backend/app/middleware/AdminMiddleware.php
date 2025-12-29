<?php

namespace App\Middleware;

use App\Middleware\AuthMiddleware;
use App\Core\Response;
use App\Repository\UserRepository;

class AdminMiddleware
{
    private $authMiddleware;
    private $userRepository;

    public function __construct()
    {
        $this->authMiddleware = new AuthMiddleware();
        $this->userRepository = new UserRepository();
    }

    /**
     * Handle admin authentication
     * Checks if user has admin role (role_level = 1)
     */
    public function handle()
    {
        $payload = $this->authMiddleware->handle();
        
        if (!$payload) {
            return false;
        }

        // Get user with role attached
        $user = $this->userRepository->getById($payload['user_id']);
        
        if (!$user) {
            Response::forbidden('User not found');
            return false;
        }

        // Attach role data to user
        $user = $this->userRepository->attachRole($user);

        // Check if user has admin role (role_level = 1)
        $isAdmin = false;
        if (isset($user['role']) && is_array($user['role'])) {
            $roleLevel = $user['role']['role_level'] ?? null;
            $isAdmin = ($roleLevel === 1);
        } elseif (isset($user['role_id'])) {
            // Fallback: check role_id directly if role object not attached
            // Admin role_id is typically 1, but we should check role_level
            $role = $this->userRepository->getRoleById($user['role_id']);
            if ($role && isset($role['role_level']) && $role['role_level'] === 1) {
                $isAdmin = true;
            }
        }

        if (!$isAdmin) {
            Response::forbidden('Admin access required');
            return false;
        }

        return $payload;
    }
}

