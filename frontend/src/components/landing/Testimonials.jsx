import { useState, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRevealAnimation } from '@/hooks/useRevealAnimation'
import { Card, CardContent } from '@/components/ui/card'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

const Testimonials = () => {
  const [ref, isVisible] = useRevealAnimation({ threshold: 0.1 })
  const [currentIndex, setCurrentIndex] = useState(0)

  const testimonials = useMemo(
    () => [
      {
        name: 'Sarah J.',
        role: 'Computer Science Student',
        content: 'CollabSphere has transformed how I collaborate on projects. The smart matching feature connected me with amazing teammates, and the mentorship program helped me grow both academically and professionally.',
        avatar: '👩‍💻',
      },
      {
        name: 'Dr. Santiago',
        role: 'Professor & Mentor',
        content: 'As a mentor, I love how easy it is to connect with motivated students. The platform makes it simple to share knowledge and guide the next generation of innovators.',
        avatar: '👨‍🏫',
      },
      {
        name: 'Alex M.',
        role: 'Engineering Student',
        content: 'The project management tools are incredible. My team and I can track progress, communicate in real-time, and deliver high-quality projects. This platform is a game-changer!',
        avatar: '👨‍🔧',
      },
    ],
    []
  )

  const nextTestimonial = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % testimonials.length)
  }, [testimonials.length])

  const prevTestimonial = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length)
  }, [testimonials.length])

  return (
    <section id="testimonials" className="py-16 md:py-24 bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12 md:mb-16"
        >
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 dark:text-white mb-4">
            What Our Users Say
          </h2>
        </motion.div>

        <div ref={ref} className="max-w-4xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, x: 100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -100 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                <CardContent className="p-8 md:p-12">
                  <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
                    <div className="text-6xl">{testimonials[currentIndex].avatar}</div>
                    <div className="flex-1 text-center md:text-left">
                      <p className="text-lg md:text-xl text-gray-700 dark:text-gray-200 mb-6 italic">
                        "{testimonials[currentIndex].content}"
                      </p>
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white text-lg">
                          {testimonials[currentIndex].name}
                        </p>
                        <p className="text-gray-600 dark:text-gray-300">
                          {testimonials[currentIndex].role}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex justify-center items-center gap-4 mt-8">
            <Button
              variant="outline"
              size="icon"
              onClick={prevTestimonial}
              className="border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <div className="flex gap-2">
              {testimonials.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentIndex(index)}
                  className={`w-2 h-2 rounded-full transition-all ${
                    index === currentIndex
                      ? 'bg-primary w-8'
                      : 'bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500'
                  }`}
                  aria-label={`Go to testimonial ${index + 1}`}
                />
              ))}
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={nextTestimonial}
              className="border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Testimonials

