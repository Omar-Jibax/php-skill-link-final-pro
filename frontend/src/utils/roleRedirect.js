/**
 * Role-based redirect utility
 * Maps role_level to dashboard routes
 * 
 * role_level 1 = Admin → /admin
 * role_level 2 = Mentor → /dashboard (MentorDashboard)
 * role_level 3 = Student → /student/dashboard
 */

export const getDashboardPath = (user) => {
  if (!user || !user.role) {
    return '/dashboard' // Default fallback
  }

  const roleLevel = user.role.role_level

  switch (roleLevel) {
    case 1: // Admin
      return '/admin'
    case 2: // Mentor
      return '/dashboard'
    case 3: // Student
      return '/student/dashboard'
    default:
      return '/dashboard'
  }
}

export const getRoleLevel = (user) => {
  if (!user || !user.role) {
    return null
  }
  return user.role.role_level
}

export const isAdmin = (user) => {
  return getRoleLevel(user) === 1
}

export const isMentor = (user) => {
  return getRoleLevel(user) === 2
}

export const isStudent = (user) => {
  return getRoleLevel(user) === 3
}

