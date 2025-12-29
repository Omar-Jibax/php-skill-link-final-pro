<?php

namespace App\Services;

class UploadService
{
    /**
     * Upload file
     */
    public function upload($file, $subdirectory = '')
    {
        if (!isset($file['error']) || is_array($file['error'])) {
            throw new \Exception('Invalid file upload');
        }

        if ($file['error'] !== UPLOAD_ERR_OK) {
            throw new \Exception('File upload error');
        }

        // Check file size
        if ($file['size'] > MAX_FILE_SIZE) {
            throw new \Exception('File too large');
        }

        // Check file type
        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mimeType = $finfo->file($file['tmp_name']);

        if (!in_array($mimeType, ALLOWED_FILE_TYPES)) {
            throw new \Exception('Invalid file type');
        }

        // Generate unique filename
        $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
        $filename = uniqid() . '_' . time() . '.' . $extension;
        $uploadPath = UPLOAD_DIR . $subdirectory;

        // Create directory if it doesn't exist
        if (!is_dir($uploadPath)) {
            mkdir($uploadPath, 0755, true);
        }

        $destination = $uploadPath . $filename;

        if (!move_uploaded_file($file['tmp_name'], $destination)) {
            throw new \Exception('Failed to move uploaded file');
        }

        return [
            'filename' => $filename,
            'path' => '/uploads/' . $subdirectory . $filename,
            'size' => $file['size'],
            'type' => $mimeType
        ];
    }

    /**
     * Delete file
     */
    public function delete($filepath)
    {
        $fullPath = UPLOAD_DIR . ltrim($filepath, '/uploads/');
        
        if (file_exists($fullPath)) {
            return unlink($fullPath);
        }

        return false;
    }
}

