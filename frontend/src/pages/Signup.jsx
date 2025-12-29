import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Eye, EyeOff, User, Mail, GraduationCap, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/hooks/useAuth'

const signupSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  university: z.string().optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  roleLevel: z.enum(['2', '3'], {
    required_error: 'Please select Student or Mentor',
  }),
  agreeToTerms: z.boolean().refine((val) => val === true, {
    message: 'You must agree to the Terms and Privacy Policy',
  }),
})

const Signup = () => {
  const navigate = useNavigate()
  const { register: registerUser } = useAuth()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [selectedRole, setSelectedRole] = useState('3') // Default to Student

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      roleLevel: '3', // Default to Student
      agreeToTerms: false,
    },
  })

  const roleLevel = watch('roleLevel')

  const onSubmit = async (data) => {
    setError('')
    setLoading(true)

    try {
      const response = await registerUser({
        email: data.email,
        password: data.password,
        full_name: data.fullName,
        university: data.university || null,
        role_level: parseInt(data.roleLevel), // Convert to int: 2 for Mentor, 3 for Student
      })
      
      // Get the user from the response
      const user = response.user || response.data?.user
      
      // Redirect based on role_level after registration
      if (user?.role?.role_level === 1) {
        navigate('/admin')
      } else if (user?.role?.role_level === 2) {
        navigate('/dashboard')
      } else if (user?.role?.role_level === 3) {
        navigate('/onboarding')
      } else {
        // Default: redirect to onboarding for new users
        navigate('/onboarding')
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  const handleRoleSelect = (level) => {
    setSelectedRole(level)
    setValue('roleLevel', level)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0a1929] via-[#0d1b2a] to-[#1a1a2e] py-12 px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-md w-full"
      >
        <div className="bg-background/50 backdrop-blur-sm border border-border rounded-lg p-8 shadow-xl">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Create Your Account</h1>
            <p className="text-white/70 text-sm">
              Already have an account?{' '}
              <Link to="/login" className="text-blue-400 hover:text-blue-300 font-medium">
                Log in
              </Link>
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* Full Name */}
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-white mb-2">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/50" />
                <Input
                  id="fullName"
                  type="text"
                  {...register('fullName')}
                  className="bg-background/50 border-border text-white placeholder:text-white/50 pl-10"
                  placeholder="Enter your full name"
                />
              </div>
              {errors.fullName && (
                <p className="text-red-400 text-sm mt-1">{errors.fullName.message}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-white mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/50" />
                <Input
                  id="email"
                  type="email"
                  {...register('email')}
                  className="bg-background/50 border-border text-white placeholder:text-white/50 pl-10"
                  placeholder="you@example.com"
                />
              </div>
              {errors.email && (
                <p className="text-red-400 text-sm mt-1">{errors.email.message}</p>
              )}
            </div>

            {/* University */}
            <div>
              <label htmlFor="university" className="block text-sm font-medium text-white mb-2">
                University
              </label>
              <div className="relative">
                <GraduationCap className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/50" />
                <Input
                  id="university"
                  type="text"
                  {...register('university')}
                  className="bg-background/50 border-border text-white placeholder:text-white/50 pl-10"
                  placeholder="Your university or institution"
                />
              </div>
              {errors.university && (
                <p className="text-red-400 text-sm mt-1">{errors.university.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-white mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/50" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  {...register('password')}
                  className="bg-background/50 border-border text-white placeholder:text-white/50 pl-10 pr-10"
                  placeholder="8+ characters, 1 number"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/50 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-400 text-sm mt-1">{errors.password.message}</p>
              )}
            </div>

            {/* Role Selection */}
            <div>
              <label className="block text-sm font-medium text-white mb-3">
                I am a:
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleRoleSelect('3')}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    selectedRole === '3'
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-white/20 bg-background/50 hover:border-white/40'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <div
                      className={`w-4 h-4 rounded-full border-2 ${
                        selectedRole === '3'
                          ? 'border-blue-500 bg-blue-500'
                          : 'border-white/50 bg-transparent'
                      }`}
                    >
                      {selectedRole === '3' && (
                        <div className="w-full h-full rounded-full bg-blue-500"></div>
                      )}
                    </div>
                    <span className="text-white font-medium">Student</span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleRoleSelect('2')}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    selectedRole === '2'
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-white/20 bg-background/50 hover:border-white/40'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <div
                      className={`w-4 h-4 rounded-full border-2 ${
                        selectedRole === '2'
                          ? 'border-blue-500 bg-blue-500'
                          : 'border-white/50 bg-transparent'
                      }`}
                    >
                      {selectedRole === '2' && (
                        <div className="w-full h-full rounded-full bg-blue-500"></div>
                      )}
                    </div>
                    <span className="text-white font-medium">Mentor</span>
                  </div>
                </button>
              </div>
              <input type="hidden" {...register('roleLevel')} value={selectedRole} />
              {errors.roleLevel && (
                <p className="text-red-400 text-sm mt-1">{errors.roleLevel.message}</p>
              )}
            </div>

            {/* Terms and Privacy */}
            <div className="flex items-start">
              <input
                id="agreeToTerms"
                type="checkbox"
                {...register('agreeToTerms')}
                className="mt-1 h-4 w-4 text-blue-500 border-border rounded focus:ring-blue-500"
              />
              <label htmlFor="agreeToTerms" className="ml-2 text-sm text-white/70">
                By creating an account, you agree to our{' '}
                <a href="#" className="text-blue-400 hover:text-blue-300">
                  Terms
                </a>{' '}
                and{' '}
                <a href="#" className="text-blue-400 hover:text-blue-300">
                  Privacy Policy
                </a>
                .
              </label>
            </div>
            {errors.agreeToTerms && (
              <p className="text-red-400 text-sm">{errors.agreeToTerms.message}</p>
            )}

            {/* Create Account Button */}
            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white py-6 text-base font-medium"
              size="lg"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </Button>

            {/* Social Sign Up */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/20"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-background/50 text-white/70">Or sign up with</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10 h-12"
              >
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded bg-white/20"></div>
                  <span>Google</span>
                </div>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10 h-12"
              >
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded bg-white/20"></div>
                  <span>GitHub</span>
                </div>
              </Button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  )
}

export default Signup
