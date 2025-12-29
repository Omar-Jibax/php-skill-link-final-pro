# UserSkill API - Postman Testing Guide

## Base URL
```
http://localhost/student_skill_link/backend/public
```

## Headers Required
All requests should include:
```
Content-Type: application/json
```

For protected routes (create, update, delete), also include:
```
Authorization: Bearer {your_jwt_token}
```

---

## 1. CREATE UserSkill (POST) - Protected

### Endpoint
```
POST /api/user-skills
```

### Headers
```
Content-Type: application/json
Authorization: Bearer {your_jwt_token}
```

### Request Body (JSON)

**Example 1: Add Skill to User**
```json
{
    "user_id": 1,
    "skill_id": 1,
    "level": 3
}
```

**Example 2: Beginner Level**
```json
{
    "user_id": 1,
    "skill_id": 2,
    "level": 1
}
```

**Example 3: Expert Level**
```json
{
    "user_id": 1,
    "skill_id": 3,
    "level": 5
}
```

### Expected Success Response (201)
```json
{
    "success": true,
    "message": "User skill created successfully",
    "data": {
        "id": 1,
        "user_id": 1,
        "skill_id": 1,
        "level": 3,
        "user": {
            "id": 1,
            "full_name": "John Doe",
            "email": "john@example.com",
            "role_id": 1,
            "role": {
                "id": 1,
                "name": "Admin",
                "role_level": 1
            }
        },
        "skill": {
            "id": 1,
            "name": "JavaScript",
            "category": "Programming",
            "description": "High-level programming language"
        },
        "created_at": "2024-01-15 10:30:00",
        "updated_at": "2024-01-15 10:30:00"
    }
}
```

**Note:** The response includes both `user_id`/`skill_id` and full `user`/`skill` objects.

### Expected Error Response - Validation Failed (422)
```json
{
    "success": false,
    "message": "Validation failed",
    "code": 422,
    "errors": {
        "user_id": ["User id is required"],
        "level": ["Skill level must be between 1 and 5"]
    }
}
```

### Expected Error Response - Duplicate (422)
```json
{
    "success": false,
    "message": "User already has this skill. Use update to change the level.",
    "code": 422,
    "errors": {
        "skill_id": ["User already has this skill"]
    }
}
```

### Expected Error Response - Unauthorized (401)
```json
{
    "success": false,
    "message": "You can only add skills to your own profile",
    "code": 401
}
```

---

## 2. GET All UserSkills (GET)

### Endpoint
```
GET /api/user-skills
```

### Headers
```
Content-Type: application/json
```

### Request Body
None

### Expected Success Response (200)
```json
{
    "success": true,
    "message": "User skills retrieved successfully",
    "data": [
        {
            "id": 1,
            "user_id": 1,
            "skill_id": 1,
            "level": 3,
            "user": { ... },
            "skill": { ... },
            "created_at": "2024-01-15 10:30:00",
            "updated_at": "2024-01-15 10:30:00"
        }
    ]
}
```

---

## 3. GET Single UserSkill (GET)

### Endpoint
```
GET /api/user-skills/{id}
```

### Example
```
GET /api/user-skills/1
```

### Headers
```
Content-Type: application/json
```

### Expected Success Response (200)
```json
{
    "success": true,
    "message": "User skill retrieved successfully",
    "data": {
        "id": 1,
        "user_id": 1,
        "skill_id": 1,
        "level": 3,
        "user": { ... },
        "skill": { ... },
        "created_at": "2024-01-15 10:30:00",
        "updated_at": "2024-01-15 10:30:00"
    }
}
```

---

## 4. GET Skills by User (GET)

### Endpoint
```
GET /api/user-skills/user/{userId}
```

### Example
```
GET /api/user-skills/user/1
```

### Headers
```
Content-Type: application/json
```

### Expected Success Response (200)
```json
{
    "success": true,
    "message": "User skills retrieved successfully",
    "data": [
        {
            "id": 1,
            "user_id": 1,
            "skill_id": 1,
            "level": 3,
            "skill": {
                "id": 1,
                "name": "JavaScript",
                "category": "Programming"
            },
            "created_at": "2024-01-15 10:30:00"
        },
        {
            "id": 2,
            "user_id": 1,
            "skill_id": 2,
            "level": 4,
            "skill": {
                "id": 2,
                "name": "Python",
                "category": "Programming"
            },
            "created_at": "2024-01-15 10:35:00"
        }
    ]
}
```

---

## 5. GET Users by Skill (GET)

### Endpoint
```
GET /api/user-skills/skill/{skillId}
```

### Example
```
GET /api/user-skills/skill/1
```

### Headers
```
Content-Type: application/json
```

### Expected Success Response (200)
```json
{
    "success": true,
    "message": "User skills retrieved successfully",
    "data": [
        {
            "id": 1,
            "user_id": 1,
            "skill_id": 1,
            "level": 3,
            "user": {
                "id": 1,
                "full_name": "John Doe",
                "email": "john@example.com"
            },
            "created_at": "2024-01-15 10:30:00"
        }
    ]
}
```

---

## 6. UPDATE UserSkill (PUT) - Protected

### Endpoint
```
PUT /api/user-skills/{id}
```

### Example
```
PUT /api/user-skills/1
```

### Headers
```
Content-Type: application/json
Authorization: Bearer {your_jwt_token}
```

### Request Body (JSON)

**Example: Update Skill Level**
```json
{
    "level": 5
}
```

### Expected Success Response (200)
```json
{
    "success": true,
    "message": "User skill updated successfully",
    "data": {
        "id": 1,
        "user_id": 1,
        "skill_id": 1,
        "level": 5,
        "user": { ... },
        "skill": { ... },
        "created_at": "2024-01-15 10:30:00",
        "updated_at": "2024-01-15 11:00:00"
    }
}
```

**Note:** Users can only update their own skills.

---

## 7. DELETE UserSkill (DELETE) - Protected

### Endpoint
```
DELETE /api/user-skills/{id}
```

### Example
```
DELETE /api/user-skills/1
```

### Headers
```
Content-Type: application/json
Authorization: Bearer {your_jwt_token}
```

### Request Body
None

### Expected Success Response (200)
```json
{
    "success": true,
    "message": "User skill deleted successfully",
    "data": null
}
```

**Note:** Users can only delete their own skills.

---

## Field Validation Rules

### user_id
- **Required** for creation
- **Type:** INT
- **Foreign key** to users table
- Must exist in users table

### skill_id
- **Required** for creation
- **Type:** INT
- **Foreign key** to skills table
- Must exist in skills table

### level
- **Required** for creation
- **Type:** TINYINT
- **Range:** 1 to 5
- **Meaning:**
  - 1 = Beginner
  - 2 = Novice
  - 3 = Intermediate
  - 4 = Advanced
  - 5 = Expert

### Unique Constraint
- A user can only have a skill once (unique on `user_id` + `skill_id`)
- To change the level, use UPDATE instead of creating a new record

---

## Quick Test Data for Postman

### Test Data Set 1: Add Skills to User
```json
{"user_id": 1, "skill_id": 1, "level": 3}
{"user_id": 1, "skill_id": 2, "level": 4}
{"user_id": 1, "skill_id": 3, "level": 2}
```

### Test Data Set 2: Validation Tests
```json
{"user_id": 1, "skill_id": 1, "level": 0}   // Invalid level - should fail
{"user_id": 1, "skill_id": 1, "level": 6}   // Invalid level - should fail
{"user_id": 1, "skill_id": 1, "level": 3}   // Duplicate - should fail (if already exists)
```

---

## Testing Checklist

- [ ] Create a user skill (POST) - with token
- [ ] Get all user skills (GET)
- [ ] Get single user skill by ID (GET)
- [ ] Get skills by user (GET /api/user-skills/user/{userId})
- [ ] Get users by skill (GET /api/user-skills/skill/{skillId})
- [ ] Update user skill level (PUT) - with token
- [ ] Delete user skill (DELETE) - with token
- [ ] Test validation - invalid level (0, 6)
- [ ] Test validation - duplicate skill
- [ ] Test unauthorized - add skill for another user
- [ ] Test unauthorized - update another user's skill

---

## Skill Level Guide

| Level | Name | Description |
|-------|------|-------------|
| 1 | Beginner | Just starting to learn |
| 2 | Novice | Basic understanding |
| 3 | Intermediate | Comfortable with the skill |
| 4 | Advanced | Highly proficient |
| 5 | Expert | Master level |

---

## Important Notes

1. **JWT Token Required**: Create, Update, and Delete operations require authentication
2. **Own Profile Only**: Users can only manage their own skills
3. **Unique Constraint**: A user can only have each skill once
4. **Update vs Create**: If a user already has a skill, use UPDATE to change the level
5. **Cascade Delete**: If a user or skill is deleted, related user_skills are automatically deleted

---

## Example Postman Collection

```json
{
    "info": {
        "name": "UserSkill API",
        "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
    },
    "item": [
        {
            "name": "Create UserSkill",
            "request": {
                "method": "POST",
                "header": [
                    {
                        "key": "Content-Type",
                        "value": "application/json"
                    },
                    {
                        "key": "Authorization",
                        "value": "Bearer {{token}}"
                    }
                ],
                "body": {
                    "mode": "raw",
                    "raw": "{\n    \"user_id\": 1,\n    \"skill_id\": 1,\n    \"level\": 3\n}"
                },
                "url": {
                    "raw": "http://localhost/student_skill_link/backend/public/api/user-skills",
                    "protocol": "http",
                    "host": ["localhost"],
                    "path": ["student_skill_link", "backend", "public", "api", "user-skills"]
                }
            }
        },
        {
            "name": "Get Skills by User",
            "request": {
                "method": "GET",
                "header": [],
                "url": {
                    "raw": "http://localhost/student_skill_link/backend/public/api/user-skills/user/1",
                    "protocol": "http",
                    "host": ["localhost"],
                    "path": ["student_skill_link", "backend", "public", "api", "user-skills", "user", "1"]
                }
            }
        }
    ]
}
```





