import * as React from "react"
import { cn } from "@/lib/utils"

const RadioGroupContext = React.createContext(null)

const RadioGroup = React.forwardRef(({ className, value, onValueChange, ...props }, ref) => {
  return (
    <RadioGroupContext.Provider value={{ value, onValueChange }}>
      <div
        ref={ref}
        className={cn("grid gap-2", className)}
        role="radiogroup"
        {...props}
      />
    </RadioGroupContext.Provider>
  )
})
RadioGroup.displayName = "RadioGroup"

const RadioGroupItem = React.forwardRef(({ className, value, id, ...props }, ref) => {
  const context = React.useContext(RadioGroupContext)
  const isChecked = context.value === value

  return (
    <label
      ref={ref}
      htmlFor={id}
      className={cn(
        "flex items-center space-x-2 cursor-pointer",
        className
      )}
    >
      <input
        type="radio"
        id={id}
        value={value}
        checked={isChecked}
        onChange={() => context.onValueChange?.(value)}
        className="sr-only"
        {...props}
      />
      <div
        className={cn(
          "h-4 w-4 rounded-full border-2 flex items-center justify-center",
          isChecked
            ? "border-primary"
            : "border-input"
        )}
      >
        {isChecked && (
          <div className="h-2 w-2 rounded-full bg-primary" />
        )}
      </div>
    </label>
  )
})
RadioGroupItem.displayName = "RadioGroupItem"

export { RadioGroup, RadioGroupItem }

