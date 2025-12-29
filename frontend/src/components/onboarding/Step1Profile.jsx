import { useState, useCallback, useRef } from 'react'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Camera, Linkedin, Github, Dribbble, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { uploadProfilePhoto, updateProfile, addUserSocialLink, getUserSocialLinks, updateUserSocialLink } from '@/services/onboardingService'
import { useAuth } from '@/hooks/useAuth'

const profileSchema = z.object({
  bio: z.string().optional(),
  university: z.string().optional(),
  linkedin: z.string().url('Invalid URL').optional().or(z.literal('')),
  github: z.string().url('Invalid URL').optional().or(z.literal('')),
  dribbble: z.string().url('Invalid URL').optional().or(z.literal('')),
})

const Step1Profile = ({ onNext, onSkip }) => {
  const { user } = useAuth()
  const [profilePhoto, setProfilePhoto] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      linkedin: '',
      github: '',
      dribbble: '',
    },
  })

  const linkedinValue = watch('linkedin')
  const githubValue = watch('github')
  const dribbbleValue = watch('dribbble')

  const handlePhotoSelect = useCallback((e) => {
    const file = e.target.files?.[0]
    if (file) {
      setProfilePhoto(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setPhotoPreview(reader.result)
      }
      reader.readAsDataURL(file)
    }
  }, [])

  const handleRemovePhoto = useCallback(() => {
    setProfilePhoto(null)
    setPhotoPreview(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [])

  const onSubmit = async (data) => {
    try {
      setUploading(true)

      // Update profile
      const profileData = {
        bio: data.bio || null,
        university: data.university || null,
      }
      await updateProfile(user.id, profileData)

      // Upload photo if selected
      if (profilePhoto) {
        try {
          await uploadProfilePhoto(user.id, profilePhoto)
        } catch (error) {
          console.warn('Photo upload failed (endpoint may not be implemented):', error)
          // Continue even if photo upload fails
        }
      }

      // Handle social links
      const socialLinks = [
        { platform: 'linkedin', url: data.linkedin },
        { platform: 'github', url: data.github },
        { platform: 'dribbble', url: data.dribbble },
      ]

      // Get existing links
      const existingLinks = await getUserSocialLinks(user.id)
      const existingPlatforms = existingLinks.map((link) => link.platform)

      // Add or update social links
      for (const link of socialLinks) {
        if (link.url) {
          const existingLink = existingLinks.find((l) => l.platform === link.platform)
          if (existingLink) {
            await updateUserSocialLink(existingLink.id, { url: link.url })
          } else {
            await addUserSocialLink({
              user_id: user.id,
              platform: link.platform,
              url: link.url,
            })
          }
        }
      }

      onNext()
    } catch (error) {
      console.error('Error saving profile:', error)
      alert(error.message || 'Failed to save profile')
    } finally {
      setUploading(false)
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
        <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">Create Your Profile</h2>
        <p className="text-white/70">
          Showcase your skills and experience to connect with peers and mentors.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Profile Photo */}
        <div className="flex flex-col items-center">
          <div className="relative">
            <div className="w-32 h-32 rounded-full bg-secondary border-2 border-border flex items-center justify-center overflow-hidden">
              {photoPreview ? (
                <img src={photoPreview} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <Camera className="w-12 h-12 text-muted-foreground" />
              )}
            </div>
            {photoPreview && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="absolute top-0 right-0 bg-destructive text-white rounded-full p-1 hover:bg-destructive/90"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoSelect}
            className="hidden"
            id="profile-photo"
          />
          <label htmlFor="profile-photo" className="mt-4">
            <Button type="button" variant="outline" size="sm" className="cursor-pointer">
              <Camera className="w-4 h-4 mr-2" />
              Add a Profile Photo
            </Button>
          </label>
        </div>

        {/* Bio */}
        <div>
          <label htmlFor="bio" className="block text-sm font-medium text-white mb-2">
            Your Bio
          </label>
          <Textarea
            id="bio"
            {...register('bio')}
            placeholder="Tell us about yourself..."
            className="bg-background border-border text-white placeholder:text-white/50 min-h-[100px]"
          />
        </div>

        {/* University */}
        <div>
          <label htmlFor="university" className="block text-sm font-medium text-white mb-2">
            Your University
          </label>
          <Input
            id="university"
            {...register('university')}
            placeholder="Search for your university"
            className="bg-background border-border text-white placeholder:text-white/50"
          />
        </div>

        {/* Social Links */}
        <div>
          <label className="block text-sm font-medium text-white mb-4">
            Add Your Links (Optional)
          </label>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Linkedin className="w-5 h-5 text-white/70" />
              <Input
                {...register('linkedin')}
                placeholder="linkedin.com/in/username"
                className="bg-background border-border text-white placeholder:text-white/50"
              />
            </div>
            {errors.linkedin && (
              <p className="text-destructive text-sm ml-8">{errors.linkedin.message}</p>
            )}

            <div className="flex items-center gap-3">
              <Github className="w-5 h-5 text-white/70" />
              <Input
                {...register('github')}
                placeholder="github.com/username"
                className="bg-background border-border text-white placeholder:text-white/50"
              />
            </div>
            {errors.github && (
              <p className="text-destructive text-sm ml-8">{errors.github.message}</p>
            )}

            <div className="flex items-center gap-3">
              <Dribbble className="w-5 h-5 text-white/70" />
              <Input
                {...register('dribbble')}
                placeholder="dribbble.com/username"
                className="bg-background border-border text-white placeholder:text-white/50"
              />
            </div>
            {errors.dribbble && (
              <p className="text-destructive text-sm ml-8">{errors.dribbble.message}</p>
            )}
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 pt-4">
          <Button
            type="submit"
            disabled={isSubmitting || uploading}
            className="flex-1"
            size="lg"
          >
            {uploading ? 'Saving...' : 'Save & Continue'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={onSkip}
            className="text-white/70 hover:text-white"
          >
            Skip for now
          </Button>
        </div>
      </form>
    </motion.div>
  )
}

export default Step1Profile

