import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Mail, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { upsertNotificationSettings, upsertPrivacySettings } from '@/services/onboardingService'
import { useAuth } from '@/hooks/useAuth'

const Step4Preferences = ({ onComplete }) => {
  const { user } = useAuth()
  const [saving, setSaving] = useState(false)
  
  // Notification settings
  const [newMessages, setNewMessages] = useState(true)
  const [weeklySummary, setWeeklySummary] = useState(true)
  
  // Privacy settings
  const [profileVisibility, setProfileVisibility] = useState('public')
  const [findByEmail, setFindByEmail] = useState(true)
  
  // Mentorship availability
  const [mentorshipStatus, setMentorshipStatus] = useState('available')

  const handleComplete = async () => {
    setSaving(true)
    try {
      // Save notification settings
      await upsertNotificationSettings({
        user_id: user.id,
        new_messages: newMessages,
        weekly_summary: weeklySummary,
      })

      // Save privacy settings
      await upsertPrivacySettings({
        user_id: user.id,
        profile_visibility: profileVisibility,
        find_by_email: findByEmail,
        mentorship_availability: mentorshipStatus,
      })

      onComplete()
    } catch (error) {
      console.error('Error saving preferences:', error)
      alert(error.message || 'Failed to save preferences')
    } finally {
      setSaving(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="max-w-2xl mx-auto"
    >
      <div className="mb-6">
        <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">Set Your Preferences</h2>
      </div>

      <div className="space-y-8">
        {/* Notifications */}
        <div>
          <h3 className="text-xl font-semibold text-white mb-4">Notifications</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-card/50 rounded-lg border border-border/50">
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-white/70" />
                <div>
                  <p className="text-white font-medium">New Messages</p>
                  <p className="text-sm text-white/70">Get notified for new direct messages</p>
                </div>
              </div>
              <Switch checked={newMessages} onCheckedChange={setNewMessages} />
            </div>

            <div className="flex items-center justify-between p-4 bg-card/50 rounded-lg border border-border/50">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-white/70" />
                <div>
                  <p className="text-white font-medium">Weekly Summary</p>
                  <p className="text-sm text-white/70">Get a weekly summary of activity and news</p>
                </div>
              </div>
              <Switch checked={weeklySummary} onCheckedChange={setWeeklySummary} />
            </div>
          </div>
        </div>

        {/* Privacy */}
        <div>
          <h3 className="text-xl font-semibold text-white mb-4">Privacy</h3>
          <div className="space-y-4">
            <div className="p-4 bg-card/50 rounded-lg border border-border/50">
              <p className="text-white font-medium mb-3">Profile Visibility</p>
              <RadioGroup value={profileVisibility} onValueChange={setProfileVisibility}>
                <div className="space-y-3">
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <RadioGroupItem value="public" id="public" />
                    <span className="text-white">Public</span>
                  </label>
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <RadioGroupItem value="connections_only" id="connections_only" />
                    <span className="text-white">Connections Only</span>
                  </label>
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <RadioGroupItem value="private" id="private" />
                    <span className="text-white">Private</span>
                  </label>
                </div>
              </RadioGroup>
            </div>

            <div className="flex items-center justify-between p-4 bg-card/50 rounded-lg border border-border/50">
              <div>
                <p className="text-white font-medium">Find me by email</p>
                <p className="text-sm text-white/70">Allow others to find you using your email</p>
              </div>
              <Switch checked={findByEmail} onCheckedChange={setFindByEmail} />
            </div>
          </div>
        </div>

        {/* Mentorship Availability */}
        <div>
          <h3 className="text-xl font-semibold text-white mb-4">Mentorship Availability</h3>
          <p className="text-white/70 mb-4">
            Set your current status for mentorship requests. This will be visible on your profile.
          </p>
          <div className="flex flex-wrap gap-3">
            {['Available', 'Taking a Break', 'Unavailable'].map((status) => {
              const statusValue = status.toLowerCase().replace(' ', '_')
              return (
                <Button
                  key={status}
                  type="button"
                  variant={mentorshipStatus === statusValue ? 'default' : 'outline'}
                  onClick={() => setMentorshipStatus(statusValue)}
                  className={
                    mentorshipStatus === statusValue
                      ? ''
                      : 'border-white/20 text-white hover:bg-white/10'
                  }
                >
                  {status}
                </Button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Complete Button */}
      <div className="mt-8">
        <Button
          onClick={handleComplete}
          disabled={saving}
          className="w-full"
          size="lg"
        >
          {saving ? 'Saving...' : 'Complete Setup'}
        </Button>
      </div>
    </motion.div>
  )
}

export default Step4Preferences

