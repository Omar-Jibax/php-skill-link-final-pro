import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Video, Clock, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import CalendarComponent from '@/components/ui/calendar'
import { getUsers } from '@/services/projectService'
import { useAuth } from '@/hooks/useAuth'

const ScheduleSession = () => {
  const { mentorId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [mentor, setMentor] = useState(null)
  const [selectedDate, setSelectedDate] = useState(null)
  const [selectedTime, setSelectedTime] = useState(null)
  const [selectedPlatform, setSelectedPlatform] = useState('zoom')
  const [loading, setLoading] = useState(false)

  const timeSlots = [
    '09:00 AM', '10:00 AM', '11:00 AM', 
    '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'
  ]

  // Mock available dates
  const availableDates = [
    new Date(2024, 9, 1),
    new Date(2024, 9, 2),
    new Date(2024, 9, 3),
    new Date(2024, 9, 4),
    new Date(2024, 9, 5),
  ]

  useEffect(() => {
    loadMentor()
  }, [mentorId])

  const loadMentor = async () => {
    try {
      const users = await getUsers({ id: mentorId })
      const mentorProfile = users.find(u => u.id === parseInt(mentorId)) || users[0]
      setMentor(mentorProfile)
    } catch (error) {
      console.error('Error loading mentor:', error)
    }
  }

  const handleConfirmBooking = async () => {
    if (!selectedDate || !selectedTime) {
      alert('Please select a date and time')
      return
    }

    setLoading(true)
    try {
      // TODO: Integrate with booking API
      console.log('Booking session:', {
        mentorId,
        date: selectedDate,
        time: selectedTime,
        platform: selectedPlatform,
      })
      
      alert('Session booked successfully!')
      navigate(`/mentors/${mentorId}`)
    } catch (error) {
      console.error('Error booking session:', error)
      alert(error.message || 'Failed to book session')
    } finally {
      setLoading(false)
    }
  }

  if (!mentor) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="text-white"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex-1 text-center">
              <h1 className="text-lg font-semibold text-white">Schedule a Session</h1>
              <p className="text-sm text-white/70">with {mentor.full_name}</p>
            </div>
            <div className="w-10" />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Date Display */}
        {selectedDate && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-6"
          >
            <h2 className="text-2xl font-bold text-white mb-2">
              {selectedDate.toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </h2>
          </motion.div>
        )}

        {/* Calendar */}
        <Card className="bg-card/50 border-border/50 mb-6">
          <CardContent className="p-4">
            <CalendarComponent
              selectedDates={selectedDate ? [selectedDate] : []}
              onDateSelect={setSelectedDate}
              availableDates={availableDates}
            />
          </CardContent>
        </Card>

        {/* Time Slots */}
        {selectedDate && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <h3 className="text-lg font-semibold text-white mb-4">Available Times</h3>
            <div className="grid grid-cols-3 gap-2">
              {timeSlots.map((time) => (
                <Button
                  key={time}
                  variant={selectedTime === time ? 'default' : 'outline'}
                  onClick={() => setSelectedTime(time)}
                  className={
                    selectedTime === time
                      ? ''
                      : 'border-white/20 text-white hover:bg-white/10'
                  }
                >
                  <Clock className="w-4 h-4 mr-1" />
                  {time}
                </Button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Confirmation Section */}
        {selectedDate && selectedTime && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="bg-card/50 border-border/50 mb-6">
              <CardHeader>
                <CardTitle className="text-white">Confirm Your Session</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-primary" />
                  <div>
                    <p className="text-sm text-white/70">Date</p>
                    <p className="text-white font-semibold">
                      {selectedDate.toLocaleDateString('en-US', {
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-primary" />
                  <div>
                    <p className="text-sm text-white/70">Time</p>
                    <p className="text-white font-semibold">{selectedTime} (PDT)</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-primary" />
                  <div>
                    <p className="text-sm text-white/70">Duration</p>
                    <p className="text-white font-semibold">30 Minutes</p>
                  </div>
                </div>

                {/* Video Platform Selection */}
                <div>
                  <p className="text-sm text-white/70 mb-3">Video Conferencing</p>
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant={selectedPlatform === 'zoom' ? 'default' : 'outline'}
                      onClick={() => setSelectedPlatform('zoom')}
                      className={
                        selectedPlatform === 'zoom'
                          ? ''
                          : 'flex-1 border-white/20 text-white hover:bg-white/10'
                      }
                    >
                      <Video className="w-4 h-4 mr-2" />
                      Zoom
                    </Button>
                    <Button
                      type="button"
                      variant={selectedPlatform === 'google-meet' ? 'default' : 'outline'}
                      onClick={() => setSelectedPlatform('google-meet')}
                      className={
                        selectedPlatform === 'google-meet'
                          ? ''
                          : 'flex-1 border-white/20 text-white hover:bg-white/10'
                      }
                    >
                      <Video className="w-4 h-4 mr-2" />
                      Google Meet
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button
                onClick={handleConfirmBooking}
                disabled={loading}
                className="w-full"
                size="lg"
              >
                {loading ? 'Booking...' : 'Confirm Booking'}
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate(-1)}
                className="w-full border-white/20 text-white hover:bg-white/10"
              >
                Cancel
              </Button>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  )
}

export default ScheduleSession

