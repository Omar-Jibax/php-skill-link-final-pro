import AdminSidebar from '@/components/admin/AdminSidebar'
import ThemeToggle from '@/components/ThemeToggle'

/**
 * AdminPageLayout
 * Wrapper component for all admin pages that includes the sidebar
 */
const AdminPageLayout = ({ children, title, headerActions }) => {
  return (
    <div className="min-h-screen bg-background flex">
      <AdminSidebar />
      
      <div className="flex-1 md:ml-72">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-white dark:bg-background/95 backdrop-blur-sm border-b border-gray-200 dark:border-border shadow-sm">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-foreground">{title}</h1>
              <div className="flex items-center gap-3">
                <ThemeToggle />
                {headerActions && headerActions}
              </div>
            </div>
          </div>
        </header>

        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  )
}

export default AdminPageLayout

