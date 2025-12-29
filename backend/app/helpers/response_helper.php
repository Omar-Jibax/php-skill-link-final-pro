<?php

namespace App\Helpers;

class ResponseHelper
{
    /**
     * Format paginated response
     */
    public static function paginate($data, $page, $perPage, $total)
    {
        return [
            'data' => $data,
            'pagination' => [
                'current_page' => $page,
                'per_page' => $perPage,
                'total' => $total,
                'total_pages' => ceil($total / $perPage)
            ]
        ];
    }

    /**
     * Format success message
     */
    public static function success($message, $data = null)
    {
        return [
            'success' => true,
            'message' => $message,
            'data' => $data
        ];
    }

    /**
     * Format error message
     */
    public static function error($message, $errors = null)
    {
        return [
            'success' => false,
            'message' => $message,
            'errors' => $errors
        ];
    }
}

