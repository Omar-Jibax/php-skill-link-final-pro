# Skills & Progress Page - Data Specification

## Overview
The "Skills & Progress" tab displays skill development tracking for both individual users and the entire team based on task completion within the collaboration project.

---

## 1. Your Skills Progress Section

### Purpose
Show the current user's skill improvements gained from completing tasks in this collaboration.

### Required Data Fields

#### For Each Skill Progress Item:
```javascript
{
  id: number,                    // Skill progress tracking ID
  skill_id: number,             // Reference to skill
  skill: {                      // Skill details object
    id: number,
    name: string,                // e.g., "JavaScript", "React", "Python"
    category: string            // Optional: "Programming", "Design", etc.
  },
  current_level: number,        // Current skill level (1-5 scale)
  previous_level: number,        // Level before collaboration started
  improvement: number,           // Level increase (current_level - previous_level)
  level: number,                // Alias for current_level
  skill_name: string,           // Alias for skill.name
  tasks_completed: number,      // Number of tasks completed that used this skill
  last_updated: string,         // ISO date string of last update
  progress_percentage: number   // Calculated: (current_level / 5) * 100
}
```

### Display Elements:
- **Skill Name** (e.g., "JavaScript", "React")
- **Current Level** (e.g., "Level 3")
- **Improvement Indicator** (e.g., "+1" with up arrow if improvement > 0)
- **Progress Bar** (visual representation: level * 20%)
- **Tasks Completed Count** (optional: "Completed 5 tasks")

### Data Source:
- Compare user's skills at project start vs. current skills
- Track which tasks were completed and their associated skills
- Calculate level improvements based on task completion

---

## 2. Team Skills Overview Section

### Purpose
Show aggregated skill levels across all team members to identify team strengths and gaps.

### Required Data Fields

#### For Each Team Skill:
```javascript
{
  skill_id: number,
  skill_name: string,           // e.g., "JavaScript", "React"
  averageLevel: number,         // Average level across all team members (1-5)
  memberCount: number,           // Number of team members with this skill
  members: [                     // Optional: List of members with this skill
    {
      user_id: number,
      user_name: string,
      level: number
    }
  ],
  highestLevel: number,          // Highest level in team
  lowestLevel: number,           // Lowest level in team
  skill_gap: number             // Difference between highest and lowest
}
```

### Display Elements:
- **Skill Name** (e.g., "JavaScript")
- **Average Level** (e.g., "Avg: 3.5")
- **Member Count** (e.g., "(3 members)")
- **Progress Bar** (visual: averageLevel * 20%)
- **Level Range** (optional: "Level 2-4")

### Data Source:
- Aggregate all team members' skills
- Calculate average, min, max levels per skill
- Count how many members have each skill

---

## 3. Collaboration Impact Summary

### Purpose
Show overall statistics about skill development in this collaboration.

### Required Data Fields:
```javascript
{
  skills_improved: number,       // Total number of skills that improved
  team_skills_count: number,     // Total unique skills in team
  tasks_completed_total: number, // Total tasks completed by user
  level_increases_total: number, // Sum of all level improvements
  collaboration_start_date: string, // When collaboration started
  days_active: number           // Days since collaboration started
}
```

### Display Elements:
- **Skills Improved** (count)
- **Team Skills** (count)
- **Tasks Completed** (optional)
- **Total Level Increases** (optional)
- **Days Active** (optional)

---

## 4. Additional Data to Consider

### Task-Skill Association
To track skill progress, tasks should be associated with skills:
```javascript
{
  task_id: number,
  project_id: number,
  skills_required: [            // Skills needed/used for this task
    {
      skill_id: number,
      skill_name: string,
      weight: number            // How much this task contributes (0-1)
    }
  ],
  completed_by: number,         // User who completed
  completed_at: string          // Completion date
}
```

### Skill Level Calculation Logic
When a task is completed:
1. Identify skills associated with the task
2. Check user's current level for each skill
3. Calculate improvement based on:
   - Task complexity
   - Task weight/importance
   - Current skill level (harder to improve at higher levels)
4. Update user skill level if improvement threshold is met

---

## 5. Backend API Endpoint Structure

### Endpoint: `GET /projects/:projectId/skills-progress`

### Response Format:
```json
{
  "success": true,
  "data": {
    "user_skills": [
      {
        "id": 1,
        "skill_id": 5,
        "skill": {
          "id": 5,
          "name": "JavaScript",
          "category": "Programming"
        },
        "current_level": 3,
        "previous_level": 2,
        "improvement": 1,
        "tasks_completed": 5,
        "last_updated": "2024-12-14T10:30:00Z"
      }
    ],
    "team_skills": [
      {
        "skill_id": 5,
        "skill_name": "JavaScript",
        "averageLevel": 3.2,
        "memberCount": 3,
        "highestLevel": 4,
        "lowestLevel": 2
      }
    ],
    "summary": {
      "skills_improved": 3,
      "team_skills_count": 8,
      "tasks_completed_total": 12,
      "level_increases_total": 4
    }
  }
}
```

---

## 6. Empty State Data

When no progress data exists:
- **Your Skills Progress**: Show message "Complete tasks to see your skill improvements here!"
- **Team Skills Overview**: Show message "Team skills will appear as members complete tasks"
- **Collaboration Impact**: Show zeros or "Start collaborating to see impact"

---

## 7. Real-time Updates

The page should update when:
- A task is marked as "Done"
- A task is assigned/unassigned
- A team member joins/leaves
- Skills are added/removed from project

---

## 8. Data Calculation Examples

### Example 1: User Skill Progress
```
User starts with JavaScript Level 2
Completes 3 JavaScript-related tasks
System calculates: +1 level improvement
New level: 3
Display: "JavaScript - Level 3 (+1)"
```

### Example 2: Team Skills
```
Team has 3 members:
- Member A: JavaScript Level 4
- Member B: JavaScript Level 3
- Member C: JavaScript Level 2
Average: (4+3+2)/3 = 3.0
Display: "JavaScript - Avg: 3.0 (3 members)"
```

---

## Implementation Notes

1. **Skill Level Scale**: Use 1-5 scale (Beginner to Expert)
2. **Progress Bar**: Calculate as (level / 5) * 100%
3. **Improvement Tracking**: Compare current vs. baseline (project start)
4. **Performance**: Cache team skills calculation, update on task completion
5. **Privacy**: Only show user's own progress, aggregate team data

---

## Future Enhancements

- Skill improvement timeline/graph
- Skill recommendations based on project needs
- Comparison with other team members (anonymized)
- Skill badges/achievements
- Export progress report






















