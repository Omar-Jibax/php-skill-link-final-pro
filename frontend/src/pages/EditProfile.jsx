import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, User, Camera, X, Upload, Check, Loader2, Sparkles, Linkedin, Github, Globe, Twitter, Instagram, Trash2, Plus } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { updateProfile, getUserSkills, getUserInterests, getUserSocialLinks, uploadProfilePhoto, deleteUserSocialLink, addUserSocialLink } from '@/services/onboardingService'
import { useAuth } from '@/hooks/useAuth'
import { api } from '@/lib/api'

const bioSchema = z.object({
  full_name: z.string().min(2, 'Name must be at least 2 characters'),
  headline: z.string().max(100, 'Headline must be less than 100 characters').optional(),
  university: z.string().max(100, 'University name must be less than 100 characters').optional(),
  bio: z.string().max(500, 'Bio must be less than 500 characters').optional(),
})

const socialLinkSchema = z.object({
  platform: z.string().min(1, 'Platform is required'),
  url: z.string().url('Please enter a valid URL'),
})

const EditProfile = () => {
  const navigate = useNavigate()
  const { user, setUser, checkAuth } = useAuth()
  const [activeTab, setActiveTab] = useState('bio')
  const [loading, setLoading] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [skills, setSkills] = useState([])
  const [interests, setInterests] = useState([])
  const [socialLinks, setSocialLinks] = useState([])
  const [profilePhoto, setProfilePhoto] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(user?.profile_photo || null)
  const [showAddSocialLink, setShowAddSocialLink] = useState(false)
  const fileInputRef = useRef(null)
  const socialFormRef = useRef(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm({
    resolver: zodResolver(bioSchema),
    defaultValues: {
      full_name: user?.full_name || '',
      headline: user?.headline || '',
      university: user?.university || '',
      bio: user?.bio || '',
    },
  })

  const {
    register: registerSocial,
    handleSubmit: handleSubmitSocial,
    formState: { errors: socialErrors },
    reset: resetSocial,
  } = useForm({
    resolver: zodResolver(socialLinkSchema),
  })

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    // Update photo preview when user profile photo changes
    if (user?.profile_photo || user?.profile_picture_url) {
      const photoUrl = user.profile_photo || user.profile_picture_url
      // Only update if we don't have a selected photo or if the user photo changed
      if (!profilePhoto || photoPreview !== photoUrl) {
        setPhotoPreview(photoUrl)
      }
    }
  }, [user?.profile_photo, user?.profile_picture_url])

  const loadData = async () => {
    try {
      const [skillsData, interestsData, linksData] = await Promise.all([
        getUserSkills(user.id),
        getUserInterests(user.id),
        getUserSocialLinks(user.id),
      ])
      setSkills(skillsData)
      setInterests(interestsData)
      setSocialLinks(linksData)
    } catch (error) {
      console.error('Error loading data:', error)
    }
  }

  const handlePhotoSelect = useCallback((e) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file')
        return
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size must be less than 5MB')
        return
      }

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
    setPhotoPreview(user?.profile_photo || null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [user?.profile_photo])

  const handlePhotoUpload = async () => {
    if (!profilePhoto) return

    setUploadingPhoto(true)
    try {
      const result = await uploadProfilePhoto(user.id, profilePhoto)
      console.log('Photo upload response:', result)
      
      // The response structure: 
      // Backend returns: { success: true, data: { profile_photo: ..., profile_picture_url: ..., user: ... } }
      // api.js processes to: { success: true, data: {...}, message: "..." }
      // uploadProfilePhoto returns: result.data which is { profile_photo: ..., profile_picture_url: ..., user: ... }
      
      // Extract photo URL - it should be directly in result
      const photoUrl = result.profile_photo || 
                      result.profile_picture_url || 
                      result.user?.profile_photo || 
                      result.user?.profile_picture_url ||
                      (result.data && (result.data.profile_photo || result.data.profile_picture_url))
      
      console.log('Extracted photo URL:', photoUrl, 'from result:', result)
      
      if (photoUrl) {
        // Immediately update user context with new photo URL
        const updatedUserData = result.user || result.data?.user
        if (updatedUserData) {
          const updatedUser = {
            ...user,
            ...updatedUserData,
            profile_photo: photoUrl,
            profile_picture_url: photoUrl
          }
          console.log('Updating user context with user object:', updatedUser)
          setUser(updatedUser)
        } else if (setUser) {
          const newUserData = {
            ...user,
            profile_photo: photoUrl,
            profile_picture_url: photoUrl
          }
          console.log('Updating user context with photo URL only:', newUserData)
          setUser(newUserData)
        }
        
        // Update preview with new photo URL (add cache busting for immediate display)
        const photoUrlWithCache = photoUrl + (photoUrl.includes('?') ? '&' : '?') + `t=${Date.now()}`
        setPhotoPreview(photoUrlWithCache)
        setProfilePhoto(null)
        
        // Also refresh from server to ensure consistency
        await checkAuth()
      } else {
        console.warn('No photo URL found in response:', photoData)
        // If no photo URL in response, refresh anyway to get updated user
        await checkAuth()
      }
    } catch (error) {
      console.error('Error uploading photo:', error)
      alert(error.message || 'Failed to upload photo. Please try again.')
    } finally {
      setUploadingPhoto(false)
    }
  }

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      // Upload photo first if selected
      if (profilePhoto) {
        await handlePhotoUpload()
        // Small delay to ensure photo is processed
        await new Promise(resolve => setTimeout(resolve, 300))
      }

      // Update profile
      const updatedProfile = await updateProfile(user.id, data)
      
      // Update user context with latest data
      if (updatedProfile && setUser) {
        setUser(prev => ({
          ...prev,
          ...updatedProfile,
          profile_photo: prev?.profile_photo || updatedProfile?.profile_photo,
          profile_picture_url: prev?.profile_picture_url || updatedProfile?.profile_picture_url
        }))
      }
      
      // Refresh user data from server to get latest profile photo
      await checkAuth()
      
      // Navigate to profile page with state to trigger reload
      navigate('/profile', { 
        replace: true,
        state: { refresh: true, timestamp: Date.now() }
      })
    } catch (error) {
      console.error('Error updating profile:', error)
      alert(error.message || 'Failed to update profile')
    } finally {
      setLoading(false)
    }
  }

  const onSocialSubmit = async (data) => {
    try {
      await addUserSocialLink({
        user_id: user.id,
        platform: data.platform.toLowerCase(),
        url: data.url,
      })
      await loadData()
      setShowAddSocialLink(false)
      resetSocial()
    } catch (error) {
      console.error('Error adding social link:', error)
      alert(error.message || 'Failed to add social link')
    }
  }

  const handleDeleteSocialLink = async (linkId) => {
    if (!confirm('Are you sure you want to remove this social link?')) return
    
    try {
      await deleteUserSocialLink(linkId)
      await loadData()
    } catch (error) {
      console.error('Error deleting social link:', error)
      alert(error.message || 'Failed to delete social link')
    }
  }

  const getSocialIcon = (platform) => {
    const platformLower = platform?.toLowerCase()
    switch (platformLower) {
      case 'linkedin':
        return <Linkedin className="w-5 h-5" />
      case 'github':
        return <Github className="w-5 h-5" />
      case 'twitter':
        return <Twitter className="w-5 h-5" />
      case 'instagram':
        return <Instagram className="w-5 h-5" />
      default:
        return <Globe className="w-5 h-5" />
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-slate-200 dark:border-slate-700 shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Edit Profile
            </h1>
            <div className="w-10" />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 max-w-4xl">
        {/* Profile Picture Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col items-center mb-8"
        >
          <Card className="w-full max-w-md border-0 shadow-xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
            <CardContent className="p-6">
              <div className="flex flex-col items-center">
                {/* Profile Picture */}
                <div className="relative mb-4">
                  <div className="w-32 h-32 rounded-full bg-gradient-to-br from-blue-400 via-indigo-500 to-purple-600 p-1 shadow-lg">
                    <div className="w-full h-full rounded-full bg-white dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                      {photoPreview ? (
                        <img
                          src={photoPreview}
                          alt={user?.full_name || 'Profile'}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-16 h-16 text-slate-400" />
                      )}
                    </div>
                  </div>
                  
                  {/* Upload Button Overlay */}
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute bottom-0 right-0 w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg flex items-center justify-center hover:from-blue-600 hover:to-indigo-700 transition-all"
                  >
                    <Camera className="w-5 h-5" />
                  </motion.button>
                  
                  {/* Remove Photo Button */}
                  {photoPreview && (
                    <motion.button
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={handleRemovePhoto}
                      className="absolute top-0 right-0 w-8 h-8 rounded-full bg-red-500 text-white shadow-lg flex items-center justify-center hover:bg-red-600 transition-all"
                    >
                      <X className="w-4 h-4" />
                    </motion.button>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />

                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 text-center">
                  Click the camera icon to upload a new profile picture
                </p>

                {/* Upload Status */}
                {profilePhoto && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full"
                  >
                    <div className="flex items-center gap-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <Check className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      <span className="text-sm text-blue-700 dark:text-blue-300 flex-1">
                        Photo selected: {profilePhoto.name}
                      </span>
                      {uploadingPhoto && (
                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      )}
                    </div>
                  </motion.div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Tabs Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <Card className="border-0 shadow-xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
            <CardContent className="p-0">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-4 bg-slate-100 dark:bg-slate-700/50 rounded-none rounded-t-lg p-0 h-14">
                  <TabsTrigger 
                    value="bio" 
                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 font-medium transition-all"
                  >
                    Bio
                  </TabsTrigger>
                  <TabsTrigger 
                    value="skills" 
                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 font-medium transition-all"
                  >
                    Skills
                  </TabsTrigger>
                  <TabsTrigger 
                    value="social" 
                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 font-medium transition-all"
                  >
                    Social
                  </TabsTrigger>
                  <TabsTrigger 
                    value="privacy" 
                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 font-medium transition-all"
                  >
                    Privacy
                  </TabsTrigger>
                </TabsList>

                {/* Bio Tab */}
                <TabsContent value="bio" className="p-6 m-0 space-y-6">
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    <div>
                      <label htmlFor="full_name" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <Input
                        id="full_name"
                        {...register('full_name')}
                        className="h-11 bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 focus:border-blue-500 focus:ring-blue-500"
                        placeholder="Enter your full name"
                      />
                      {errors.full_name && (
                        <p className="text-red-500 text-sm mt-1">{errors.full_name.message}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="headline" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                        Professional Headline
                      </label>
                      <Input
                        id="headline"
                        {...register('headline')}
                        placeholder="e.g. Computer Science Student at Stanford University"
                        className="h-11 bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 focus:border-blue-500 focus:ring-blue-500"
                      />
                      {errors.headline && (
                        <p className="text-red-500 text-sm mt-1">{errors.headline.message}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="university" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                        University
                      </label>
                      <Input
                        id="university"
                        {...register('university')}
                        placeholder="Enter your university name"
                        className="h-11 bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 focus:border-blue-500 focus:ring-blue-500"
                      />
                      {errors.university && (
                        <p className="text-red-500 text-sm mt-1">{errors.university.message}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="bio" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                        Bio
                      </label>
                      <Textarea
                        id="bio"
                        {...register('bio')}
                        placeholder="Tell us about yourself, your interests, and what you're working on..."
                        className="min-h-[140px] bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 focus:border-blue-500 focus:ring-blue-500 resize-none"
                      />
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {watch('bio')?.length || 0} / 500 characters
                      </p>
                      {errors.bio && (
                        <p className="text-red-500 text-sm mt-1">{errors.bio.message}</p>
                      )}
                    </div>

                    <Button 
                      type="submit" 
                      disabled={loading || uploadingPhoto} 
                      className="w-full h-12 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold shadow-lg"
                      size="lg"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4 mr-2" />
                          Save Changes
                        </>
                      )}
                    </Button>
                  </form>
                </TabsContent>

                {/* Skills Tab */}
                <TabsContent value="skills" className="p-6 m-0">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Your Skills</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          Manage your skills to help others find you
                        </p>
                      </div>
                      <Button 
                        onClick={() => navigate('/skills-interests')} 
                        className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                      >
                        <Sparkles className="w-4 h-4 mr-2" />
                        Manage Skills
                      </Button>
                    </div>
                    
                    {skills.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {skills.map((skill) => (
                          <span
                            key={skill.id}
                            className="px-4 py-2 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-200 dark:border-blue-800 rounded-full text-sm font-medium text-blue-700 dark:text-blue-300"
                          >
                            {skill.skill?.name || 'Unknown'}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <Sparkles className="w-12 h-12 mx-auto text-slate-400 mb-4" />
                        <p className="text-slate-600 dark:text-slate-400 mb-4">No skills added yet</p>
                        <Button 
                          onClick={() => navigate('/skills-interests')}
                          variant="outline"
                          className="border-blue-300 dark:border-blue-700 text-blue-600 dark:text-blue-400"
                        >
                          Add Your First Skill
                        </Button>
                      </div>
                    )}
                  </div>
                </TabsContent>

                {/* Social Tab */}
                <TabsContent value="social" className="p-6 m-0">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Social Links</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          Connect your social media profiles
                        </p>
                      </div>
                      <Button 
                        onClick={() => setShowAddSocialLink(!showAddSocialLink)}
                        className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Add Link
                      </Button>
                    </div>

                    {/* Add Social Link Form */}
                    <AnimatePresence>
                      {showAddSocialLink && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden"
                        >
                          <Card className="bg-slate-50 dark:bg-slate-700/50 border-slate-200 dark:border-slate-600">
                            <CardContent className="p-4">
                              <form ref={socialFormRef} onSubmit={handleSubmitSocial(onSocialSubmit)} className="space-y-4">
                                <div>
                                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                    Platform
                                  </label>
                                  <select
                                    {...registerSocial('platform')}
                                    className="w-full h-11 bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 rounded-md px-3 focus:border-blue-500 focus:ring-blue-500"
                                  >
                                    <option value="">Select platform</option>
                                    <option value="linkedin">LinkedIn</option>
                                    <option value="github">GitHub</option>
                                    <option value="twitter">Twitter</option>
                                    <option value="instagram">Instagram</option>
                                    <option value="website">Website</option>
                                  </select>
                                  {socialErrors.platform && (
                                    <p className="text-red-500 text-sm mt-1">{socialErrors.platform.message}</p>
                                  )}
                                </div>
                                <div>
                                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                    URL
                                  </label>
                                  <Input
                                    {...registerSocial('url')}
                                    placeholder="https://..."
                                    className="h-11 bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 focus:border-blue-500 focus:ring-blue-500"
                                  />
                                  {socialErrors.url && (
                                    <p className="text-red-500 text-sm mt-1">{socialErrors.url.message}</p>
                                  )}
                                </div>
                                <div className="flex gap-2">
                                  <Button type="submit" className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600">
                                    Add
                                  </Button>
                                  <Button 
                                    type="button" 
                                    variant="outline" 
                                    onClick={() => {
                                      setShowAddSocialLink(false)
                                      resetSocial()
                                    }}
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </form>
                            </CardContent>
                          </Card>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Social Links List */}
                    {socialLinks.length > 0 ? (
                      <div className="space-y-3">
                        {socialLinks.map((link) => (
                          <motion.div
                            key={link.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white">
                                {getSocialIcon(link.platform)}
                              </div>
                              <div>
                                <p className="font-semibold text-slate-800 dark:text-slate-200 capitalize">
                                  {link.platform}
                                </p>
                                <p className="text-sm text-slate-600 dark:text-slate-400 truncate max-w-xs">
                                  {link.url}
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteSocialLink(link.id)}
                              className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </motion.div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <Globe className="w-12 h-12 mx-auto text-slate-400 mb-4" />
                        <p className="text-slate-600 dark:text-slate-400 mb-4">No social links added yet</p>
                        <Button 
                          onClick={() => setShowAddSocialLink(true)}
                          variant="outline"
                          className="border-blue-300 dark:border-blue-700 text-blue-600 dark:text-blue-400"
                        >
                          Add Your First Link
                        </Button>
                      </div>
                    )}
                  </div>
                </TabsContent>

                {/* Privacy Tab */}
                <TabsContent value="privacy" className="p-6 m-0">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">Privacy Settings</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
                        Manage your privacy preferences and control who can see your information
                      </p>
                    </div>
                    <Button 
                      onClick={() => navigate('/skills-interests')} 
                      className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                      size="lg"
                    >
                      <Sparkles className="w-4 h-4 mr-2" />
                      Manage Privacy Settings
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  )
}

export default EditProfile
