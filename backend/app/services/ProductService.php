<?php

namespace App\Services;

use App\Models\Product;
use App\Helpers\ValidationHelper;

class ProductService
{
    private $productModel;

    public function __construct()
    {
        $this->productModel = new Product();
    }

    /**
     * Create product
     */
    public function create($data)
    {
        $errors = ValidationHelper::validate($data, [
            'name' => 'required|min:3',
            'description' => 'required',
            'price' => 'required|numeric|min:0'
        ]);

        if (!empty($errors)) {
            throw new \Exception('Validation failed');
        }

        $data['created_at'] = date('Y-m-d H:i:s');
        return $this->productModel->create($data);
    }

    /**
     * Update product
     */
    public function update($id, $data)
    {
        $errors = ValidationHelper::validate($data, [
            'name' => 'min:3',
            'price' => 'numeric|min:0'
        ]);

        if (!empty($errors)) {
            throw new \Exception('Validation failed');
        }

        $data['updated_at'] = date('Y-m-d H:i:s');
        return $this->productModel->update($id, $data);
    }
}

