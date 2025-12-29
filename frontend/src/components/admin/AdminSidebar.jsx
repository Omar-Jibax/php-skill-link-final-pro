import { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Menu,
  X,
  LayoutDashboard,
  Users,
  Briefcase,
  Shield,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  User,
  ChevronRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import ThemeToggle from '@/components/ThemeToggle'
import { useAuth } from '@/hooks/useAuth'
import { getDashboardPath } from '@/utils/roleRedirect'

const AdminSidebar = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [isMounted, setIsMounted] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const hasAnimated = useRef(false)

  const menuItems = [
    {
      icon: LayoutDashboard,
      label: 'Dashboard',
      path: '/admin',
      description: 'Overview & Statistics',
    },
    {
      icon: Users,
      label: 'Users',
      path: '/admin/users',
      description: 'Manage Users',
    },
    {
      icon: Briefcase,
      label: 'Projects',
      path: '/admin/projects',
      description: 'Manage Projects',
    },
    {
      icon: Shield,
      label: 'Roles & Permissions',
      path: '/admin/roles',
      description: 'Manage Roles',
    },
    {
      icon: BarChart3,
      label: 'Analytics',
      path: '/admin/analytics',
      description: 'View Analytics',
    },
    {
      icon: Bell,
      label: 'Notifications',
      path: '/admin/notifications',
      description: 'Manage Notifications',
    },
  ]

  useEffect(() => {
    setIsMounted(true)
    // Only animate on first mount
    if (!hasAnimated.current) {
      hasAnimated.current = true
    }
  }, [])

  const isActive = (path) => {
    if (path === '/admin') {
      return location.pathname === '/admin'
    }
    return location.pathname.startsWith(path)
  }

  const handleLogout = () => {
    logout()
    const dashboardPath = getDashboardPath(user)
    navigate(dashboardPath || '/login')
  }

  // Check if we're on desktop
  const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768

  return (
    <>
      {/* Mobile Menu Button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 bg-white dark:bg-gray-800 shadow-lg md:hidden"
      >
        {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </Button>

      {/* Overlay for mobile */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar - Only use AnimatePresence for mobile */}
      {isDesktop ? (
        <aside
          className="fixed top-0 left-0 h-screen w-72 admin-sidebar z-40 shadow-xl"
          style={{ position: 'fixed' }}
        >
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="p-6 border-b border-white/10">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-white">Admin Panel</h2>
                  <p className="text-xs text-white/60 mt-1">Control Center</p>
                </div>
              </div>
              {user && (
                <div className="flex items-center gap-3 p-4 bg-white/5 rounded-xl border border-white/10 hover:bg-white/10 transition-colors">
                  <div className="relative">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg">
                      {user.profile_photo ? (
                        <img
                          src={user.profile_photo}
                          alt={user.full_name}
                          className="w-full h-full rounded-xl object-cover"
                        />
                      ) : (
                        <User className="w-6 h-6 text-white" />
                      )}
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-gray-800"></div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {user.full_name || 'Admin'}
                    </p>
                    <p className="text-xs text-white/60 truncate">
                      {user.role?.name || 'Administrator'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 space-y-1" style={{ WebkitOverflowScrolling: 'touch' }}>
              {menuItems.map((item) => {
                const Icon = item.icon
                const active = isActive(item.path)
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`
                      group relative flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200
                      ${
                        active
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                          : 'text-white/70 hover:bg-white/10 hover:text-white'
                      }
                    `}
                  >
                    {active && (
                      <div
                        className="absolute left-0 top-0 bottom-0 w-1 bg-white rounded-r-full"
                      />
                    )}
                    <div className={`
                      p-2 rounded-lg transition-colors
                      ${active ? 'bg-white/20' : 'bg-white/5 group-hover:bg-white/10'}
                    `}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-medium text-sm ${active ? 'text-white' : 'text-white/90'}`}>
                        {item.label}
                      </p>
                      <p className={`text-xs mt-0.5 ${active ? 'text-white/80' : 'text-white/50'}`}>
                        {item.description}
                      </p>
                    </div>
                    {active && (
                      <ChevronRight className="w-4 h-4 text-white/80" />
                    )}
                  </Link>
                )
              })}
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-white/10 space-y-3">
              {/* Theme Toggle */}
              <div className="flex items-center justify-between px-3 py-2.5 bg-white/5 rounded-lg border border-white/10">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                    <Settings className="w-4 h-4 text-white/70" />
                  </div>
                  <span className="text-sm font-medium text-white/80">Theme</span>
                </div>
                <ThemeToggle className="text-white" />
              </div>
              
              {/* Logout Button */}
              <Button
                variant="ghost"
                onClick={handleLogout}
                className="w-full justify-start text-white/70 hover:text-white hover:bg-red-500/20 border border-transparent hover:border-red-500/30 rounded-lg py-3 transition-all"
              >
                <div className="p-1.5 rounded-lg bg-red-500/10 mr-3">
                  <LogOut className="w-4 h-4 text-red-400" />
                </div>
                <span className="font-medium">Logout</span>
              </Button>
            </div>
          </div>
        </aside>
      ) : (
        <AnimatePresence>
          {isOpen && (
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 left-0 h-screen w-72 admin-sidebar z-40 shadow-xl"
              style={{ position: 'fixed' }}
            >
              <div className="flex flex-col h-full">
                {/* Header */}
                <div className="p-6 border-b border-white/10">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="text-xl font-bold text-white">Admin Panel</h2>
                      <p className="text-xs text-white/60 mt-1">Control Center</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setIsOpen(false)}
                      className="text-white/70 hover:text-white hover:bg-white/10"
                    >
                      <X className="w-5 h-5" />
                    </Button>
                  </div>
                  {user && (
                    <div className="flex items-center gap-3 p-4 bg-white/5 rounded-xl border border-white/10 hover:bg-white/10 transition-colors">
                      <div className="relative">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg">
                          {user.profile_photo ? (
                            <img
                              src={user.profile_photo}
                              alt={user.full_name}
                              className="w-full h-full rounded-xl object-cover"
                            />
                          ) : (
                            <User className="w-6 h-6 text-white" />
                          )}
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-gray-800"></div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {user.full_name || 'Admin'}
                        </p>
                        <p className="text-xs text-white/60 truncate">
                          {user.role?.name || 'Administrator'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 space-y-1" style={{ WebkitOverflowScrolling: 'touch' }}>
                  {menuItems.map((item) => {
                    const Icon = item.icon
                    const active = isActive(item.path)
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setIsOpen(false)}
                        className={`
                          group relative flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200
                          ${
                            active
                              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                              : 'text-white/70 hover:bg-white/10 hover:text-white'
                          }
                        `}
                      >
                        {active && (
                          <div
                            className="absolute left-0 top-0 bottom-0 w-1 bg-white rounded-r-full"
                          />
                        )}
                        <div className={`
                          p-2 rounded-lg transition-colors
                          ${active ? 'bg-white/20' : 'bg-white/5 group-hover:bg-white/10'}
                        `}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`font-medium text-sm ${active ? 'text-white' : 'text-white/90'}`}>
                            {item.label}
                          </p>
                          <p className={`text-xs mt-0.5 ${active ? 'text-white/80' : 'text-white/50'}`}>
                            {item.description}
                          </p>
                        </div>
                        {active && (
                          <ChevronRight className="w-4 h-4 text-white/80" />
                        )}
                      </Link>
                    )
                  })}
                </nav>

                {/* Footer */}
                <div className="p-4 border-t border-white/10 space-y-3">
                  {/* Theme Toggle */}
                  <div className="flex items-center justify-between px-3 py-2.5 bg-white/5 rounded-lg border border-white/10">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                        <Settings className="w-4 h-4 text-white/70" />
                      </div>
                      <span className="text-sm font-medium text-white/80">Theme</span>
                    </div>
                    <ThemeToggle className="text-white" />
                  </div>
                  
                  {/* Logout Button */}
                  <Button
                    variant="ghost"
                    onClick={handleLogout}
                    className="w-full justify-start text-white/70 hover:text-white hover:bg-red-500/20 border border-transparent hover:border-red-500/30 rounded-lg py-3 transition-all"
                  >
                    <div className="p-1.5 rounded-lg bg-red-500/10 mr-3">
                      <LogOut className="w-4 h-4 text-red-400" />
                    </div>
                    <span className="font-medium">Logout</span>
                  </Button>
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      )}
    </>
  )
}

export default AdminSidebar
