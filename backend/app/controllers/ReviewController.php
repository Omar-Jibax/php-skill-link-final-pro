<?php

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Response;
use App\Services\ReviewService;
use App\Services\AuthService;

/**
 * Review Controller
 * Handles HTTP requests related to reviews
 * Receives requests, calls service methods, and returns responses
 */
class ReviewController extends Controller
{
    private $reviewService;
    private $authService;

    /**
     * Constructor - Initialize the Review and Auth services
     */
    public function __construct()
    {
        $this->reviewService = new ReviewService();
        $this->authService = new AuthService();
    }

    /**
     * Get all reviews
     * GET /api/reviews
     */
    public function index()
    {
        $reviews = $this->reviewService->getAll();
        Response::success('Reviews retrieved successfully', $reviews);
    }

    /**
     * Get a single review by ID
     * GET /api/reviews/{id}
     * 
     * @param int $id Review ID
     */
    public function show($id)
    {
        $review = $this->reviewService->getById($id);
        Response::success('Review retrieved successfully', $review);
    }

    /**
     * Get all reviews for a mentor
     * GET /api/reviews/mentor/{mentorId}
     * 
     * @param int $mentorId Mentor ID
     */
    public function getByMentor($mentorId)
    {
        $reviews = $this->reviewService->getByMentorId($mentorId);
        Response::success('Reviews retrieved successfully', $reviews);
    }

    /**
     * Get all reviews by a mentee
     * GET /api/reviews/mentee/{menteeId}
     * 
     * @param int $menteeId Mentee ID
     */
    public function getByMentee($menteeId)
    {
        $reviews = $this->reviewService->getByMenteeId($menteeId);
        Response::success('Reviews retrieved successfully', $reviews);
    }

    /**
     * Create a new review
     * POST /api/reviews
     * Requires: JWT token in Authorization header
     * Request body: { "mentor_id": 1, "mentee_id": 2, "rating": 4.5, "comment": "Great mentor!" }
     */
    public function create()
    {
        $currentUser = $this->getCurrentUser();
        $data = $this->getRequestData();
        
        $review = $this->reviewService->create($data, $currentUser['id'] ?? null);
        Response::success('Review created successfully', $review, 201);
    }

    /**
     * Update a review
     * PUT /api/reviews/{id}
     * Requires: JWT token in Authorization header
     * Request body: { "rating": 5.0, "comment": "Updated comment" }
     * 
     * @param int $id Review ID
     */
    public function update($id)
    {
        $currentUser = $this->getCurrentUser();
        $data = $this->getRequestData();
        
        $review = $this->reviewService->update($id, $data, $currentUser['id'] ?? null);
        Response::success('Review updated successfully', $review);
    }

    /**
     * Delete a review
     * DELETE /api/reviews/{id}
     * Requires: JWT token in Authorization header
     * 
     * @param int $id Review ID
     */
    public function delete($id)
    {
        $currentUser = $this->getCurrentUser();
        
        $this->reviewService->delete($id, $currentUser['id'] ?? null);
        Response::success('Review deleted successfully', null);
    }

    /**
     * Get average rating for a mentor
     * GET /api/reviews/mentor/{mentorId}/average-rating
     * 
     * @param int $mentorId Mentor ID
     */
    public function getAverageRating($mentorId)
    {
        $averageRating = $this->reviewService->getAverageRating($mentorId);
        Response::success('Average rating retrieved successfully', ['average_rating' => $averageRating]);
    }

    /**
     * Get review count for a mentor
     * GET /api/reviews/mentor/{mentorId}/count
     * 
     * @param int $mentorId Mentor ID
     */
    public function getReviewCount($mentorId)
    {
        $count = $this->reviewService->getReviewCount($mentorId);
        Response::success('Review count retrieved successfully', ['count' => $count]);
    }
}

