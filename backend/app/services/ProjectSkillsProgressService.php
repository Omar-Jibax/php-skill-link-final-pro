<?php

namespace App\Services;

use App\Repository\ProjectRepository;
use App\Repository\TaskRepository;
use App\Repository\ProjectMemberRepository;
use App\Repository\UserSkillRepository;
use App\Repository\ProjectSkillRepository;
use App\Core\Exceptions\NotFoundException;

/**
 * Project Skills Progress Service
 * Calculates and tracks skill improvements for project members
 */
class ProjectSkillsProgressService
{
    private $projectRepository;
    private $taskRepository;
    private $projectMemberRepository;
    private $userSkillRepository;
    private $projectSkillRepository;

    public function __construct()
    {
        $this->projectRepository = new ProjectRepository();
        $this->taskRepository = new TaskRepository();
        $this->projectMemberRepository = new ProjectMemberRepository();
        $this->userSkillRepository = new UserSkillRepository();
        $this->projectSkillRepository = new \App\Repository\ProjectSkillRepository();
    }

    /**
     * Get skills progress for a project
     * 
     * @param int $projectId Project ID
     * @param int|null $userId Optional: specific user ID, otherwise current user
     * @return array Skills progress data
     */
    public function getSkillsProgress($projectId, $userId = null)
    {
        // Get project
        $project = $this->projectRepository->getById($projectId);
        if (!$project) {
            throw new NotFoundException('Project not found');
        }

        // Get project members with user data
        $members = $this->projectMemberRepository->getByProjectId($projectId);
        // Attach user data to members if not already attached
        $members = $this->projectMemberRepository->attachProjectsAndUsersToMany($members);
        
        // Get project skills (required skills for this project)
        $projectSkills = $this->projectSkillRepository->getByProjectId($projectId);
        $projectSkillIds = array_map(function($ps) {
            return $ps['skill_id'];
        }, $projectSkills);

        // Get completed tasks
        $allTasks = $this->taskRepository->getByProjectId($projectId);
        $completedTasks = array_filter($allTasks, function($task) {
            return $task['status'] === 'done';
        });

        // Get project creation date (baseline)
        $projectCreatedAt = $project['created_at'] ?? date('Y-m-d H:i:s');

        // Calculate user skills progress
        $userSkillsProgress = [];
        if ($userId) {
            $userSkillsProgress = $this->calculateUserProgress($userId, $projectSkillIds, $completedTasks, $projectCreatedAt);
        }

        // Calculate team skills overview
        $teamSkills = $this->calculateTeamSkills($members, $projectSkillIds);

        // Calculate summary
        $summary = $this->calculateSummary($userSkillsProgress, $teamSkills, $completedTasks, $userId);

        return [
            'user_skills' => $userSkillsProgress,
            'team_skills' => $teamSkills,
            'summary' => $summary
        ];
    }

    /**
     * Calculate user's skill progress
     * 
     * @param int $userId User ID
     * @param array $projectSkillIds Project skill IDs
     * @param array $completedTasks Completed tasks
     * @param string $baselineDate Project creation date
     * @return array User skills progress
     */
    private function calculateUserProgress($userId, $projectSkillIds, $completedTasks, $baselineDate)
    {
        // Get user's current skills with skill details
        $currentUserSkills = $this->userSkillRepository->getByUserId($userId);
        $currentUserSkills = $this->userSkillRepository->attachRelationsToMany($currentUserSkills);
        
        // Create a map of skill_id => current level
        $currentSkillsMap = [];
        foreach ($currentUserSkills as $userSkill) {
            $skillId = $userSkill['skill_id'];
            $currentSkillsMap[$skillId] = [
                'level' => $userSkill['level'] ?? 1,
                'user_skill_id' => $userSkill['id']
            ];
        }

        // Calculate progress for each project skill
        $progress = [];
        foreach ($projectSkillIds as $skillId) {
            $currentLevel = $currentSkillsMap[$skillId]['level'] ?? 1;
            
            // Estimate baseline level (assume level 1 if skill didn't exist at project start)
            // In a real implementation, you'd store baseline levels when project starts
            $baselineLevel = 1;
            
            // Count tasks completed by this user that relate to this skill
            $userCompletedTasks = array_filter($completedTasks, function($task) use ($userId, $skillId) {
                // Check if task was completed by user
                $assigneeIds = json_decode($task['assignee_ids'] ?? '[]', true);
                $isAssigned = in_array($userId, $assigneeIds ?? []);
                
                // For now, assume all completed tasks contribute to all project skills
                // In a real implementation, tasks would have associated skills
                return $isAssigned || $task['created_by'] == $userId;
            });

            $tasksCompleted = count($userCompletedTasks);
            
            // Calculate improvement based on tasks completed
            // Simple formula: each 3 completed tasks = +0.5 level (max 5)
            $improvement = min(floor($tasksCompleted / 3) * 0.5, 4); // Max improvement of 4 levels
            $estimatedBaseline = max(1, $currentLevel - $improvement);
            
            // Only show skills that user has or has improved
            if ($currentLevel > 1 || $tasksCompleted > 0) {
                $progress[] = [
                    'skill_id' => $skillId,
                    'skill' => $this->getSkillDetails($skillId),
                    'current_level' => $currentLevel,
                    'previous_level' => $estimatedBaseline,
                    'improvement' => max(0, $currentLevel - $estimatedBaseline),
                    'tasks_completed' => $tasksCompleted,
                    'level' => $currentLevel,
                    'skill_name' => $this->getSkillName($skillId)
                ];
            }
        }

        // Also include skills user has that aren't in project skills
        foreach ($currentSkillsMap as $skillId => $skillData) {
            if (!in_array($skillId, $projectSkillIds)) {
                $progress[] = [
                    'skill_id' => $skillId,
                    'skill' => $this->getSkillDetails($skillId),
                    'current_level' => $skillData['level'],
                    'previous_level' => $skillData['level'],
                    'improvement' => 0,
                    'tasks_completed' => 0,
                    'level' => $skillData['level'],
                    'skill_name' => $this->getSkillName($skillId)
                ];
            }
        }

        return $progress;
    }

    /**
     * Calculate team skills overview
     * 
     * @param array $members Project members
     * @param array $projectSkillIds Project skill IDs
     * @return array Team skills data
     */
    private function calculateTeamSkills($members, $projectSkillIds)
    {
        $teamSkillsMap = [];

        foreach ($members as $member) {
            $userId = $member['user_id'] ?? $member['id'];
            $userSkills = $this->userSkillRepository->getByUserId($userId);

            foreach ($userSkills as $userSkill) {
                $skillId = $userSkill['skill_id'];
                $level = $userSkill['level'] ?? 1;

                if (!isset($teamSkillsMap[$skillId])) {
                    $teamSkillsMap[$skillId] = [
                        'skill_id' => $skillId,
                        'skill_name' => $this->getSkillName($skillId),
                        'levels' => [],
                        'members' => []
                    ];
                }

                $teamSkillsMap[$skillId]['levels'][] = $level;
                $userName = $member['user']['full_name'] ?? $member['user']['name'] ?? 'Unknown';
                $teamSkillsMap[$skillId]['members'][] = [
                    'user_id' => $userId,
                    'user_name' => $userName,
                    'level' => $level
                ];
            }
        }

        // Calculate averages and stats
        $teamSkills = [];
        foreach ($teamSkillsMap as $skillId => $data) {
            $levels = $data['levels'];
            if (count($levels) > 0) {
                $averageLevel = array_sum($levels) / count($levels);
                $teamSkills[] = [
                    'skill_id' => $skillId,
                    'skill_name' => $data['skill_name'],
                    'averageLevel' => round($averageLevel, 1),
                    'memberCount' => count($levels),
                    'highestLevel' => max($levels),
                    'lowestLevel' => min($levels),
                    'skill_gap' => max($levels) - min($levels),
                    'members' => $data['members']
                ];
            }
        }

        // Sort by average level descending
        usort($teamSkills, function($a, $b) {
            return $b['averageLevel'] <=> $a['averageLevel'];
        });

        return $teamSkills;
    }

    /**
     * Calculate summary statistics
     * 
     * @param array $userSkills User skills progress
     * @param array $teamSkills Team skills
     * @param array $completedTasks Completed tasks
     * @param int|null $userId Current user ID (optional, for counting user's tasks)
     * @return array Summary data
     */
    private function calculateSummary($userSkills, $teamSkills, $completedTasks, $userId = null)
    {
        $skillsImproved = count(array_filter($userSkills, function($skill) {
            return ($skill['improvement'] ?? 0) > 0;
        }));

        $levelIncreasesTotal = array_sum(array_map(function($skill) {
            return $skill['improvement'] ?? 0;
        }, $userSkills));

        // Count user's completed tasks (if userId provided)
        $userCompletedTasksCount = 0;
        if ($userId) {
            $userCompletedTasksCount = count(array_filter($completedTasks, function($task) use ($userId) {
                $assigneeIds = json_decode($task['assignee_ids'] ?? '[]', true);
                $isAssigned = in_array($userId, $assigneeIds ?? []);
                return $isAssigned || ($task['created_by'] ?? null) == $userId;
            }));
        }

        return [
            'skills_improved' => $skillsImproved,
            'team_skills_count' => count($teamSkills),
            'tasks_completed_total' => $userId ? $userCompletedTasksCount : count($completedTasks),
            'level_increases_total' => round($levelIncreasesTotal, 1)
        ];
    }

    /**
     * Get skill details
     * 
     * @param int $skillId Skill ID
     * @return array Skill data
     */
    private function getSkillDetails($skillId)
    {
        $skillModel = new \App\Models\Skill();
        $skill = $skillModel->find($skillId);
        return $skill ?: ['id' => $skillId, 'name' => 'Unknown Skill'];
    }

    /**
     * Get skill name
     * 
     * @param int $skillId Skill ID
     * @return string Skill name
     */
    private function getSkillName($skillId)
    {
        $skill = $this->getSkillDetails($skillId);
        return $skill['name'] ?? 'Unknown Skill';
    }
}

