# How Owners Can Grant Permissions to Project Members

This guide explains how project owners can grant and manage permissions for team members.

## Overview

Project owners have the exclusive ability to grant task management permissions to project members. This allows owners to control what actions each member can perform within the project.

## Available Permissions

The system supports the following permissions:

1. **Create Tasks** (`can_create_tasks`)

   - Allows members to create new tasks in the project

2. **Edit Tasks** (`can_edit_tasks`)

   - Allows members to edit and modify existing tasks

3. **Delete Tasks** (`can_delete_tasks`)

   - Allows members to permanently delete tasks from the project

4. **Assign Tasks** (`can_assign_tasks`)

   - Allows members to assign and reassign tasks to team members

5. **Full Task Management** (`can_manage_tasks`)
   - A shortcut permission that grants all of the above permissions
   - When enabled, automatically enables all task permissions

## How to Grant Permissions (UI Method)

### Step-by-Step Process:

1. **Navigate to Project Details**

   - Go to the project you own
   - Open the project details page

2. **Access Team Members Section**

   - In the project details page, find the "Team Members" section
   - You'll see a list of all project members

3. **Open Permissions Modal**

   - For each member (except yourself as owner), you'll see a **Shield icon** (🛡️) button
   - Click the Shield icon next to the member you want to manage permissions for
   - This opens the "Manage Permissions" modal

4. **Configure Permissions**

   - In the modal, you'll see all available permissions with toggle switches
   - Toggle each permission ON or OFF as needed
   - **Note**: Enabling "Full Task Management" automatically enables all individual permissions
   - Enabling all individual permissions automatically enables "Full Task Management"

5. **Save Changes**
   - Click "Save Changes" to apply the permissions
   - The member will receive a notification about the permission changes
   - The modal will close automatically

### Visual Indicators:

- **Shield Icon**: Only visible to project owners, appears next to each non-owner member
- **Permission Toggles**: Switch controls for each permission type
- **Color Coding**:
  - Enabled permissions show in blue
  - "Full Task Management" has an orange ring indicator
- **Save Button**: Only enabled when changes have been made

## API Method (For Developers)

If you need to grant permissions programmatically, use the following API endpoint:

### Endpoint

```
PUT /api/project-members/{memberId}/permissions
```

### Authentication

- Requires JWT token in Authorization header
- Only project owners can update permissions

### Request Body

```json
{
  "permissions": {
    "can_create_tasks": true,
    "can_edit_tasks": true,
    "can_delete_tasks": false,
    "can_assign_tasks": true,
    "can_manage_tasks": false
  }
}
```

### Example Request (JavaScript)

```javascript
import { updateMemberPermissions } from "@/services/projectService";

// Grant permissions to a member
const permissions = {
  can_create_tasks: true,
  can_edit_tasks: true,
  can_delete_tasks: false,
  can_assign_tasks: true,
  can_manage_tasks: false,
};

await updateMemberPermissions(memberId, permissions);
```

### Example Request (cURL)

```bash
curl -X PUT "http://your-api-url/api/project-members/123/permissions" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "permissions": {
      "can_create_tasks": true,
      "can_edit_tasks": true,
      "can_delete_tasks": false,
      "can_assign_tasks": true,
      "can_manage_tasks": false
    }
  }'
```

### Response

```json
{
  "success": true,
  "message": "Permissions updated successfully",
  "data": {
    "member_id": 123,
    "user_id": 456,
    "project_id": 789,
    "permissions": {
      "can_create_tasks": true,
      "can_edit_tasks": true,
      "can_delete_tasks": false,
      "can_assign_tasks": true,
      "can_manage_tasks": false
    }
  }
}
```

## Important Notes

1. **Owner Permissions**:

   - Project owners automatically have all permissions
   - You cannot modify the owner's permissions
   - The Shield icon does not appear next to the owner

2. **Default Permissions**:

   - New members start with all permissions set to `false`
   - Owners must explicitly grant permissions

3. **Permission Inheritance**:

   - Enabling "Full Task Management" (`can_manage_tasks`) automatically grants all task permissions
   - If all individual task permissions are enabled, "Full Task Management" is automatically enabled

4. **Task Status Updates**:

   - Members can always update the status of tasks assigned to them, regardless of permissions
   - This is a built-in feature for task workflow

5. **Project Management**:

   - Project editing and member management remain exclusive to the owner
   - Permissions only control task-related actions

6. **Notifications**:
   - Members receive a notification when their permissions are updated
   - The notification lists all newly granted permissions

## Checking Current Permissions

### For a Specific Member

```
GET /api/project-members/{memberId}/permissions
```

### For Current User in a Project

```
GET /api/projects/{projectId}/user-permissions
```

### Get Available Permissions List

```
GET /api/project-members/available-permissions
```

## Troubleshooting

### Issue: Shield icon not appearing

- **Solution**: Make sure you are logged in as the project owner
- Check that `project.owner_id === current_user.id`

### Issue: Permission update fails

- **Solution**: Verify you're using a valid JWT token
- Ensure you're the project owner
- Check that the member exists in the project

### Issue: Changes not saving

- **Solution**: Check browser console for errors
- Verify API endpoint is accessible
- Ensure you have network connectivity

## Code References

- **Frontend Component**: `frontend/src/components/projects/ManagePermissionsModal.jsx`
- **Backend Controller**: `backend/app/controllers/ProjectMemberController.php`
- **Permission Service**: `backend/app/services/PermissionService.php`
- **Frontend Service**: `frontend/src/services/projectService.js`

## Summary

Project owners can grant permissions to team members through:

1. **UI**: Click the Shield icon next to a member → Toggle permissions → Save
2. **API**: Use `PUT /api/project-members/{id}/permissions` endpoint

The system ensures only owners can manage permissions and automatically notifies members of permission changes.
