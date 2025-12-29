import { Navigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { getDashboardPath, getRoleLevel } from '@/utils/roleRedirect'

/**
 * RoleProtectedRoute Component
 * Protects routes based on role_level
 * Redirects users to their appropriate dashboard if they don't have access
 */
const RoleProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className="min-h-screen bg-background flex items-center justify-center text-white">Loading...</div>
  }

  if (!user) {
    return <Navigate to="/login" />
  }

  const userRoleLevel = getRoleLevel(user)

  // If no specific roles are required, allow access
  if (allowedRoles.length === 0) {
    return children
  }

  // Check if user's role_level is in the allowed roles
  if (allowedRoles.includes(userRoleLevel)) {
    return children
  }

  // Redirect to appropriate dashboard if access denied
  const dashboardPath = getDashboardPath(user)
  return <Navigate to={dashboardPath} replace />
}

export default RoleProtectedRoute

