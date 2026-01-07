import { motion } from 'framer-motion'
import { useRevealAnimation } from '@/hooks/useRevealAnimation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Lightbulb, Clipboard, User, MessageCircle } from 'lucide-react'
import { useMemo } from 'react'

const Features = () => {
  const [ref, isVisible] = useRevealAnimation({ threshold: 0.1 })

  const features = useMemo(
    () => [
      {
        icon: Lightbulb,
        title: 'Smart Matching',
        description: 'Our intelligent algorithm connects you with relevant projects, mentors, and collaborators.',
      },
      {
        icon: Clipboard,
        title: 'Project Management',
        description: 'Organize tasks, track progress, and collaborate seamlessly with your team.',
      },
      {
        icon: User,
        title: 'Mentorship',
        description: 'Access experienced mentors who provide guidance and support for your academic and career growth.',
      },
      {
        icon: MessageCircle,
        title: 'Real-time Chat',
        description: 'Communicate effortlessly with your team and mentors through our integrated chat.',
      },
    ],
    []
  )

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 50 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: 'easeOut',
      },
    },
  }

  return (
    <section id="features" className="py-16 md:py-24 bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12 md:mb-16"
        >
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 dark:text-white mb-4">
            Everything You Need to Succeed
          </h2>
          <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Our platform equips students with essential tools and resources to excel in their academic and professional journeys.
          </p>
        </motion.div>

        <motion.div
          ref={ref}
          variants={containerVariants}
          initial="hidden"
          animate={isVisible ? 'visible' : 'hidden'}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8"
        >
          {features.map((feature, index) => {
            const Icon = feature.icon
            return (
              <motion.div key={index} variants={itemVariants}>
                <Card className="h-full bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-all duration-300 hover:shadow-lg hover:shadow-primary/20">
                  <CardHeader>
                    <motion.div
                      whileHover={{ scale: 1.1, rotate: 5 }}
                      className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4"
                    >
                      <Icon className="w-6 h-6 text-primary" />
                    </motion.div>
                    <CardTitle className="text-gray-900 dark:text-white">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-gray-600 dark:text-gray-300">
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}

export default Features

