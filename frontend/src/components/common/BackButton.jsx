import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'

/**
 * Reusable Back Button Component
 * Provides consistent back navigation across all pages
 */
const BackButton = ({ 
  onClick, 
  className = '', 
  variant = 'ghost',
  size = 'icon',
  title = 'Go back',
  showLabel = false 
}) => {
  const navigate = useNavigate()

  const handleClick = () => {
    if (onClick) {
      onClick()
    } else {
      navigate(-1)
    }
  }

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleClick}
      className={`text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-all hover:scale-110 ${className}`}
      title={title}
    >
      <ArrowLeft className="w-5 h-5" />
      {showLabel && <span className="ml-2">Back</span>}
    </Button>
  )
}

export default BackButton


























