import * as React from "react"
import { cn } from "@/lib/utils"

const Slider = React.forwardRef(({ className, value, onChange, min = 0, max = 100, step = 1, ...props }, ref) => {
  const handleChange = (e) => {
    const newValue = parseInt(e.target.value)
    onChange?.(newValue)
  }

  const getLabel = (val) => {
    if (val <= 25) return 'Beginner'
    if (val <= 50) return 'Intermediate'
    if (val <= 75) return 'Advanced'
    return 'Expert'
  }

  return (
    <div className="w-full">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={handleChange}
        className={cn(
          "w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer",
          "accent-primary",
          className
        )}
        ref={ref}
        {...props}
      />
      <div className="flex justify-between items-center mt-2">
        <span className="text-sm text-muted-foreground">{getLabel(value)}</span>
        <span className="text-sm font-medium text-primary">{value}%</span>
      </div>
    </div>
  )
})
Slider.displayName = "Slider"

export { Slider }

