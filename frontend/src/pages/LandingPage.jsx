import { lazy, Suspense } from 'react'
import Header from '@/components/landing/Header'
import Hero from '@/components/landing/Hero'
import Statistics from '@/components/landing/Statistics'
import Features from '@/components/landing/Features'
import HowItWorks from '@/components/landing/HowItWorks'
import Testimonials from '@/components/landing/Testimonials'
import CTA from '@/components/landing/CTA'
import Footer from '@/components/landing/Footer'

// Lazy load heavy components if needed
// const Testimonials = lazy(() => import('@/components/landing/Testimonials'))

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <Hero />
        <Statistics />
        <Features />
        <HowItWorks />
        <Suspense fallback={<div className="py-24 text-center text-white">Loading...</div>}>
          <Testimonials />
        </Suspense>
        <CTA />
      </main>
      <Footer />
    </div>
  )
}

export default LandingPage

