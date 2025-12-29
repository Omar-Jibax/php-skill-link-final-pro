import { useState, useCallback } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from './dialog'
import { Button } from './button'
import { AlertTriangle, Trash2, XCircle, CheckCircle2, Info } from 'lucide-react'
import { motion } from 'framer-motion'

/**
 * ConfirmationDialog Hook
 * Returns a function to show confirmation dialogs
 * 
 * @returns {Object} { showConfirm, ConfirmationDialog }
 */
export const useConfirmation = () => {
  const [dialogState, setDialogState] = useState({
    open: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    type: 'danger', // 'danger', 'warning', 'info', 'success'
    icon: null
  })
  const [resolvePromise, setResolvePromise] = useState(null)

  const showConfirm = useCallback((options) => {
    return new Promise((resolve) => {
      setResolvePromise(() => resolve)
      setDialogState({
        open: true,
        title: options.title || 'Confirm Action',
        message: options.message || 'Are you sure you want to proceed?',
        confirmText: options.confirmText || 'Confirm',
        cancelText: options.cancelText || 'Cancel',
        type: options.type || 'danger',
        icon: options.icon
      })
    })
  }, [])

  const handleCancel = useCallback(() => {
    setDialogState(prev => ({ ...prev, open: false }))
    if (resolvePromise) {
      resolvePromise(false)
      setResolvePromise(null)
    }
  }, [resolvePromise])

  const handleConfirm = useCallback(() => {
    setDialogState(prev => ({ ...prev, open: false }))
    if (resolvePromise) {
      resolvePromise(true)
      setResolvePromise(null)
    }
  }, [resolvePromise])

  const ConfirmationDialog = () => {
    const getIcon = () => {
      if (dialogState.icon) {
        return dialogState.icon
      }
      
      switch (dialogState.type) {
        case 'danger':
          return <Trash2 className="w-6 h-6 text-white" />
        case 'warning':
          return <AlertTriangle className="w-6 h-6 text-white" />
        case 'info':
          return <Info className="w-6 h-6 text-white" />
        case 'success':
          return <CheckCircle2 className="w-6 h-6 text-white" />
        default:
          return <XCircle className="w-6 h-6 text-white" />
      }
    }

    const getIconBg = () => {
      switch (dialogState.type) {
        case 'danger':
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
        case 'danger':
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
      <Dialog open={dialogState.open} onOpenChange={handleCancel}>
        <DialogContent className="sm:max-w-[425px] bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border-slate-700/50 shadow-2xl">
          <DialogClose className="text-white/70 hover:text-white" />
          <DialogHeader className="text-center">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
              className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${getIconBg()} ring-4 ring-opacity-20`}
              style={{
                boxShadow: `0 0 0 4px ${dialogState.type === 'danger' ? 'rgba(239, 68, 68, 0.2)' : dialogState.type === 'warning' ? 'rgba(245, 158, 11, 0.2)' : dialogState.type === 'info' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(34, 197, 94, 0.2)'}`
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
          <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-2 mt-6">
            <Button
              variant="outline"
              onClick={handleCancel}
              className="flex-1 border-slate-500/50 bg-slate-800/50 text-slate-200 hover:bg-slate-700 hover:text-white hover:border-slate-400 focus:text-white focus:border-slate-400"
            >
              {dialogState.cancelText}
            </Button>
            <Button
              onClick={handleConfirm}
              className={`flex-1 ${getButtonStyle()}`}
            >
              {dialogState.confirmText}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  return { showConfirm, ConfirmationDialog }
}

