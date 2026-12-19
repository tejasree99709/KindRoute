import React from 'react'
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react'
import { useNotification } from '../../context/NotificationContext.jsx'

const ICONS = {
  success: { Icon: CheckCircle, classes: 'bg-green-50 border-green-200 text-green-800' },
  error:   { Icon: XCircle,     classes: 'bg-red-50 border-red-200 text-red-800' },
  warning: { Icon: AlertCircle, classes: 'bg-amber-50 border-amber-200 text-amber-800' },
  info:    { Icon: Info,        classes: 'bg-blue-50 border-blue-200 text-blue-800' },
}

export function NotificationContainer() {
  const { notifications, removeNotification } = useNotification()

  return (
    <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
      {notifications.map(n => {
        const cfg = ICONS[n.type] || ICONS.info
        return (
          <div
            key={n.id}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3.5 rounded-xl border shadow-lg backdrop-blur-sm kr-slide-in ${cfg.classes}`}
            role="alert"
          >
            <cfg.Icon className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p className="flex-1 text-sm font-medium leading-snug">{n.message}</p>
            <button
              onClick={() => removeNotification(n.id)}
              className="flex-shrink-0 p-0.5 rounded opacity-60 hover:opacity-100 transition-opacity"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
