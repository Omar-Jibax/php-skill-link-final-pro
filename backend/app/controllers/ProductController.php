<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Models\Product;
use App\Services\ProductService;

class ProductController extends Controller
{
    private $productModel;
    private $productService;

    public function __construct()
    {
        $this->productModel = new Product();
        $this->productService = new ProductService();
    }

    /**
     * Get all products
     */
    public function index()
    {
        $products = $this->productModel->all();
        Response::success('Products retrieved successfully', $products);
    }

    /**
     * Get product by ID
     */
    public function show($id)
    {
        $product = $this->productModel->find($id);
        
        if (!$product) {
            Response::notFound('Product not found');
            return;
        }
        
        Response::success('Product retrieved successfully', $product);
    }

    /**
     * Create new product
     */
    public function create()
    {
        $data = $this->getRequestData();
        
        try {
            $product = $this->productService->create($data);
            Response::success('Product created successfully', $product, 201);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    /**
     * Update product
     */
    public function update($id)
    {
        $data = $this->getRequestData();
        
        try {
            $product = $this->productService->update($id, $data);
            Response::success('Product updated successfully', $product);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    /**
     * Delete product
     */
    public function delete($id)
    {
        $this->productModel->delete($id);
        Response::success('Product deleted successfully');
    }
}

