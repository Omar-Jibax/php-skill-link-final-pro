import { motion } from 'framer-motion'
import { useRevealAnimation } from '@/hooks/useRevealAnimation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useMemo } from 'react'

const HowItWorks = () => {
  const [ref, isVisible] = useRevealAnimation({ threshold: 0.1 })

  const steps = useMemo(
    () => [
      {
        number: 1,
        title: 'Sign Up & Create Profile',
        description: 'Join our community and create a comprehensive profile with your skills, interests, and academic background.',
        illustration: '👤',
      },
      {
        number: 2,
        title: 'Find Projects & Mentors',
        description: 'Browse available projects or use our smart matching algorithm to find the best opportunities for you.',
        illustration: '🔍',
      },
      {
        number: 3,
        title: 'Collaborate & Succeed',
        description: 'Use our built-in tools to manage tasks, chat with your team, and bring your projects to life.',
        illustration: '🚀',
      },
    ],
    []
  )

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, x: -50 },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.6,
        ease: 'easeOut',
      },
    },
  }

  return (
    <section id="how-it-works" className="py-16 md:py-24 bg-gradient-to-b from-background to-background/50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12 md:mb-16"
        >
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 dark:text-white mb-4">
            How It Works
          </h2>
          <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Get started in three simple steps
          </p>
        </motion.div>

        <motion.div
          ref={ref}
          variants={containerVariants}
          initial="hidden"
          animate={isVisible ? 'visible' : 'hidden'}
          className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12"
        >
          {steps.map((step, index) => (
            <motion.div key={index} variants={itemVariants}>
              <Card className="h-full bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-all duration-300">
                <CardHeader className="text-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={isVisible ? { scale: 1 } : { scale: 0 }}
                    transition={{ delay: index * 0.2, type: 'spring', stiffness: 200 }}
                    className="w-16 h-16 rounded-full bg-primary flex items-center justify-center mx-auto mb-4 text-2xl font-bold text-primary-foreground"
                  >
                    {step.number}
                  </motion.div>
                  <div className="text-6xl mb-4">{step.illustration}</div>
                  <CardTitle className="text-gray-900 dark:text-white text-xl md:text-2xl">
                    {step.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-gray-600 dark:text-gray-300 text-center">
                    {step.description}
                  </CardDescription>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

export default HowItWorks

