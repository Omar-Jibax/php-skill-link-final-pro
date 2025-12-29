import { useState, useCallback } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from './dialog'
import { Button } from './button'
import { AlertCircle, CheckCircle2, Info, XCircle, AlertTriangle } from 'lucide-react'
import { motion } from 'framer-motion'

/**
 * AlertDialog Hook
 * Returns a function to show alert dialogs
 * 
 * @returns {Object} { showAlert, AlertDialog }
 */
export const useAlert = () => {
  const [dialogState, setDialogState] = useState({
    open: false,
    title: '',
    message: '',
    buttonText: 'OK',
    type: 'info', // 'info', 'success', 'warning', 'error'
    icon: null
  })

  const showAlert = useCallback((options) => {
    return new Promise((resolve) => {
      setDialogState({
        open: true,
        title: options.title || 'Alert',
        message: options.message || '',
        buttonText: options.buttonText || 'OK',
        type: options.type || 'info',
        icon: options.icon,
        onClose: () => {
          setDialogState(prev => ({ ...prev, open: false }))
          resolve()
        }
      })
    })
  }, [])

  const handleClose = useCallback(() => {
    if (dialogState.onClose) {
      dialogState.onClose()
    }
  }, [dialogState])

  const AlertDialog = () => {
    const getIcon = () => {
      if (dialogState.icon) {
        return dialogState.icon
      }
      
      switch (dialogState.type) {
        case 'error':
          return <XCircle className="w-6 h-6 text-white" />
        case 'warning':
          return <AlertTriangle className="w-6 h-6 text-white" />
        case 'info':
          return <Info className="w-6 h-6 text-white" />
        case 'success':
          return <CheckCircle2 className="w-6 h-6 text-white" />
        default:
          return <AlertCircle className="w-6 h-6 text-white" />
      }
    }

    const getIconBg = () => {
      switch (dialogState.type) {
        case 'error':
          return 'bg-gradient-to-br from-red-500 to-rose-600'
        case 'warning':
          return 'bg-gradient-to-br from-amber-500 to-orange-600'
        case 'info':
          return 'bg-gradient-to-br from-blue-500 to-indigo-600'
        case 'success':
          return 'bg-gradient-to-br from-green-500 to-emerald-600'
        default:
          return 'bg-gradient-to-br from-gray-500 to-gray-600'
      }
    }

    const getButtonStyle = () => {
      switch (dialogState.type) {
        case 'error':
          return 'bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white'
        case 'warning':
          return 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white'
        case 'info':
          return 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white'
        case 'success':
          return 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white'
        default:
          return 'bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white'
      }
    }

    return (
      <Dialog open={dialogState.open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-[425px] bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border-slate-700/50 shadow-2xl">
          <DialogClose className="text-white/70 hover:text-white" />
          <DialogHeader className="text-center">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
              className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${getIconBg()} ring-4 ring-opacity-20`}
              style={{
                boxShadow: `0 0 0 4px ${dialogState.type === 'error' ? 'rgba(239, 68, 68, 0.2)' : dialogState.type === 'warning' ? 'rgba(245, 158, 11, 0.2)' : dialogState.type === 'info' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(34, 197, 94, 0.2)'}`
              }}
            >
              {getIcon()}
            </motion.div>
            <DialogTitle className="text-2xl font-bold text-white mb-2">
              {dialogState.title}
            </DialogTitle>
            <DialogDescription className="text-white/80 text-base leading-relaxed">
              {dialogState.message}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex justify-center mt-6">
            <Button
              onClick={handleClose}
              className={`${getButtonStyle()} min-w-[120px]`}
            >
              {dialogState.buttonText}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  return { showAlert, AlertDialog }
}

