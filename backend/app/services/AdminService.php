<?php

namespace App\Services;

use App\Models\User;
use App\Models\Project;
use App\Models\Connection;
use App\Models\Notification;
use App\Models\UserSkill;
use App\Models\Skill;
use App\Core\Database;

/**
 * Admin Service
 * Contains business logic for admin dashboard operations
 * Calculates real-time statistics and analytics
 */
class AdminService
{
    private $db;

    /**
     * Constructor - Initialize database connection
     */
    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    /**
     * Get comprehensive dashboard statistics
     * 
     * @return array Dashboard statistics including:
     *   - Basic stats (users, projects, requests)
     *   - User growth trends
     *   - Chart data (30 days)
     *   - Skills distribution
     *   - Recent activity
     */
    public function getDashboardStats()
    {
        try {
            $userModel = new User();
            $projectModel = new Project();
            $connectionModel = new Connection();
            $notificationModel = new Notification();

            // Basic statistics
            $allUsers = $userModel->all() ?: [];
            $allProjects = $projectModel->all() ?: [];
            $allConnections = $connectionModel->all() ?: [];

            // Filter pending mentorship requests
            $pendingRequests = array_filter($allConnections, function ($conn) {
                return ($conn['status'] ?? '') === 'pending' &&
                    ($conn['type'] ?? '') === 'request';
            });

            // Calculate today's date boundaries
            $today = new \DateTime();
            $today->setTime(0, 0, 0);
            $todayEnd = clone $today;
            $todayEnd->setTime(23, 59, 59);

            // Count new users today
            $newUsersToday = 0;
            $activeUsers = 0;
            foreach ($allUsers as $user) {
                $createdAt = new \DateTime($user['created_at'] ?? 'now');
                if ($createdAt >= $today && $createdAt <= $todayEnd) {
                    $newUsersToday++;
                }
                if (($user['status'] ?? 'active') === 'active') {
                    $activeUsers++;
                }
            }

            // Calculate user growth trend (last 30 days vs previous 30 days)
            $thirtyDaysAgo = clone $today;
            $thirtyDaysAgo->modify('-30 days');
            $sixtyDaysAgo = clone $thirtyDaysAgo;
            $sixtyDaysAgo->modify('-30 days');

            $usersLast30Days = 0;
            $usersPrevious30Days = 0;
            foreach ($allUsers as $user) {
                $createdAt = new \DateTime($user['created_at'] ?? 'now');
                if ($createdAt >= $thirtyDaysAgo && $createdAt < $todayEnd) {
                    $usersLast30Days++;
                } elseif ($createdAt >= $sixtyDaysAgo && $createdAt < $thirtyDaysAgo) {
                    $usersPrevious30Days++;
                }
            }

            // Calculate growth percentage
            $userGrowthChange = 0;
            if ($usersPrevious30Days > 0) {
                $userGrowthChange = (($usersLast30Days - $usersPrevious30Days) / $usersPrevious30Days) * 100;
            } elseif ($usersLast30Days > 0) {
                $userGrowthChange = 100; // Infinite growth from 0
            }

            // Calculate project growth trend
            $projectsLast30Days = 0;
            $projectsPrevious30Days = 0;
            foreach ($allProjects as $project) {
                $createdAt = new \DateTime($project['created_at'] ?? 'now');
                if ($createdAt >= $thirtyDaysAgo && $createdAt < $todayEnd) {
                    $projectsLast30Days++;
                } elseif ($createdAt >= $sixtyDaysAgo && $createdAt < $thirtyDaysAgo) {
                    $projectsPrevious30Days++;
                }
            }

            $projectGrowthChange = 0;
            if ($projectsPrevious30Days > 0) {
                $projectGrowthChange = (($projectsLast30Days - $projectsPrevious30Days) / $projectsPrevious30Days) * 100;
            } elseif ($projectsLast30Days > 0) {
                $projectGrowthChange = 100;
            }

            // Generate chart data (user growth over last 30 days)
            $chartData = $this->generateUserGrowthChartData(30);

            // Get skills distribution
            $skillsDistribution = $this->getSkillsDistribution();

            // Get recent activity (from notifications)
            $recentActivity = $this->getRecentActivity(10);

            return [
                'stats' => [
                    'totalUsers' => count($allUsers),
                    'activeProjects' => count(array_filter($allProjects, function ($p) {
                        return ($p['status'] ?? 'ongoing') === 'ongoing';
                    })),
                    'pendingRequests' => count($pendingRequests),
                    'systemStatus' => 'Normal',
                    'newUsersToday' => $newUsersToday,
                    'activeUsers' => $activeUsers,
                ],
                'userGrowth' => [
                    'current' => count($allUsers),
                    'change' => round($userGrowthChange, 1),
                    'trend' => $userGrowthChange >= 0 ? 'up' : 'down',
                ],
                'projectGrowth' => [
                    'change' => round($projectGrowthChange, 1),
                    'trend' => $projectGrowthChange >= 0 ? 'up' : 'down',
                ],
                'chartData' => $chartData,
                'skillsDistribution' => $skillsDistribution,
                'recentActivity' => $recentActivity,
            ];
        } catch (\Exception $e) {
            // Log error and return empty structure
            error_log('AdminService Error: ' . $e->getMessage());
            error_log('Stack trace: ' . $e->getTraceAsString());

            // Return empty structure on error
            return [
                'stats' => [
                    'totalUsers' => 0,
                    'activeProjects' => 0,
                    'pendingRequests' => 0,
                    'systemStatus' => 'Error',
                    'newUsersToday' => 0,
                    'activeUsers' => 0,
                ],
                'userGrowth' => [
                    'current' => 0,
                    'change' => 0,
                    'trend' => 'up',
                ],
                'projectGrowth' => [
                    'change' => 0,
                    'trend' => 'up',
                ],
                'chartData' => [],
                'skillsDistribution' => [
                    'total' => 0,
                    'topSkills' => [],
                ],
                'recentActivity' => [],
            ];
        }
    }

    /**
     * Generate user growth chart data for the last N days
     * 
     * @param int $days Number of days
     * @return array Chart data points
     */
    private function generateUserGrowthChartData($days = 30)
    {
        $userModel = new User();
        $allUsers = $userModel->all();

        // Initialize data array
        $chartData = [];
        $today = new \DateTime();
        $today->setTime(23, 59, 59);

        // Group users by creation date
        $usersByDate = [];
        foreach ($allUsers as $user) {
            $createdAt = new \DateTime($user['created_at'] ?? 'now');
            $dateKey = $createdAt->format('Y-m-d');
            if (!isset($usersByDate[$dateKey])) {
                $usersByDate[$dateKey] = 0;
            }
            $usersByDate[$dateKey]++;
        }

        // Calculate cumulative user count for each day
        $cumulativeCount = 0;
        for ($i = $days - 1; $i >= 0; $i--) {
            $date = clone $today;
            $date->modify("-$i days");
            $dateKey = $date->format('Y-m-d');

            // Add new users from this day
            if (isset($usersByDate[$dateKey])) {
                $cumulativeCount += $usersByDate[$dateKey];
            }

            $chartData[] = max(0, $cumulativeCount);
        }

        // If we have no data, return a flat line at 0
        if (empty($chartData) || max($chartData) === 0) {
            return array_fill(0, $days, 0);
        }

        return $chartData;
    }

    /**
     * Get skills distribution statistics
     * 
     * @return array Skills distribution with percentages
     */
    private function getSkillsDistribution()
    {
        $userSkillModel = new UserSkill();
        $skillModel = new Skill();

        // Get all user skills
        $userSkills = $userSkillModel->all();
        $allSkills = $skillModel->all();

        // Count skills by category/name
        $skillCounts = [];
        $skillIdToName = [];

        foreach ($allSkills as $skill) {
            $skillIdToName[$skill['id']] = $skill['name'] ?? 'Unknown';
        }

        foreach ($userSkills as $userSkill) {
            $skillId = $userSkill['skill_id'] ?? null;
            if ($skillId && isset($skillIdToName[$skillId])) {
                $skillName = $skillIdToName[$skillId];
                if (!isset($skillCounts[$skillName])) {
                    $skillCounts[$skillName] = 0;
                }
                $skillCounts[$skillName]++;
            }
        }

        // Sort by count and get top skills
        arsort($skillCounts);
        $totalSkills = array_sum($skillCounts);

        if ($totalSkills === 0) {
            return [
                'total' => 0,
                'topSkills' => [],
            ];
        }

        // Get top 4 skills
        $topSkills = array_slice($skillCounts, 0, 4, true);
        $topSkillsData = [];
        $otherCount = $totalSkills - array_sum($topSkills);

        $colors = ['blue', 'green', 'purple', 'orange'];
        $colorIndex = 0;

        foreach ($topSkills as $skillName => $count) {
            $topSkillsData[] = [
                'name' => $skillName,
                'count' => $count,
                'percentage' => round(($count / $totalSkills) * 100, 1),
                'color' => $colors[$colorIndex % count($colors)],
            ];
            $colorIndex++;
        }

        if ($otherCount > 0) {
            $topSkillsData[] = [
                'name' => 'Other',
                'count' => $otherCount,
                'percentage' => round(($otherCount / $totalSkills) * 100, 1),
                'color' => 'gray',
            ];
        }

        return [
            'total' => $totalSkills,
            'topSkills' => $topSkillsData,
        ];
    }

    /**
     * Get recent activity from multiple sources (notifications, users, projects, connections)
     * 
     * @param int $limit Number of activities to return
     * @return array Recent activities
     */
    private function getRecentActivity($limit = 10)
    {
        $activities = [];

        try {
            // 1. Get recent notifications
            // Use COALESCE to handle cases where full_name might not exist, fallback to email or username
            $stmt = $this->db->prepare("
                SELECT n.*, 
                       COALESCE(u.full_name, u.username, u.email, 'System') as user_name
                FROM notifications n
                LEFT JOIN users u ON n.user_id = u.id
                WHERE n.message IS NOT NULL AND n.message != ''
                ORDER BY n.created_at DESC
                LIMIT ?
            ");
            $stmt->execute([$limit * 2]); // Get more to have variety
            $notifications = $stmt->fetchAll(\PDO::FETCH_ASSOC) ?: [];

            error_log('Notifications found for activity: ' . count($notifications));

            foreach ($notifications as $notification) {
                $type = $notification['type'] ?? 'unknown';
                // Prefer title over message for better display, but fallback to message
                $message = !empty($notification['title']) 
                    ? $notification['title'] 
                    : ($notification['message'] ?? 'Activity');
                
                // If we have both title and message, combine them for better context
                if (!empty($notification['title']) && !empty($notification['message']) && 
                    $notification['title'] !== $notification['message']) {
                    $message = $notification['title'] . ': ' . $notification['message'];
                }
                
                $createdAt = $notification['created_at'] ?? date('Y-m-d H:i:s');

                // Map notification types to activity types
                $activityType = $this->mapNotificationTypeToActivity($type);

                $activities[] = [
                    'id' => 'notif_' . ($notification['id'] ?? 0),
                    'type' => $activityType,
                    'message' => $message,
                    'timestamp' => $this->formatTimestamp($createdAt),
                    'created_at' => $createdAt,
                    'user_name' => $notification['user_name'] ?? 'System',
                ];
            }
        } catch (\Exception $e) {
            error_log('Error fetching notifications for activity: ' . $e->getMessage());
            error_log('Stack trace: ' . $e->getTraceAsString());
            // Continue even if this fails - we'll still have other activities
        }

        try {
            // 2. Get recent user registrations
            $stmt = $this->db->prepare("
                SELECT id, 
                       COALESCE(full_name, username, email, 'Unknown User') as display_name,
                       email, created_at
                FROM users
                WHERE status != 'deleted'
                ORDER BY created_at DESC
                LIMIT ?
            ");
            $stmt->execute([$limit]);
            $users = $stmt->fetchAll(\PDO::FETCH_ASSOC) ?: [];

            error_log('Users found for activity: ' . count($users));

            foreach ($users as $user) {
                $userName = $user['display_name'] ?? $user['email'] ?? 'Unknown User';
                $createdAt = $user['created_at'] ?? date('Y-m-d H:i:s');

                $activities[] = [
                    'id' => 'user_' . ($user['id'] ?? 0),
                    'type' => 'user_registered',
                    'message' => $userName . ' registered',
                    'timestamp' => $this->formatTimestamp($createdAt),
                    'created_at' => $createdAt,
                    'user_name' => $userName,
                ];
            }
        } catch (\Exception $e) {
            error_log('Error fetching user registrations for activity: ' . $e->getMessage());
            error_log('Stack trace: ' . $e->getTraceAsString());
        }

        try {
            // 3. Get recent project creations
            $stmt = $this->db->prepare("
                SELECT p.id, p.title, p.created_at, 
                       COALESCE(u.full_name, u.username, u.email, 'Unknown') as creator_name
                FROM projects p
                LEFT JOIN users u ON p.creator_id = u.id
                WHERE p.status != 'deleted'
                ORDER BY p.created_at DESC
                LIMIT ?
            ");
            $stmt->execute([$limit]);
            $projects = $stmt->fetchAll(\PDO::FETCH_ASSOC) ?: [];

            error_log('Projects found for activity: ' . count($projects));

            foreach ($projects as $project) {
                $projectTitle = $project['title'] ?? 'Untitled Project';
                $creatorName = $project['creator_name'] ?? 'Unknown';
                $createdAt = $project['created_at'] ?? date('Y-m-d H:i:s');

                $activities[] = [
                    'id' => 'project_' . ($project['id'] ?? 0),
                    'type' => 'project_created',
                    'message' => $creatorName . ' created project "' . $projectTitle . '"',
                    'timestamp' => $this->formatTimestamp($createdAt),
                    'created_at' => $createdAt,
                    'user_name' => $creatorName,
                ];
            }
        } catch (\Exception $e) {
            error_log('Error fetching project creations for activity: ' . $e->getMessage());
            error_log('Stack trace: ' . $e->getTraceAsString());
        }

        try {
            // 4. Get recent mentorship requests
            $stmt = $this->db->prepare("
                SELECT c.id, c.status, c.type, c.created_at, 
                       COALESCE(u1.full_name, u1.username, u1.email, 'Unknown') as requester_name,
                       COALESCE(u2.full_name, u2.username, u2.email, 'Unknown') as mentor_name
                FROM connections c
                LEFT JOIN users u1 ON c.user_id = u1.id
                LEFT JOIN users u2 ON c.connected_user_id = u2.id
                WHERE c.type = 'request'
                ORDER BY c.created_at DESC
                LIMIT ?
            ");
            $stmt->execute([$limit]);
            $connections = $stmt->fetchAll(\PDO::FETCH_ASSOC) ?: [];

            error_log('Connections found for activity: ' . count($connections));

            foreach ($connections as $connection) {
                $requesterName = $connection['requester_name'] ?? 'Unknown';
                $mentorName = $connection['mentor_name'] ?? 'Unknown';
                $status = $connection['status'] ?? 'pending';
                $createdAt = $connection['created_at'] ?? date('Y-m-d H:i:s');

                if ($status === 'pending') {
                    $message = $requesterName . ' requested mentorship from ' . $mentorName;
                    $activityType = 'mentorship_request';
                } elseif ($status === 'accepted') {
                    $message = $mentorName . ' accepted mentorship request from ' . $requesterName;
                    $activityType = 'mentorship_accepted';
                } else {
                    continue; // Skip other statuses
                }

                $activities[] = [
                    'id' => 'conn_' . ($connection['id'] ?? 0),
                    'type' => $activityType,
                    'message' => $message,
                    'timestamp' => $this->formatTimestamp($createdAt),
                    'created_at' => $createdAt,
                    'user_name' => $requesterName,
                ];
            }
        } catch (\Exception $e) {
            error_log('Error fetching connections for activity: ' . $e->getMessage());
            error_log('Stack trace: ' . $e->getTraceAsString());
        }

        // Sort all activities by created_at DESC (newest first)
        usort($activities, function ($a, $b) {
            $timeA = strtotime($a['created_at']);
            $timeB = strtotime($b['created_at']);
            if ($timeA === false) $timeA = 0;
            if ($timeB === false) $timeB = 0;
            return $timeB - $timeA;
        });

        // Log for debugging
        error_log('Recent Activity - Total Count: ' . count($activities));
        error_log('Recent Activity - Requested Limit: ' . $limit);
        if (count($activities) > 0) {
            error_log('Recent Activity - Sample (First): ' . json_encode($activities[0]));
            error_log('Recent Activity - Sample (Last): ' . json_encode($activities[count($activities) - 1]));
        } else {
            error_log('Recent Activity - No activities found. Check database for notifications, users, projects, and connections.');
        }

        // Return only the requested limit (or all if less than limit)
        $result = array_slice($activities, 0, $limit);
        error_log('Recent Activity - Returning: ' . count($result) . ' activities');
        return $result;
    }

    /**
     * Map notification type to activity type
     * 
     * @param string $notificationType Notification type
     * @return string Activity type
     */
    private function mapNotificationTypeToActivity($notificationType)
    {
        $mapping = [
            'user_registered' => 'user_registered',
            'project_created' => 'project_created',
            'project_invite' => 'project_invite',
            'project_join_request' => 'project_join_request',
            'mentorship_request' => 'mentorship_request',
            'mentorship_accepted' => 'mentorship_accepted',
            'task_assigned' => 'task_assigned',
            'session_created' => 'session_created',
            'message' => 'message',
        ];

        return $mapping[$notificationType] ?? 'other';
    }

    /**
     * Format timestamp to relative time
     * 
     * @param string $createdAt ISO date string
     * @return string Formatted timestamp
     */
    private function formatTimestamp($createdAt)
    {
        try {
            $date = new \DateTime($createdAt);
            $now = new \DateTime();

            // Calculate difference in seconds
            $diffInSeconds = $now->getTimestamp() - $date->getTimestamp();

            // Handle future dates (shouldn't happen, but just in case)
            if ($diffInSeconds < 0) {
                return 'Just now';
            }

            // Calculate time units
            $days = floor($diffInSeconds / 86400);
            $hours = floor(($diffInSeconds % 86400) / 3600);
            $minutes = floor(($diffInSeconds % 3600) / 60);

            if ($days > 0) {
                return $days . ' day' . ($days > 1 ? 's' : '') . ' ago';
            } elseif ($hours > 0) {
                return $hours . ' hour' . ($hours > 1 ? 's' : '') . ' ago';
            } elseif ($minutes > 0) {
                return $minutes . ' minute' . ($minutes > 1 ? 's' : '') . ' ago';
            } else {
                return 'Just now';
            }
        } catch (\Exception $e) {
            error_log('Error formatting timestamp: ' . $e->getMessage());
            return 'Recently';
        }
    }

    /**
     * Get user statistics for admin users management
     * Calculates stats from ALL users in the database (not paginated)
     * 
     * @return array User statistics including:
     *   - total: Total number of users
     *   - active: Number of active users
     *   - verified: Number of verified users
     *   - newToday: Number of users created today
     */
    public function getUserStats()
    {
        try {
            $userModel = new User();
            $allUsers = $userModel->all() ?: [];

            // Calculate today's date boundaries
            $today = new \DateTime();
            $today->setTime(0, 0, 0);
            $todayEnd = clone $today;
            $todayEnd->setTime(23, 59, 59);

            // Count new users today
            $newUsersToday = 0;
            $activeUsers = 0;
            $verifiedUsers = 0;

            foreach ($allUsers as $user) {
                // Count new users today
                if (isset($user['created_at'])) {
                    $createdAt = new \DateTime($user['created_at']);
                    if ($createdAt >= $today && $createdAt <= $todayEnd) {
                        $newUsersToday++;
                    }
                }

                // Count active users
                if (($user['status'] ?? 'active') === 'active') {
                    $activeUsers++;
                }

                // Count verified users (check both is_verified and verified fields)
                if (($user['is_verified'] ?? false) || ($user['verified'] ?? false)) {
                    $verifiedUsers++;
                }
            }

            return [
                'total' => count($allUsers),
                'active' => $activeUsers,
                'verified' => $verifiedUsers,
                'newToday' => $newUsersToday,
            ];
        } catch (\Exception $e) {
            error_log('AdminService getUserStats Error: ' . $e->getMessage());
            error_log('Stack trace: ' . $e->getTraceAsString());

            // Return empty stats on error
            return [
                'total' => 0,
                'active' => 0,
                'verified' => 0,
                'newToday' => 0,
            ];
        }
    }
}
