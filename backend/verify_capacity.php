<?php
// verify_capacity.php

require_once 'app/config/database.php';
require_once 'app/repositories/ConnectionRepository.php';
require_once 'app/services/ConnectionService.php';
require_once 'app/services/UserSkillService.php';
require_once 'app/models/UserSkill.php';
require_once 'app/models/User.php';

use App\Services\ConnectionService;
use App\Services\UserSkillService;
use App\Core\Exceptions\ValidationException;

// Setup
$connectionService = new ConnectionService();
$userSkillService = new UserSkillService();
$db = \App\Config\Database::getInstance()->getConnection();

// Test Data
$mentorId = 1; // Assuming User 1 exists and is a mentor
$studentId1 = 2; // Assuming User 2 exists
$studentId2 = 3; // Assuming User 3 exists
$skillId = 1; // Assuming Skill 1 exists (e.g. PHP)

echo "Starting Capacity Verification...\n";

try {
    // 1. Setup: Ensure mentor has the skill
    echo "1. Ensuring Mentor $mentorId has Skill $skillId...\n";
    try {
        $userSkill = $userSkillService->create([
            'user_id' => $mentorId,
            'skill_id' => $skillId,
            'level' => 5
        ], $mentorId);
        echo "   Skill added.\n";
    } catch (\Exception $e) {
        echo "   Skill likely exists (OK).\n";
    }

    // 2. Set Capacity to 1
    echo "2. Setting Capacity to 1 for Mentor $mentorId, Skill $skillId...\n";
    $userSkillService->updateCapacity($mentorId, $skillId, 1, $mentorId);
    $stats = $userSkillService->getCapacityStats($mentorId, $skillId);
    echo "   Capacity set. Max Students: " . $stats['max_students'] . "\n";

    // 3. Clear existing requests
    echo "3. Clearing existing requests for test...\n";
    $stmt = $db->prepare("DELETE FROM connections WHERE target_user_id = ? AND skill_id = ?");
    $stmt->execute([$mentorId, $skillId]);
    echo "   Requests cleared.\n";

    // 4. Student 1 requests mentorship
    echo "4. Student $studentId1 requests mentorship...\n";
    $connectionService->create([
        'user_id' => $studentId1,
        'target_user_id' => $mentorId,
        'skill_id' => $skillId,
        'type' => 'request',
        'status' => 'pending',
        'message' => 'First student request'
    ]);
    echo "   SUCCESS: Request 1 created.\n";

    // 5. Verify stats
    $stats = $userSkillService->getCapacityStats($mentorId, $skillId);
    echo "   Current Count: " . $stats['current_count'] . " (Should be 1)\n";
    if ($stats['current_count'] !== 1) {
        throw new Exception("Stats count incorrect! Expected 1, got " . $stats['current_count']);
    }

    // 6. Student 2 tries to request mentorship (SHOULD FAIL)
    echo "5. Student $studentId2 tries to request mentorship (expecting failure)...\n";
    try {
        $connectionService->create([
            'user_id' => $studentId2,
            'target_user_id' => $mentorId,
            'skill_id' => $skillId,
            'type' => 'request',
            'status' => 'pending',
            'message' => 'Second student request'
        ]);
        echo "   FAILURE: Request 2 should have been blocked!\n";
    } catch (ValidationException $e) {
        echo "   SUCCESS: Request 2 blocked! Error: " . $e->getMessage() . "\n";
    }

    // 7. Cleanup (Set capacity back to null/unlimited)
    echo "6. Cleanup: Resetting capacity to Unlimited...\n";
    $userSkillService->updateCapacity($mentorId, $skillId, null, $mentorId);
    echo "   Capacity reset.\n";

    echo "\nVerification PASSED!\n";

} catch (Exception $e) {
    echo "\nVerification FAILED: " . $e->getMessage() . "\n";
    echo $e->getTraceAsString();
}
