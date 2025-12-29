import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { getDashboardPath } from '@/utils/roleRedirect'

/**
 * RoleBasedRedirect Component
 * Automatically redirects users to their appropriate dashboard based on role_level
 */
const RoleBasedRedirect = () => {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className="min-h-screen bg-background flex items-center justify-center text-white">Loading...</div>
  }

  if (!user) {
    return <Navigate to="/login" />
  }

  const dashboardPath = getDashboardPath(user)
  return <Navigate to={dashboardPath} replace />
}

export default RoleBasedRedirect

