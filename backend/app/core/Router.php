<?php

namespace App\Core;

use App\Core\Response;

class Router
{
    private $routes = [];
    private $params = [];

    public function __construct()
    {
        $this->loadRoutes();
    }

    /**
     * Load routes from config
     */
    private function loadRoutes()
    {
        $routes = require __DIR__ . '/../config/routes.php';
        $this->routes = $routes;
    }

    /**
     * Dispatch the request to appropriate controller
     */
    public function dispatch()
    {
        // Clean any output that might have been sent
        if (ob_get_level() > 0) {
            ob_clean();
        }

        $method = $_SERVER['REQUEST_METHOD'];
        $uri = $this->getUri();

        $route = $this->findRoute($method, $uri);

        if (!$route) {
            // Clean output before sending error
            if (ob_get_level() > 0) {
                ob_clean();
            }

            // Debug info in development mode
            if (defined('APP_ENV') && APP_ENV === 'development') {
                Response::error('Route not found', 404, [
                    'method' => $method,
                    'uri' => $uri,
                    'request_uri' => $_SERVER['REQUEST_URI'] ?? '',
                    'script_name' => $_SERVER['SCRIPT_NAME'] ?? '',
                    'available_routes' => array_keys($this->routes)
                ]);
            } else {
                Response::notFound('Route not found');
            }
            return;
        }

        list($controller, $action) = explode('@', $route);
        $this->callController($controller, $action);
    }

    /**
     * Get clean URI
     * Removes the base path (e.g., /student_skill_link/backend/public) from the URI
     */
    private function getUri()
    {
        $uri = $_SERVER['REQUEST_URI'];
        $uri = parse_url($uri, PHP_URL_PATH);

        // Get the base path (directory where index.php is located)
        $scriptName = $_SERVER['SCRIPT_NAME']; // e.g., /student_skill_link/backend/public/index.php
        $basePath = dirname($scriptName); // e.g., /student_skill_link/backend/public

        // Remove base path from URI
        if ($basePath !== '/' && strpos($uri, $basePath) === 0) {
            $uri = substr($uri, strlen($basePath));
        }

        // Clean up the URI
        $uri = rtrim($uri, '/') ?: '/';

        return $uri;
    }

    /**
     * Find matching route
     */
    private function findRoute($method, $uri)
    {
        $routeKey = $method . ' ' . $uri;

        // Exact match
        if (isset($this->routes[$routeKey])) {
            return $this->routes[$routeKey];
        }

        // Sort routes by specificity (more specific routes first)
        // Routes with more path segments should be checked first
        $sortedRoutes = $this->routes;
        uksort($sortedRoutes, function ($a, $b) {
            // Count path segments (separated by /)
            $aSegments = substr_count($a, '/');
            $bSegments = substr_count($b, '/');

            // More specific routes (more segments) come first
            if ($aSegments !== $bSegments) {
                return $bSegments - $aSegments;
            }

            // If same number of segments, check if one has parameters
            $aHasParams = strpos($a, '{') !== false;
            $bHasParams = strpos($b, '{') !== false;

            // Routes without parameters come before routes with parameters
            if ($aHasParams !== $bHasParams) {
                return $aHasParams ? 1 : -1;
            }

            return 0;
        });

        // Pattern match with parameters
        foreach ($sortedRoutes as $pattern => $handler) {
            list($routeMethod, $routePath) = explode(' ', $pattern, 2);

            if ($routeMethod !== $method) {
                continue;
            }

            $regex = preg_replace('/\{([^}]+)\}/', '([^/]+)', $routePath);
            $regex = '#^' . $regex . '$#';

            if (preg_match($regex, $uri, $matches)) {
                array_shift($matches);
                $this->params = $matches;
                return $handler;
            }
        }

        return null;
    }

    /**
     * Call controller method
     */
    private function callController($controller, $action)
    {
        $controllerClass = "App\\Controllers\\{$controller}";

        if (!class_exists($controllerClass)) {
            Response::error('Controller not found', 500);
            return;
        }

        $controllerInstance = new $controllerClass();

        if (!method_exists($controllerInstance, $action)) {
            Response::error('Action not found', 500);
            return;
        }

        call_user_func_array([$controllerInstance, $action], $this->params);
    }

    /**
     * Get route parameters
     */
    public function getParams()
    {
        return $this->params;
    }
}
