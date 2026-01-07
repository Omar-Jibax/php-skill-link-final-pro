import { motion } from 'framer-motion'
import { useRevealAnimation } from '@/hooks/useRevealAnimation'
import { useMemo } from 'react'

const Statistics = () => {
  const [ref, isVisible] = useRevealAnimation({ threshold: 0.2 })

  const stats = useMemo(
    () => [
      { value: '10,000+', label: 'Students' },
      { value: '500+', label: 'Universities' },
      { value: '5,000+', label: 'Projects' },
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
    hidden: { opacity: 0, y: 30 },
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
    <section className="py-16 md:py-24 bg-background">
      <div ref={ref} className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate={isVisible ? 'visible' : 'hidden'}
          className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12"
        >
          {stats.map((stat, index) => (
            <motion.div
              key={index}
              variants={itemVariants}
              className="text-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={isVisible ? { scale: 1 } : { scale: 0 }}
                transition={{ delay: index * 0.1, type: 'spring', stiffness: 200 }}
                className="text-4xl md:text-5xl lg:text-6xl font-bold text-primary mb-2"
              >
                {stat.value}
              </motion.div>
              <div className="text-lg md:text-xl text-gray-600 dark:text-gray-300">{stat.label}</div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

export default Statistics

