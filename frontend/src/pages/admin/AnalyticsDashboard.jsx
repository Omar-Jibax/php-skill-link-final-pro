import { useState, useEffect } from 'react'
import { TrendingUp, TrendingDown, Download, Users, Briefcase, BarChart3, GraduationCap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import AdminPageLayout from '@/layouts/AdminPageLayout'
import { getDashboardStats } from '@/services/adminService'
import { showSuccess, showError } from '@/lib/toast'

const AnalyticsDashboard = () => {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('30')
  const [userFilter, setUserFilter] = useState('all')

  useEffect(() => {
    loadAnalytics()
  }, [timeRange, userFilter])

  const loadAnalytics = async () => {
    setLoading(true)
    try {
      const dashboardData = await getDashboardStats()
      console.log('Analytics Data Received:', dashboardData)
      
      if (dashboardData) {
        // Calculate users today percentage
        const usersTodayPercent = dashboardData.stats.totalUsers > 0
          ? Math.round((dashboardData.stats.newUsersToday / dashboardData.stats.totalUsers) * 100)
          : 0

        // Convert topSkills array to object format for the chart
        const topSkillsObj = {}
        let otherPercentage = 100
        if (dashboardData.skillsDistribution && dashboardData.skillsDistribution.topSkills) {
          dashboardData.skillsDistribution.topSkills.forEach((skill) => {
            if (skill.name !== 'Other') {
              topSkillsObj[skill.name.toLowerCase()] = skill.percentage
              otherPercentage -= skill.percentage
            } else {
              topSkillsObj.other = skill.percentage
            }
          })
        }
        
        // If no skills data, set defaults
        if (Object.keys(topSkillsObj).length === 0) {
          topSkillsObj.development = 0
          topSkillsObj.design = 0
          topSkillsObj.marketing = 0
          topSkillsObj.other = 0
        }

        setAnalytics({
          totalUsers: dashboardData.stats.totalUsers || 0,
          usersToday: dashboardData.stats.newUsersToday || 0,
          usersTodayPercent: usersTodayPercent,
          userGrowth: dashboardData.userGrowth?.change || 0,
          usersTodayChange: dashboardData.userGrowth?.change || 0, // Using same growth for today change
          projectsCreated: dashboardData.stats.activeProjects || 0,
          projectsGrowth: dashboardData.projectGrowth?.change || 0,
          topSkills: topSkillsObj,
          universities: {}, // No university data in database, show empty
        })
      }
    } catch (error) {
      console.error('Error loading analytics:', error)
      // Set defaults on error
      setAnalytics({
        totalUsers: 0,
        usersToday: 0,
        usersTodayPercent: 0,
        userGrowth: 0,
        usersTodayChange: 0,
        projectsCreated: 0,
        projectsGrowth: 0,
        topSkills: {
          development: 0,
          design: 0,
          marketing: 0,
          other: 0,
        },
        universities: {},
      })
    } finally {
      setLoading(false)
    }
  }

  const [chartData, setChartData] = useState([])

  useEffect(() => {
    // Load chart data from dashboard stats
    const loadChartData = async () => {
      try {
        const dashboardData = await getDashboardStats()
        if (dashboardData && dashboardData.chartData) {
          // Use the chart data from API, adjust for timeRange if needed
          const days = parseInt(timeRange)
          if (dashboardData.chartData.length >= days) {
            // Take last N days
            setChartData(dashboardData.chartData.slice(-days))
          } else {
            // Use all available data
            setChartData(dashboardData.chartData)
          }
        } else {
          setChartData([])
        }
      } catch (error) {
        console.error('Error loading chart data:', error)
        setChartData([])
      }
    }
    
    loadChartData()
  }, [timeRange])

  const handleExport = () => {
    try {
      // Prepare export data
      const exportData = {
        exportDate: new Date().toISOString(),
        timeRange: `${timeRange} days`,
        metrics: {
          totalUsers: analytics.totalUsers,
          usersToday: analytics.usersToday,
          usersTodayPercent: analytics.usersTodayPercent,
          userGrowth: analytics.userGrowth,
          projectsCreated: analytics.projectsCreated,
          projectsGrowth: analytics.projectsGrowth,
          universities: Object.keys(analytics.universities).length,
        },
        userGrowthChart: chartData.map((value, index) => ({
          day: index + 1,
          users: value,
        })),
        skillsDistribution: Object.entries(analytics.topSkills).map(([skill, percentage]) => ({
          skill: skill.charAt(0).toUpperCase() + skill.slice(1),
          percentage: typeof percentage === 'number' ? percentage.toFixed(1) : 0,
        })),
        universities: Object.entries(analytics.universities).map(([university, percentage]) => ({
          university,
          percentage,
        })),
      }

      // Create CSV content
      let csvContent = 'Analytics Dashboard Export\n'
      csvContent += `Export Date: ${new Date().toLocaleString()}\n`
      csvContent += `Time Range: Last ${timeRange} days\n\n`

      // Metrics section
      csvContent += 'KEY METRICS\n'
      csvContent += 'Metric,Value,Change\n'
      csvContent += `Total Users,${exportData.metrics.totalUsers},${exportData.metrics.userGrowth >= 0 ? '+' : ''}${exportData.metrics.userGrowth.toFixed(1)}%\n`
      csvContent += `Users Today,${exportData.metrics.usersToday} (${exportData.metrics.usersTodayPercent}% of total),${exportData.metrics.userGrowth >= 0 ? '+' : ''}${exportData.metrics.userGrowth.toFixed(1)}%\n`
      csvContent += `Projects Created,${exportData.metrics.projectsCreated},${exportData.metrics.projectsGrowth >= 0 ? '+' : ''}${exportData.metrics.projectsGrowth.toFixed(1)}%\n`
      csvContent += `Universities,${exportData.metrics.universities},-\n\n`

      // User Growth Chart data
      if (exportData.userGrowthChart.length > 0) {
        csvContent += 'USER GROWTH OVER TIME\n'
        csvContent += 'Day,Users\n'
        exportData.userGrowthChart.forEach((item) => {
          csvContent += `${item.day},${item.users}\n`
        })
        csvContent += '\n'
      }

      // Skills Distribution
      if (exportData.skillsDistribution.length > 0) {
        csvContent += 'TOP SKILLS DISTRIBUTION\n'
        csvContent += 'Skill,Percentage\n'
        exportData.skillsDistribution.forEach((item) => {
          csvContent += `${item.skill},${item.percentage}%\n`
        })
        csvContent += '\n'
      }

      // Universities Distribution
      if (exportData.universities.length > 0) {
        csvContent += 'UNIVERSITIES DISTRIBUTION\n'
        csvContent += 'University,Percentage\n'
        exportData.universities.forEach((item) => {
          csvContent += `${item.university},${item.percentage}%\n`
        })
      }

      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', `analytics-export-${new Date().toISOString().split('T')[0]}.csv`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      showSuccess('Analytics data exported successfully!')
    } catch (error) {
      console.error('Error exporting analytics:', error)
      showError('Failed to export analytics data')
    }
  }

  // Don't show loading screen to prevent layout shift - render content immediately
  if (!analytics) {
    return (
      <AdminPageLayout title="Analytics Dashboard">
        <div className="text-center py-12 text-gray-500 dark:text-foreground/70">Loading analytics...</div>
      </AdminPageLayout>
    )
  }

  return (
    <AdminPageLayout
      title="Analytics Dashboard"
      headerActions={
        <div className="flex items-center gap-2">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-1.5 bg-white dark:bg-background border border-gray-200 dark:border-border rounded-md text-gray-900 dark:text-foreground text-sm"
          >
            <option value="7">Last 7 Days</option>
            <option value="30">Last 30 Days</option>
            <option value="90">Last 90 Days</option>
          </select>
          <Button 
            variant="outline" 
            className="border-gray-200 dark:border-border hover:bg-gray-50 dark:hover:bg-gray-800"
            onClick={handleExport}
          >
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="admin-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-blue-100 dark:bg-blue-500/20 rounded-lg">
                  <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div className={`flex items-center gap-1 ${analytics.userGrowth >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  {analytics.userGrowth >= 0 ? (
                    <TrendingUp className="w-4 h-4" />
                  ) : (
                    <TrendingDown className="w-4 h-4" />
                  )}
                  <span className="text-sm font-semibold">
                    {analytics.userGrowth >= 0 ? '+' : ''}{analytics.userGrowth.toFixed(1)}%
                  </span>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Total Users</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-foreground">
                  {analytics.totalUsers.toLocaleString()}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="admin-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-green-100 dark:bg-green-500/20 rounded-lg">
                  <Users className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
                <div className={`flex items-center gap-1 ${analytics.usersTodayChange >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  {analytics.usersTodayChange >= 0 ? (
                    <TrendingUp className="w-4 h-4" />
                  ) : (
                    <TrendingDown className="w-4 h-4" />
                  )}
                  <span className="text-sm font-semibold">
                    {analytics.usersTodayChange >= 0 ? '+' : ''}{analytics.usersTodayChange.toFixed(1)}%
                  </span>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Users Today</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-foreground">{analytics.usersToday}</p>
                <p className="text-xs text-gray-500 dark:text-foreground/50 mt-1">{analytics.usersTodayPercent}% of total</p>
              </div>
            </CardContent>
          </Card>

          <Card className="admin-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-purple-100 dark:bg-purple-500/20 rounded-lg">
                  <Briefcase className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                </div>
                <div className={`flex items-center gap-1 ${analytics.projectsGrowth >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  {analytics.projectsGrowth >= 0 ? (
                    <TrendingUp className="w-4 h-4" />
                  ) : (
                    <TrendingDown className="w-4 h-4" />
                  )}
                  <span className="text-sm font-semibold">
                    {analytics.projectsGrowth >= 0 ? '+' : ''}{analytics.projectsGrowth.toFixed(1)}%
                  </span>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Projects Created</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-foreground">{analytics.projectsCreated}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="admin-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-orange-100 dark:bg-orange-500/20 rounded-lg">
                  <GraduationCap className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-foreground/70 mb-1">Universities</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-foreground">
                  {Object.keys(analytics.universities).length}
                </p>
                <p className="text-xs text-gray-500 dark:text-foreground/50 mt-1">Active institutions</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* User Growth Chart */}
          <Card className="admin-card">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                User Growth Over Time
              </CardTitle>
              <p className="text-sm text-gray-500 dark:text-foreground/70 mt-1">Last {timeRange} days</p>
            </CardHeader>
            <CardContent>
              {chartData.length > 0 ? (
                <div className="h-64 relative">
                  <svg className="w-full h-full" viewBox="0 0 400 200" preserveAspectRatio="none">
                    {/* Grid lines */}
                    {[0, 1, 2, 3, 4].map((i) => (
                      <line
                        key={i}
                        x1="0"
                        y1={40 + i * 40}
                        x2="400"
                        y2={40 + i * 40}
                        stroke="currentColor"
                        strokeWidth="0.5"
                        className="text-gray-200 dark:text-gray-700"
                      />
                    ))}
                    {(
                    <>
                      {/* Chart line */}
                      <polyline
                        points={(() => {
                          const minValue = Math.min(...chartData)
                          const maxValue = Math.max(...chartData)
                          const range = maxValue - minValue || 1
                          const padding = range * 0.1
                          const adjustedMin = Math.max(0, minValue - padding)
                          const adjustedMax = maxValue + padding
                          const adjustedRange = adjustedMax - adjustedMin || 1
                          
                          return chartData.map((value, index) => {
                            const x = chartData.length > 1 ? (index / (chartData.length - 1)) * 380 + 20 : 20
                            const y = 180 - ((value - adjustedMin) / adjustedRange) * 140
                            return `${x},${y}`
                          }).join(' ')
                        })()}
                        fill="none"
                        stroke="hsl(217.2, 91.2%, 59.8%)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {/* Area fill */}
                      <polygon
                        points={(() => {
                          const minValue = Math.min(...chartData)
                          const maxValue = Math.max(...chartData)
                          const range = maxValue - minValue || 1
                          const padding = range * 0.1
                          const adjustedMin = Math.max(0, minValue - padding)
                          const adjustedMax = maxValue + padding
                          const adjustedRange = adjustedMax - adjustedMin || 1
                          
                          return `20,180 ${chartData.map((value, index) => {
                            const x = chartData.length > 1 ? (index / (chartData.length - 1)) * 380 + 20 : 20
                            const y = 180 - ((value - adjustedMin) / adjustedRange) * 140
                            return `${x},${y}`
                          }).join(' ')} 380,180`
                        })()}
                        fill="url(#gradient)"
                        opacity="0.3"
                      />
                    </>
                    )}
                    <defs>
                      <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="hsl(217.2, 91.2%, 59.8%)" />
                        <stop offset="100%" stopColor="hsl(217.2, 91.2%, 59.8%)" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-gray-500 dark:text-foreground/50">
                  No chart data available
                </div>
              )}
            </CardContent>
          </Card>

          {/* Top Skills Distribution */}
          <Card className="admin-card">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                Top Skills Distribution
              </CardTitle>
              <p className="text-sm text-gray-500 dark:text-foreground/70 mt-1">Most popular skills</p>
            </CardHeader>
            <CardContent>
              {analytics.topSkills && Object.keys(analytics.topSkills).length > 0 ? (
                <div className="flex items-center justify-center mb-6">
                  <div className="relative w-40 h-40">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle
                        cx="80"
                        cy="80"
                        r="70"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="14"
                        className="text-gray-200 dark:text-gray-700"
                      />
                      {(() => {
                        let cumulativePercentage = 0
                        const colors = ['blue', 'green', 'purple', 'orange', 'gray']
                        const colorMap = {
                          blue: 'text-blue-500',
                          green: 'text-green-500',
                          purple: 'text-purple-500',
                          orange: 'text-orange-500',
                          gray: 'text-gray-400',
                        }
                        const circumference = 2 * Math.PI * 70
                        
                        return Object.entries(analytics.topSkills).map(([skillName, percentage], index) => {
                          const percentageValue = typeof percentage === 'number' ? percentage : 0
                          const percentageDecimal = percentageValue / 100
                          const currentStart = cumulativePercentage
                          cumulativePercentage += percentageDecimal
                          
                          return (
                            <circle
                              key={skillName}
                              cx="80"
                              cy="80"
                              r="70"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="14"
                              strokeDasharray={`${circumference * percentageDecimal} ${circumference}`}
                              strokeDashoffset={-circumference * currentStart}
                              className={colorMap[colors[index % colors.length]] || 'text-gray-500'}
                              strokeLinecap="round"
                            />
                          )
                        })
                      })()}
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-gray-900 dark:text-foreground">
                          {Object.values(analytics.topSkills).reduce((sum, val) => sum + (typeof val === 'number' ? val : 0), 0).toFixed(0)}%
                        </p>
                        <p className="text-xs text-gray-500 dark:text-foreground/50">Total</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center mb-6 h-40">
                  <p className="text-gray-500 dark:text-foreground/50 text-sm">No skills data available</p>
                </div>
              )}
              <div className="space-y-3">
                {analytics.topSkills && Object.keys(analytics.topSkills).length > 0 ? (
                  Object.entries(analytics.topSkills).map(([skillName, percentage], index) => {
                    const colors = ['blue', 'green', 'purple', 'orange', 'gray']
                    const colorMap = {
                      blue: 'bg-blue-500',
                      green: 'bg-green-500',
                      purple: 'bg-purple-500',
                      orange: 'bg-orange-500',
                      gray: 'bg-gray-400',
                    }
                    const color = colors[index % colors.length]
                    
                    return (
                      <div key={skillName} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={`w-3 h-3 ${colorMap[color] || 'bg-gray-400'} rounded-full`} />
                          <span className="text-sm font-medium text-gray-700 dark:text-foreground capitalize">
                            {skillName}
                          </span>
                        </div>
                        <span className="text-sm font-semibold text-gray-900 dark:text-foreground">
                          {typeof percentage === 'number' ? percentage.toFixed(1) : 0}%
                        </span>
                      </div>
                    )
                  })
                ) : (
                  <div className="text-center py-4 text-gray-500 dark:text-foreground/50 text-sm">
                    No skills data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Distribution by University */}
        {analytics.universities && Object.keys(analytics.universities).length > 0 ? (
          <Card className="admin-card">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                Distribution by University
              </CardTitle>
              <p className="text-sm text-gray-500 dark:text-foreground/70 mt-1">User distribution across institutions</p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(analytics.universities).map(([university, percentage]) => (
                  <div key={university}>
                    <div className="flex justify-between items-center text-sm mb-2">
                      <div className="flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-gray-400" />
                        <span className="font-medium text-gray-900 dark:text-foreground">{university}</span>
                      </div>
                      <span className="font-semibold text-gray-900 dark:text-foreground">{percentage}%</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-secondary rounded-full h-3">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </AdminPageLayout>
  )
}

export default AnalyticsDashboard
