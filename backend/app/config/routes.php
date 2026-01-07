<?php

/**
 * API Routes Configuration
 */

return [
    // Auth routes
    'POST /api/auth/register' => 'AuthController@register',
    'POST /api/auth/login' => 'AuthController@login',
    'POST /api/auth/logout' => 'AuthController@logout',
    'GET /api/auth/me' => 'AuthController@me',

    // User routes
    'GET /api/users' => 'UserController@index',
    'GET /api/users/{id}' => 'UserController@show',
    'POST /api/users' => 'UserController@create',
    'PUT /api/users/{id}' => 'UserController@update',
    'DELETE /api/users/{id}' => 'UserController@delete',
    'POST /api/users/{id}/photo' => 'UserController@uploadPhoto',

    // Product routes
    'GET /api/products' => 'ProductController@index',
    'GET /api/products/{id}' => 'ProductController@show',
    'POST /api/products' => 'ProductController@create',
    'PUT /api/products/{id}' => 'ProductController@update',
    'DELETE /api/products/{id}' => 'ProductController@delete',

    // Role routes
    'GET /api/roles' => 'RoleController@index',
    'GET /api/roles/{id}' => 'RoleController@show',
    'POST /api/roles' => 'RoleController@create',
    'PUT /api/roles/{id}' => 'RoleController@update',
    'DELETE /api/roles/{id}' => 'RoleController@delete',

    // Skill routes
    'GET /api/skills' => 'SkillController@index',
    'GET /api/skills/{id}' => 'SkillController@show',
    'POST /api/skills' => 'SkillController@create',
    'PUT /api/skills/{id}' => 'SkillController@update',
    'DELETE /api/skills/{id}' => 'SkillController@delete',

    // UserSkill routes
    'GET /api/user-skills' => 'UserSkillController@index',
    'GET /api/user-skills/{id}' => 'UserSkillController@show',
    'GET /api/user-skills/user/{userId}' => 'UserSkillController@getByUser',
    'GET /api/user-skills/skill/{skillId}' => 'UserSkillController@getBySkill',
    'POST /api/user-skills' => 'UserSkillController@create',
    'PUT /api/user-skills/{id}' => 'UserSkillController@update',
    'PUT /api/user-skills/{userId}/skill/{skillId}/capacity' => 'UserSkillController@updateCapacity',
    'GET /api/user-skills/{userId}/skill/{skillId}/capacity' => 'UserSkillController@getCapacityStats',
    'DELETE /api/user-skills/{id}' => 'UserSkillController@delete',

    // UserInterest routes
    'GET /api/user-interests' => 'UserInterestController@index',
    'GET /api/user-interests/{id}' => 'UserInterestController@show',
    'GET /api/user-interests/user/{userId}' => 'UserInterestController@getByUser',
    'GET /api/user-interests/skill/{skillId}' => 'UserInterestController@getBySkill',
    'POST /api/user-interests' => 'UserInterestController@create',
    'PUT /api/user-interests/{id}' => 'UserInterestController@update',
    'DELETE /api/user-interests/{id}' => 'UserInterestController@delete',

    // UserSocialLink routes
    'GET /api/user-social-links' => 'UserSocialLinkController@index',
    'GET /api/user-social-links/{id}' => 'UserSocialLinkController@show',
    'GET /api/user-social-links/user/{userId}' => 'UserSocialLinkController@getByUser',
    'GET /api/user-social-links/platform/{platform}' => 'UserSocialLinkController@getByPlatform',
    'POST /api/user-social-links' => 'UserSocialLinkController@create',
    'PUT /api/user-social-links/{id}' => 'UserSocialLinkController@update',
    'DELETE /api/user-social-links/{id}' => 'UserSocialLinkController@delete',

    // UserNotificationSettings routes
    'GET /api/user-notification-settings' => 'UserNotificationSettingsController@index',
    'GET /api/user-notification-settings/{id}' => 'UserNotificationSettingsController@show',
    'GET /api/user-notification-settings/user/{userId}' => 'UserNotificationSettingsController@getByUser',
    'POST /api/user-notification-settings' => 'UserNotificationSettingsController@create',
    'POST /api/user-notification-settings/upsert' => 'UserNotificationSettingsController@upsert',
    'PUT /api/user-notification-settings/{id}' => 'UserNotificationSettingsController@update',
    'PUT /api/user-notification-settings/user/{userId}' => 'UserNotificationSettingsController@updateByUser',
    'DELETE /api/user-notification-settings/{id}' => 'UserNotificationSettingsController@delete',

    // UserPrivacySettings routes
    'GET /api/user-privacy-settings' => 'UserPrivacySettingsController@index',
    'GET /api/user-privacy-settings/{id}' => 'UserPrivacySettingsController@show',
    'GET /api/user-privacy-settings/user/{userId}' => 'UserPrivacySettingsController@getByUser',
    'POST /api/user-privacy-settings' => 'UserPrivacySettingsController@create',
    'POST /api/user-privacy-settings/upsert' => 'UserPrivacySettingsController@upsert',
    'PUT /api/user-privacy-settings/{id}' => 'UserPrivacySettingsController@update',
    'PUT /api/user-privacy-settings/user/{userId}' => 'UserPrivacySettingsController@updateByUser',
    'DELETE /api/user-privacy-settings/{id}' => 'UserPrivacySettingsController@delete',

    // Connection routes
    'GET /api/connections' => 'ConnectionController@index',
    'GET /api/connections/{id}' => 'ConnectionController@show',
    'GET /api/connections/user/{userId}' => 'ConnectionController@getByUser',
    'GET /api/connections/pending/{userId}' => 'ConnectionController@getPending',
    'GET /api/connections/accepted/{userId}' => 'ConnectionController@getAccepted',
    'POST /api/connections' => 'ConnectionController@create',
    'PUT /api/connections/{id}' => 'ConnectionController@update',
    'PUT /api/connections/{id}/accept' => 'ConnectionController@accept',
    'PUT /api/connections/{id}/reject' => 'ConnectionController@reject',
    'DELETE /api/connections/{id}' => 'ConnectionController@delete',

    // Match routes
    'GET /api/matches' => 'MatchController@index',
    'GET /api/matches/{id}' => 'MatchController@show',
    'GET /api/matches/user/{userId}' => 'MatchController@getByUser',
    'GET /api/matches/user/{userId}/type/{matchType}' => 'MatchController@getByUserAndType',
    'GET /api/matches/user/{userId}/top/{matchType}' => 'MatchController@getTopMatches',
    'POST /api/matches/calculate-skills/{userId}' => 'MatchController@calculateSkills',
    'POST /api/matches/calculate-interests/{userId}' => 'MatchController@calculateInterests',
    'POST /api/matches' => 'MatchController@create',
    'PUT /api/matches/{id}' => 'MatchController@update',
    'DELETE /api/matches/{id}' => 'MatchController@delete',

    // Project routes
    'GET /api/projects' => 'ProjectController@index',
    'GET /api/projects/{id}' => 'ProjectController@show',
    'GET /api/projects/{id}/skills-progress' => 'ProjectController@getSkillsProgress',
    'GET /api/projects/{id}/messages' => 'ProjectController@getMessages',
    'POST /api/projects/{id}/messages' => 'ProjectController@createMessage',
    'GET /api/projects/{id}/files' => 'ProjectController@getProjectFiles',
    'POST /api/projects/{id}/files' => 'ProjectController@uploadProjectFile',
    'DELETE /api/projects/{id}/files/{fileId}' => 'ProjectController@deleteProjectFile',
    'GET /api/projects/owner/{ownerId}' => 'ProjectController@getByOwner',
    'GET /api/projects/status/{status}' => 'ProjectController@getByStatus',
    'GET /api/projects/visibility/{visibility}' => 'ProjectController@getByVisibility',
    'GET /api/projects/public' => 'ProjectController@getPublic',
    'POST /api/projects' => 'ProjectController@create',
    'PUT /api/projects/{id}' => 'ProjectController@update',
    'DELETE /api/projects/{id}' => 'ProjectController@delete',

    // ProjectMember routes
    'GET /api/project-members' => 'ProjectMemberController@index',
    'GET /api/project-members/available-permissions' => 'ProjectMemberController@getAvailablePermissions',
    'GET /api/project-members/{id}' => 'ProjectMemberController@show',
    'GET /api/project-members/{id}/permissions' => 'ProjectMemberController@getPermissions',
    'PUT /api/project-members/{id}/permissions' => 'ProjectMemberController@updatePermissions',
    'GET /api/project-members/project/{projectId}' => 'ProjectMemberController@getByProject',
    'GET /api/project-members/user/{userId}' => 'ProjectMemberController@getByUser',
    'GET /api/project-members/role/{role}' => 'ProjectMemberController@getByRole',
    'GET /api/project-members/project/{projectId}/role/{role}' => 'ProjectMemberController@getByProjectAndRole',
    'POST /api/project-members' => 'ProjectMemberController@create',
    'PUT /api/project-members/{id}' => 'ProjectMemberController@update',
    'DELETE /api/project-members/{id}' => 'ProjectMemberController@delete',
    
    // Project user permissions (current user's permissions for a project)
    'GET /api/projects/{projectId}/user-permissions' => 'ProjectMemberController@getUserPermissionsForProject',

    // ProjectInvitation routes
    'GET /api/project-invitations' => 'ProjectInvitationController@index',
    'GET /api/project-invitations/{id}' => 'ProjectInvitationController@show',
    'GET /api/project-invitations/project/{projectId}' => 'ProjectInvitationController@getByProject',
    'GET /api/project-invitations/sender/{senderId}' => 'ProjectInvitationController@getBySender',
    'GET /api/project-invitations/receiver/{receiverId}' => 'ProjectInvitationController@getByReceiver',
    'GET /api/project-invitations/receiver/{receiverId}/pending' => 'ProjectInvitationController@getPendingByReceiver',
    'GET /api/project-invitations/status/{status}' => 'ProjectInvitationController@getByStatus',
    'POST /api/project-invitations' => 'ProjectInvitationController@create',
    'PUT /api/project-invitations/{id}' => 'ProjectInvitationController@update',
    'PUT /api/project-invitations/{id}/accept' => 'ProjectInvitationController@accept',
    'PUT /api/project-invitations/{id}/reject' => 'ProjectInvitationController@reject',
    'DELETE /api/project-invitations/{id}' => 'ProjectInvitationController@delete',

    // ProjectSkill routes
    'GET /api/project-skills' => 'ProjectSkillController@index',
    'GET /api/project-skills/{id}' => 'ProjectSkillController@show',
    'GET /api/project-skills/project/{projectId}' => 'ProjectSkillController@getByProject',
    'GET /api/project-skills/skill/{skillId}' => 'ProjectSkillController@getBySkill',
    'POST /api/project-skills' => 'ProjectSkillController@create',
    'DELETE /api/project-skills/{id}' => 'ProjectSkillController@delete',
    'DELETE /api/project-skills/project/{projectId}/skill/{skillId}' => 'ProjectSkillController@deleteByProjectAndSkill',

    // Notification routes
    'GET /api/notifications' => 'NotificationController@index',
    'GET /api/notifications/{id}' => 'NotificationController@show',
    'GET /api/notifications/user/{userId}' => 'NotificationController@getByUser',
    'GET /api/notifications/user/{userId}/unread' => 'NotificationController@getUnreadByUser',
    'GET /api/notifications/user/{userId}/read' => 'NotificationController@getReadByUser',
    'GET /api/notifications/user/{userId}/unread-count' => 'NotificationController@getUnreadCount',
    'GET /api/notifications/type/{type}' => 'NotificationController@getByType',
    'POST /api/notifications' => 'NotificationController@create',
    'POST /api/notifications/bulk' => 'NotificationController@createBulk',
    'PUT /api/notifications/{id}' => 'NotificationController@update',
    'PUT /api/notifications/{id}/read' => 'NotificationController@markAsRead',
    'PUT /api/notifications/user/{userId}/read-all' => 'NotificationController@markAllAsRead',
    'DELETE /api/notifications/{id}' => 'NotificationController@delete',
    
    // Task routes
    'GET /api/tasks' => 'TaskController@index',
    'GET /api/tasks/{id}' => 'TaskController@show',
    'GET /api/tasks/project/{projectId}' => 'TaskController@getByProject',
    'GET /api/tasks/status/{status}' => 'TaskController@getByStatus',
    'GET /api/tasks/priority/{priority}' => 'TaskController@getByPriority',
    'GET /api/tasks/user/{userId}/completed-count' => 'TaskController@getCompletedCountByUser',
    'POST /api/tasks' => 'TaskController@create',
    'PUT /api/tasks/{id}' => 'TaskController@update',
    'DELETE /api/tasks/{id}' => 'TaskController@delete',

    // Session routes
    'GET /api/sessions' => 'SessionController@index',
    'GET /api/sessions/{id}' => 'SessionController@show',
    'GET /api/sessions/mentor/{mentorId}' => 'SessionController@getByMentor',
    'GET /api/sessions/mentor/{mentorId}/active' => 'SessionController@getActive',
    'GET /api/sessions/mentor/{mentorId}/upcoming' => 'SessionController@getUpcoming',
    'GET /api/sessions/mentee/{menteeId}' => 'SessionController@getByMentee',
    'POST /api/sessions' => 'SessionController@create',
    'PUT /api/sessions/{id}' => 'SessionController@update',
    'DELETE /api/sessions/{id}' => 'SessionController@delete',

    // Review routes
    'GET /api/reviews' => 'ReviewController@index',
    'GET /api/reviews/{id}' => 'ReviewController@show',
    'GET /api/reviews/mentor/{mentorId}' => 'ReviewController@getByMentor',
    'GET /api/reviews/mentor/{mentorId}/average-rating' => 'ReviewController@getAverageRating',
    'GET /api/reviews/mentor/{mentorId}/count' => 'ReviewController@getReviewCount',
    'GET /api/reviews/mentee/{menteeId}' => 'ReviewController@getByMentee',
    'POST /api/reviews' => 'ReviewController@create',
    'PUT /api/reviews/{id}' => 'ReviewController@update',
    'DELETE /api/reviews/{id}' => 'ReviewController@delete',

    // Admin routes
    'GET /api/admin/dashboard' => 'AdminController@getDashboard',
    'GET /api/admin/analytics' => 'AdminController@getAnalytics',
    'GET /api/admin/users/stats' => 'AdminController@getUserStats',
    'GET /api/admin/settings' => 'AdminController@getSettings',
    'PUT /api/admin/settings' => 'AdminController@updateSettings',

    // Debug routes (WARNING: Disable in production!)
    'GET /api/debug/session' => 'DebugController@viewSession',
    'GET /api/debug/cookies' => 'DebugController@viewCookies',
    'GET /api/debug/auth' => 'DebugController@viewAuth',
    'GET /api/debug/all' => 'DebugController@viewAll',
];
