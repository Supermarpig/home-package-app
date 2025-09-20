'use client'

import { useEffect } from 'react'
import { useUIStore } from '@/stores/ui'
import { CheckCircle, XCircle, AlertTriangle, Info } from 'lucide-react'

export function Toast() {
  const { overlays, hideToast } = useUIStore()
  const { isToastVisible, toastMessage, toastType } = overlays

  useEffect(() => {
    if (isToastVisible) {
      const timer = setTimeout(() => {
        hideToast()
      }, 3000)

      return () => clearTimeout(timer)
    }
  }, [isToastVisible, hideToast])

  if (!isToastVisible) return null

  const getIcon = () => {
    switch (toastType) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />
      case 'info':
      default:
        return <Info className="w-5 h-5 text-blue-500" />
    }
  }

  const getBackgroundColor = () => {
    switch (toastType) {
      case 'success':
        return 'bg-green-50 border-green-200'
      case 'error':
        return 'bg-red-50 border-red-200'
      case 'warning':
        return 'bg-yellow-50 border-yellow-200'
      case 'info':
      default:
        return 'bg-blue-50 border-blue-200'
    }
  }

  return (
    <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-right-full duration-300">
      <div className={`flex items-center gap-3 px-4 py-3 rounded-lg border shadow-lg ${getBackgroundColor()}`}>
        {getIcon()}
        <span className="text-sm font-medium text-gray-900">{toastMessage}</span>
        <button
          onClick={hideToast}
          className="ml-2 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <XCircle className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
