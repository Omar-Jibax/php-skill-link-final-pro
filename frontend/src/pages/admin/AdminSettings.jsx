import { useState, useEffect } from 'react'
import { CheckCircle, Globe, UserPlus, Key, Save, AlertCircle, Loader2, Eye, EyeOff, Info } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import AdminPageLayout from '@/layouts/AdminPageLayout'
import { getSettings, updateSettings, getRoles } from '@/services/adminService'

const AdminSettings = () => {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [error, setError] = useState(null)
  const [emailVerification, setEmailVerification] = useState(true)
  const [welcomeEmail, setWelcomeEmail] = useState(true)
  const [roles, setRoles] = useState([])
  const [showApiKeys, setShowApiKeys] = useState({
    google_sso: false,
    fresh_google: false,
    video_conferencing: false,
  })

  const { register, handleSubmit, setValue, watch } = useForm({
    defaultValues: {
      platform_name: 'Collaborate Student Platform',
      language: 'en-US',
      default_role: 'student',
      google_sso_key: '',
      fresh_google_key: '',
      video_conferencing_key: '',
    },
  })

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    setLoading(true)
    setError(null)
    try {
      // Load settings and roles in parallel
      const [settings, rolesData] = await Promise.all([
        getSettings(),
        getRoles(),
      ])
      
      if (settings) {
        setValue('platform_name', settings.platform_name || 'Student Skill Link')
        setValue('language', settings.language || 'en-US')
        setValue('default_role', settings.default_role || 'student')
        setValue('google_sso_key', settings.google_sso_key || '')
        setValue('fresh_google_key', settings.fresh_google_key || '')
        setValue('video_conferencing_key', settings.video_conferencing_key || '')
        setEmailVerification(settings.require_email_verification !== false)
        setWelcomeEmail(settings.send_welcome_email !== false)
      }
      
      // Set roles for dropdown
      if (rolesData && Array.isArray(rolesData)) {
        setRoles(rolesData)
      }
    } catch (error) {
      console.error('Error loading settings:', error)
      // Don't show technical errors to users - just use defaults
      // Settings will work with default values even if table doesn't exist
      setValue('platform_name', 'Student Skill Link')
      setValue('language', 'en-US')
      setValue('default_role', 'student')
      setValue('google_sso_key', '')
      setValue('fresh_google_key', '')
      setValue('video_conferencing_key', '')
      setEmailVerification(true)
      setWelcomeEmail(true)
    } finally {
      setLoading(false)
    }
  }

  const onSubmit = async (data) => {
    setSaving(true)
    setError(null)
    setShowSuccess(false)
    
    try {
      // Validate required fields
      if (!data.platform_name || data.platform_name.trim() === '') {
        setError('Platform name is required')
        setSaving(false)
        return
      }
      
      await updateSettings({
        ...data,
        require_email_verification: emailVerification,
        send_welcome_email: welcomeEmail,
      })
      
      setShowSuccess(true)
      setTimeout(() => setShowSuccess(false), 5000)
      
      // Reload settings to get updated values
      await loadSettings()
    } catch (error) {
      console.error('Error saving settings:', error)
      
      // Hide technical database errors from users
      const errorMessage = error.message || ''
      if (errorMessage.includes('table does not exist') || errorMessage.includes('database migration')) {
        setError('Settings cannot be saved. Please contact your system administrator to set up the database.')
      } else {
        setError('Failed to save settings. Please try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <AdminPageLayout title="Admin Settings">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-400" />
          <span className="ml-3 text-gray-600 dark:text-foreground/70">Loading settings...</span>
        </div>
      </AdminPageLayout>
    )
  }

  return (
    <AdminPageLayout title="Admin Settings">
      {/* Success Message */}
      {showSuccess && (
        <div className="mb-6 bg-green-50 dark:bg-green-500/20 border border-green-200 dark:border-green-500/50 rounded-lg p-4 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0" />
          <p className="text-green-800 dark:text-green-300 font-medium">Settings saved successfully.</p>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-6 bg-red-50 dark:bg-red-500/20 border border-red-200 dark:border-red-500/50 rounded-lg p-4 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" />
          <p className="text-red-800 dark:text-red-300 font-medium">{error}</p>
          <button
            onClick={() => setError(null)}
            className="ml-auto text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
          >
            ×
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Platform Details */}
        <Card className="admin-card">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-500/20 rounded-lg">
                <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                Platform Details
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                Platform Name
              </label>
              <Input
                {...register('platform_name', {
                  required: 'Platform name is required',
                  minLength: {
                    value: 3,
                    message: 'Platform name must be at least 3 characters',
                  },
                  maxLength: {
                    value: 100,
                    message: 'Platform name must be less than 100 characters',
                  },
                })}
                className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground focus:ring-2 focus:ring-blue-500"
                placeholder="Enter platform name"
              />
              {watch('platform_name') && watch('platform_name').length > 0 && (
                <p className="text-xs text-gray-500 dark:text-foreground/50 mt-1">
                  {watch('platform_name').length}/100 characters
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                Select Language
              </label>
              <select
                {...register('language')}
                className="w-full bg-white dark:bg-background border border-gray-200 dark:border-border rounded-md px-3 py-2 text-gray-900 dark:text-foreground"
              >
                <option value="en-US">English (United States)</option>
                <option value="en-GB">English (United Kingdom)</option>
                <option value="es-ES">Spanish (Spain)</option>
                <option value="fr-FR">French (France)</option>
                <option value="de-DE">German (Germany)</option>
                <option value="zh-CN">Chinese (Simplified)</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* New User Defaults */}
        <Card className="admin-card">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 dark:bg-green-500/20 rounded-lg">
                <UserPlus className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                New User Defaults
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-foreground mb-2">
                Default Role
              </label>
              <select
                {...register('default_role')}
                className="w-full bg-white dark:bg-background border border-gray-200 dark:border-border rounded-md px-3 py-2 text-gray-900 dark:text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={roles.length === 0}
              >
                {roles.length > 0 ? (
                  roles.map((role) => (
                    <option key={role.id} value={role.name?.toLowerCase() || 'student'}>
                      {role.name || 'Student'}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="student">Student</option>
                    <option value="mentor">Mentor</option>
                    <option value="admin">Administrator</option>
                  </>
                )}
              </select>
              {roles.length === 0 && (
                <p className="text-xs text-gray-500 dark:text-foreground/50 mt-1">
                  Loading roles...
                </p>
              )}
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-secondary/30 rounded-lg border border-gray-200 dark:border-border">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-foreground mb-1">
                  Require Email Verification
                </p>
                <p className="text-xs text-gray-500 dark:text-foreground/70">
                  New users must verify their email before accessing the platform
                </p>
              </div>
              <Switch checked={emailVerification} onCheckedChange={setEmailVerification} />
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-secondary/30 rounded-lg border border-gray-200 dark:border-border">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-foreground mb-1">
                  Send Welcome Email
                </p>
                <p className="text-xs text-gray-500 dark:text-foreground/70">
                  Automatically send welcome email to new users
                </p>
              </div>
              <Switch checked={welcomeEmail} onCheckedChange={setWelcomeEmail} />
            </div>
          </CardContent>
        </Card>

        {/* Integrations */}
        <Card className="admin-card">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-500/20 rounded-lg">
                <Key className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <CardTitle className="text-lg font-semibold text-gray-900 dark:text-foreground">
                Integrations
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Google SSO API Key */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-foreground">
                  Google SSO API Key
                </label>
                <div className="group relative">
                  <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-64 p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                    Used for Google Single Sign-On authentication. Get your API key from Google Cloud Console.
                  </div>
                </div>
              </div>
              <div className="relative">
                <Input
                  type={showApiKeys.google_sso ? 'text' : 'password'}
                  {...register('google_sso_key')}
                  placeholder="Enter Google SSO API Key"
                  className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground placeholder:text-gray-400 dark:placeholder:text-foreground/50 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKeys({ ...showApiKeys, google_sso: !showApiKeys.google_sso })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  {showApiKeys.google_sso ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {watch('google_sso_key') && watch('google_sso_key').length > 0 && (
                <p className="text-xs text-gray-500 dark:text-foreground/50 mt-1">
                  {watch('google_sso_key').length > 0 ? '✓ Key entered' : 'No key entered'}
                </p>
              )}
            </div>

            {/* Fresh Google API Key */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-foreground">
                  Fresh Google API Key
                </label>
                <div className="group relative">
                  <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-64 p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                    Used for Google Fresh API integrations. Configure in Google Cloud Platform.
                  </div>
                </div>
              </div>
              <div className="relative">
                <Input
                  type={showApiKeys.fresh_google ? 'text' : 'password'}
                  {...register('fresh_google_key')}
                  placeholder="Enter Fresh Google API Key"
                  className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground placeholder:text-gray-400 dark:placeholder:text-foreground/50 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKeys({ ...showApiKeys, fresh_google: !showApiKeys.fresh_google })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  {showApiKeys.fresh_google ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {watch('fresh_google_key') && watch('fresh_google_key').length > 0 && (
                <p className="text-xs text-gray-500 dark:text-foreground/50 mt-1">
                  {watch('fresh_google_key').length > 0 ? '✓ Key entered' : 'No key entered'}
                </p>
              )}
            </div>

            {/* Video Conferencing API Key */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-foreground">
                  Video Conferencing API Key
                </label>
                <div className="group relative">
                  <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-help" />
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-64 p-2 bg-gray-900 dark:bg-gray-800 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                    Used for video conferencing integrations (Zoom, Google Meet, etc.). Get your API key from your video conferencing provider.
                  </div>
                </div>
              </div>
              <div className="relative">
                <Input
                  type={showApiKeys.video_conferencing ? 'text' : 'password'}
                  {...register('video_conferencing_key')}
                  placeholder="Enter Video Conferencing API Key"
                  className="bg-white dark:bg-background border-gray-200 dark:border-border text-gray-900 dark:text-foreground placeholder:text-gray-400 dark:placeholder:text-foreground/50 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKeys({ ...showApiKeys, video_conferencing: !showApiKeys.video_conferencing })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  {showApiKeys.video_conferencing ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {watch('video_conferencing_key') && watch('video_conferencing_key').length > 0 && (
                <p className="text-xs text-gray-500 dark:text-foreground/50 mt-1">
                  {watch('video_conferencing_key').length > 0 ? '✓ Key entered' : 'No key entered'}
                </p>
              )}
            </div>

            {/* Info Box */}
            <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-lg">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-800 dark:text-blue-300">
                  <p className="font-medium mb-1">API Key Security</p>
                  <p className="text-xs">
                    API keys are stored securely in the database. Only administrators can view and modify these settings. 
                    Keep your API keys confidential and never share them publicly.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button 
            type="submit" 
            disabled={saving} 
            className="bg-blue-600 hover:bg-blue-700 text-white min-w-[150px]"
            size="lg"
          >
            <Save className="w-4 h-4 mr-2" />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </AdminPageLayout>
  )
}

export default AdminSettings
