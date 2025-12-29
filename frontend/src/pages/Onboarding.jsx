import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Step1Profile from '@/components/onboarding/Step1Profile'
import Step2Skills from '@/components/onboarding/Step2Skills'
import Step3Interests from '@/components/onboarding/Step3Interests'
import Step4Preferences from '@/components/onboarding/Step4Preferences'
import { useAuth } from '@/hooks/useAuth'
import { getDashboardPath } from '@/utils/roleRedirect'

const TOTAL_STEPS = 4

const Onboarding = () => {
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [currentStep, setCurrentStep] = useState(1)

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login')
    }
  }, [user, authLoading, navigate])

  const handleNext = () => {
    if (currentStep < TOTAL_STEPS) {
      setCurrentStep(currentStep + 1)
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    } else {
      navigate('/')
    }
  }

  const handleSkip = () => {
    handleNext()
  }

  const handleComplete = () => {
    // Redirect to appropriate dashboard based on role_level
    const dashboardPath = getDashboardPath(user)
    navigate(dashboardPath)
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0a1929] via-[#0d1b2a] to-[#1a1a2e]">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a1929] via-[#0d1b2a] to-[#1a1a2e]">
      {/* Header */}
      <header className="border-b border-border/50 bg-background/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleBack}
                className="text-white hover:bg-white/10"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-lg font-semibold text-white">Onboarding</h1>
                {currentStep > 1 && (
                  <p className="text-sm text-white/70">Step {currentStep} of {TOTAL_STEPS}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="border-b border-border/50 bg-background/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-1 bg-secondary rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(currentStep / TOTAL_STEPS) * 100}%` }}
              transition={{ duration: 0.3 }}
              className="h-full bg-primary"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        <AnimatePresence mode="wait">
          {currentStep === 1 && (
            <Step1Profile key="step1" onNext={handleNext} onSkip={handleSkip} />
          )}
          {currentStep === 2 && (
            <Step2Skills key="step2" onNext={handleNext} />
          )}
          {currentStep === 3 && (
            <Step3Interests key="step3" onNext={handleNext} onSkip={handleSkip} />
          )}
          {currentStep === 4 && (
            <Step4Preferences key="step4" onComplete={handleComplete} />
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}

export default Onboarding

