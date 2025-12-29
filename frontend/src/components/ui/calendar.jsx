import { useState, useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

const Calendar = ({ selectedDates = [], onDateSelect, availableDates = [] }) => {
  const isDarkMode = false // Light mode only
  const [currentDate, setCurrentDate] = useState(new Date())
  const [focusedDate, setFocusedDate] = useState(null)
  const dateButtonRefs = useRef({})
  
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  
  const firstDayOfMonth = new Date(year, month, 1)
  const lastDayOfMonth = new Date(year, month + 1, 0)
  const daysInMonth = lastDayOfMonth.getDate()
  const startingDayOfWeek = firstDayOfMonth.getDay()
  
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
  
  // Get today's date for comparison
  const today = new Date()
  const isToday = (day) => {
    const date = new Date(year, month, day)
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    )
  }
  
  // Check if date is in the past
  const isPastDate = (day) => {
    const date = new Date(year, month, day)
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    return date < todayStart
  }
  
  const isDateAvailable = (date) => {
    return availableDates.some(d => 
      new Date(d).toDateString() === date.toDateString()
    )
  }
  
  const isDateSelected = (date) => {
    return selectedDates.some(d => 
      new Date(d).toDateString() === date.toDateString()
    )
  }
  
  const handleDateClick = (day) => {
    const date = new Date(year, month, day)
    if (isDateAvailable(date) && !isPastDate(day) && onDateSelect) {
      onDateSelect(date)
    }
  }
  
  const handleKeyDown = (e, day) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      handleDateClick(day)
    }
  }
  
  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1))
  }
  
  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1))
  }
  
  const renderDays = () => {
    const days = []
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    
    // Day names header
    dayNames.forEach(day => {
      days.push(
        <div 
          key={day} 
          className={cn(
            "text-center text-xs font-medium py-3",
            isDarkMode ? "text-slate-400" : "text-gray-500"
          )}
          aria-label={day}
        >
          {day}
        </div>
      )
    })
    
    // Empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(<div key={`empty-${i}`} className="h-10" />)
    }
    
    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day)
      const available = isDateAvailable(date)
      const selected = isDateSelected(date)
      const isTodayDate = isToday(day)
      const isPast = isPastDate(day)
      const disabled = !available || isPast
      
      const dateKey = `${year}-${month}-${day}`
      
      days.push(
        <button
          key={day}
          ref={(el) => (dateButtonRefs.current[dateKey] = el)}
          type="button"
          onClick={() => handleDateClick(day)}
          onKeyDown={(e) => handleKeyDown(e, day)}
          onFocus={() => setFocusedDate(dateKey)}
          onBlur={() => setFocusedDate(null)}
          disabled={disabled}
          aria-label={`${monthNames[month]} ${day}, ${year}`}
          aria-pressed={selected}
          aria-disabled={disabled}
          className={cn(
            // Base styles
            "h-10 w-10 min-w-[40px] min-h-[40px] rounded-xl text-sm font-medium",
            "transition-all duration-150 ease-in-out",
            "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-white",
            "active:scale-95",
            
            // State-based styles
            disabled
              ? // Disabled state
                "text-gray-400 opacity-50 cursor-not-allowed bg-transparent"
              : selected
              ? // Selected state
                "bg-blue-600 text-white shadow-lg scale-105 font-semibold hover:bg-blue-700 hover:shadow-xl"
              : isTodayDate
              ? // Today state (not selected)
                "text-gray-900 border-2 border-blue-600 bg-blue-50 hover:bg-blue-100 hover:border-blue-700"
              : // Default available state
                "text-gray-700 bg-transparent hover:bg-gray-100 hover:text-gray-900 border border-gray-200"
          )}
        >
          {day}
        </button>
      )
    }
    
    return days
  }
  
  // Professional light mode container styles
  const containerClasses = "bg-white border-gray-200"
  const headerTextClasses = "text-gray-900"
  const navButtonClasses = "text-gray-600 hover:bg-gray-100 hover:text-gray-900 focus:ring-offset-white"
  const dayLabelClasses = "text-gray-500"
  const legendClasses = "border-gray-200 text-gray-500"
  
  return (
    <div className={cn(
      "w-full border rounded-2xl shadow-lg p-6",
      containerClasses
    )}>
      {/* Header Navigation */}
      <div className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={prevMonth}
          aria-label="Previous month"
          className={cn(
            "h-10 w-10 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg",
            "transition-all duration-150 ease-in-out",
            "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2",
            "active:scale-95",
            navButtonClasses
          )}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        
        <h3 className={cn("text-lg font-semibold", headerTextClasses)}>
          {monthNames[month]} {year}
        </h3>
        
        <button
          type="button"
          onClick={nextMonth}
          aria-label="Next month"
          className={cn(
            "h-10 w-10 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg",
            "transition-all duration-150 ease-in-out",
            "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2",
            "active:scale-95",
            navButtonClasses
          )}
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
      
      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-2">
        {renderDays()}
      </div>
      
      {/* Legend/Helper Text */}
      <div className={cn(
        "mt-6 pt-4 border-t flex items-center justify-center gap-4 text-xs",
        legendClasses
      )}>
        <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded border-2 border-blue-600"></div>
          <span>Today</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-blue-600"></div>
          <span>Selected</span>
        </div>
        <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded bg-gray-100 border border-gray-300"></div>
          <span>Available</span>
        </div>
      </div>
    </div>
  )
}

export default Calendar
